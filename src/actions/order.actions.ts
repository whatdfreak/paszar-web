"use server";

import { getServerSession } from "next-auth";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { OrderStatus } from "@prisma/client";
import {
  OrderBusinessError,
  applyOrderStatusTransition,
} from "@/lib/order-status";
import { getPaymentStatusLabel, type PaymentStatusCode } from "@/lib/payment-methods";
import { PAYMENT_STATUSES } from "@/validations/order.schema";

type ActionResult<T> =
  | { success: true; data: T }
  | { success: false; error: string };

const cuidSchema = z.string().cuid();

async function requireSession() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) throw new Error("Unauthorized");
  return session;
}

const VALID_STATUSES: OrderStatus[] = [
  OrderStatus.PENDING,
  OrderStatus.CONFIRMED,
  OrderStatus.PROCESSING,
  OrderStatus.SHIPPED,
  OrderStatus.COMPLETED,
  OrderStatus.CANCELLED,
];

// ── Update Order Status ───────────────────────────────────────
// Logika stok ACID ada di lib/order-status.ts (teruji lewat skrip uji).

export async function updateOrderStatus(
  orderId: string,
  newStatus: string
): Promise<ActionResult<{ id: string; status: OrderStatus }>> {
  try {
    await requireSession();

    const idParsed = cuidSchema.safeParse(orderId);
    if (!idParsed.success) {
      return { success: false, error: "ID pesanan tidak valid." };
    }

    if (!VALID_STATUSES.includes(newStatus as OrderStatus)) {
      return { success: false, error: "Status pesanan tidak valid." };
    }

    const updated = await applyOrderStatusTransition(
      prisma,
      idParsed.data,
      newStatus as OrderStatus
    );

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/pesanan");
    revalidatePath("/dashboard/produk");
    revalidatePath("/katalog");
    revalidatePath("/lacak");

    return { success: true, data: updated };
  } catch (err: unknown) {
    if (err instanceof Error && err.message === "Unauthorized") {
      return { success: false, error: "Unauthorized: Silakan login kembali." };
    }

    if (err instanceof OrderBusinessError) {
      return { success: false, error: err.message };
    }

    if (typeof err === "object" && err !== null && "code" in err) {
      const code = (err as { code: string }).code;
      if (code === "P2034") {
        return {
          success: false,
          error: "Pesanan sedang diproses permintaan lain. Silakan coba lagi.",
        };
      }
      if (code === "P2025") {
        return {
          success: false,
          error: "Pesanan atau produk tidak ditemukan.",
        };
      }
    }

    console.error("[updateOrderStatus]", err);
    return {
      success: false,
      error: "Terjadi kesalahan saat memperbarui status pesanan.",
    };
  }
}

// ── Update Payment Status + Tracking Log ──────────────────────

const isValidProofUrl = (val: string): boolean => {
  if (val.startsWith("/uploads/")) {
    return /^\/uploads\/products\/[a-zA-Z0-9-]+\.(jpg|png|webp)$/.test(val);
  }
  try {
    const parsed = new URL(val);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
};

const paymentUpdateSchema = z.object({
  orderId: z.string().cuid("ID pesanan tidak valid."),
  paymentStatus: z.enum(PAYMENT_STATUSES),
  paymentProofUrl: z
    .string()
    .trim()
    .max(500, "URL bukti pembayaran maksimal 500 karakter.")
    .refine((v) => v === "" || isValidProofUrl(v), {
      message: "Format URL bukti pembayaran tidak valid.",
    })
    .optional()
    .nullable(),
});

export interface OrderTrackingLogDTO {
  id: string;
  status: OrderStatus;
  paymentStatus: string | null;
  title: string;
  description: string | null;
  actor: string;
  createdAt: string;
}

export async function updateOrderPaymentStatus(
  orderId: string,
  newPaymentStatus: string,
  paymentProofUrl?: string | null
): Promise<
  ActionResult<{
    id: string;
    paymentStatus: PaymentStatusCode;
    paymentProofUrl: string | null;
    log: OrderTrackingLogDTO;
  }>
> {
  try {
    await requireSession();

    const parsed = paymentUpdateSchema.safeParse({
      orderId,
      paymentStatus: newPaymentStatus,
      paymentProofUrl,
    });
    if (!parsed.success) {
      return { success: false, error: parsed.error.issues[0].message };
    }

    const normalizedProofUrl = parsed.data.paymentProofUrl?.trim() || null;

    const result = await prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: { id: parsed.data.orderId },
        select: { id: true, status: true, paymentStatus: true },
      });

      if (!order) {
        throw new OrderBusinessError("Pesanan tidak ditemukan.");
      }

      await tx.order.update({
        where: { id: order.id },
        data: {
          paymentStatus: parsed.data.paymentStatus,
          ...(parsed.data.paymentProofUrl !== undefined
            ? { paymentProofUrl: normalizedProofUrl }
            : {}),
        },
      });

      const statusLabel = getPaymentStatusLabel(parsed.data.paymentStatus);
      const proofDesc = normalizedProofUrl
        ? `Admin memverifikasi pembayaran (${statusLabel}) beserta lampiran gambar bukti pembayaran.`
        : `Admin Koperasi memperbarui status pembayaran menjadi "${statusLabel}".`;

      const log = await tx.orderTrackingLog.create({
        data: {
          orderId: order.id,
          status: order.status,
          paymentStatus: parsed.data.paymentStatus,
          title: `Pembayaran: ${statusLabel}`,
          description: proofDesc,
          actor: "ADMIN",
        },
        select: {
          id: true,
          status: true,
          paymentStatus: true,
          title: true,
          description: true,
          actor: true,
          createdAt: true,
        },
      });

      return log;
    });

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/pesanan");
    revalidatePath("/lacak");

    return {
      success: true,
      data: {
        id: parsed.data.orderId,
        paymentStatus: parsed.data.paymentStatus,
        paymentProofUrl: normalizedProofUrl,
        log: {
          ...result,
          createdAt: result.createdAt.toISOString(),
        },
      },
    };
  } catch (err: unknown) {
    if (err instanceof Error && err.message === "Unauthorized") {
      return { success: false, error: "Unauthorized: Silakan login kembali." };
    }
    if (err instanceof OrderBusinessError) {
      return { success: false, error: err.message };
    }
    console.error("[updateOrderPaymentStatus]", err);
    return {
      success: false,
      error: "Terjadi kesalahan saat memperbarui status pembayaran.",
    };
  }
}

"use server";

// ============================================================
// PASzar — Public Ticket Tracking Server Action
// ============================================================
// Read-only lookup berdasarkan orderCode (mis. PZ-20261128-A1B2C3).
// Melakukan masking data sensitif pembeli demi privasi publik.
// ============================================================

import { z } from "zod";
import { OrderStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  DEFAULT_PAYMENT_CONFIG,
  parseBankAccounts,
  type StorePaymentConfig,
} from "@/lib/payment-methods";

const ticketCodeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .min(6, "Masukkan kode tiket pesanan yang valid (mis. PZ-2611T-K7M9Q).")
  .max(40, "Kode tiket terlalu panjang.")
  .regex(/^[A-Z0-9-]+$/, "Format kode tiket hanya boleh huruf, angka, dan tanda hubung.");

export interface PublicTrackedOrder {
  orderCode: string;
  status: OrderStatus;
  paymentMethod: string;
  paymentStatus: string;
  paymentProofUrl: string | null;
  customerNameMasked: string;
  customerPhoneMasked: string;
  customerCity: string;
  customerProvince: string;
  hasCoordinates: boolean;
  locationNote: string | null;
  totalAmount: number;
  createdAt: string;
  updatedAt: string;
  items: {
    id: string;
    productName: string;
    productPrice: number;
    quantity: number;
    subtotal: number;
  }[];
  trackingLogs: {
    id: string;
    status: OrderStatus;
    paymentStatus: string | null;
    title: string;
    description: string | null;
    actor: string;
    createdAt: string;
  }[];
  paymentConfig: StorePaymentConfig;
}

type TrackingResult =
  | { success: true; data: PublicTrackedOrder }
  | { success: false; error: string };

function maskName(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .map((part) => {
      if (part.length <= 2) return `${part[0] ?? "*"}*`;
      return `${part.slice(0, 2)}${"*".repeat(Math.min(4, part.length - 2))}`;
    })
    .join(" ");
}

function maskPhone(phone: string): string {
  const digits = phone.replace(/\s+/g, "");
  if (digits.length <= 6) return "******";
  return `${digits.slice(0, 4)}****${digits.slice(-3)}`;
}

export async function trackOrderByTicket(rawCode: string): Promise<TrackingResult> {
  try {
    const parsed = ticketCodeSchema.safeParse(rawCode);
    if (!parsed.success) {
      return { success: false, error: parsed.error.issues[0].message };
    }

    const [order, storeSetting] = await Promise.all([
      prisma.order.findUnique({
        where: { orderCode: parsed.data },
        select: {
          orderCode: true,
          status: true,
          paymentMethod: true,
          paymentStatus: true,
          paymentProofUrl: true,
          customerName: true,
          customerPhone: true,
          customerCity: true,
          customerProvince: true,
          customerLatitude: true,
          customerLongitude: true,
          locationNote: true,
          totalAmount: true,
          createdAt: true,
          updatedAt: true,
          items: {
            select: {
              id: true,
              productName: true,
              productPrice: true,
              quantity: true,
              subtotal: true,
            },
          },
          trackingLogs: {
            orderBy: { createdAt: "asc" },
            select: {
              id: true,
              status: true,
              paymentStatus: true,
              title: true,
              description: true,
              actor: true,
              createdAt: true,
            },
          },
        },
      }),
      prisma.storeSetting.findUnique({
        where: { id: "default" },
        select: {
          bankName: true,
          bankAccountNumber: true,
          bankAccountHolder: true,
          bankAccounts: true,
          qrisImageUrl: true,
          pickupAddress: true,
          whatsappNumber: true,
        },
      }),
    ]);

    if (!order) {
      return {
        success: false,
        error: `Tiket "${parsed.data}" tidak ditemukan. Periksa kembali kode pesanan Anda.`,
      };
    }

    const envWa =
      process.env.ADMIN_WHATSAPP_NUMBER?.trim() ||
      DEFAULT_PAYMENT_CONFIG.whatsappNumber;

    const bankAccounts = parseBankAccounts(storeSetting?.bankAccounts, {
      bankName: storeSetting?.bankName,
      bankAccountNumber: storeSetting?.bankAccountNumber,
      bankAccountHolder: storeSetting?.bankAccountHolder,
    });

    const paymentConfig: StorePaymentConfig = {
      bankName: bankAccounts[0].bankName,
      bankAccountNumber: bankAccounts[0].accountNumber,
      bankAccountHolder: bankAccounts[0].accountHolder,
      bankAccounts,
      qrisImageUrl: storeSetting?.qrisImageUrl ?? null,
      pickupAddress:
        storeSetting?.pickupAddress ?? DEFAULT_PAYMENT_CONFIG.pickupAddress,
      whatsappNumber: storeSetting?.whatsappNumber ?? envWa,
    };

    const logs =
      order.trackingLogs.length > 0
        ? order.trackingLogs.map((l) => ({
            ...l,
            createdAt: l.createdAt.toISOString(),
          }))
        : [
            {
              id: "initial-fallback",
              status: order.status,
              paymentStatus: order.paymentStatus,
              title: "Tiket Pesanan Terdaftar",
              description: "Pesanan tercatat di sistem Koperasi Lapas Kupang.",
              actor: "SYSTEM",
              createdAt: order.createdAt.toISOString(),
            },
          ];

    return {
      success: true,
      data: {
        orderCode: order.orderCode,
        status: order.status,
        paymentMethod: order.paymentMethod ?? "BANK_TRANSFER",
        paymentStatus: order.paymentStatus,
        paymentProofUrl: order.paymentProofUrl ?? null,
        customerNameMasked: maskName(order.customerName),
        customerPhoneMasked: maskPhone(order.customerPhone),
        customerCity: order.customerCity,
        customerProvince: order.customerProvince,
        hasCoordinates:
          typeof order.customerLatitude === "number" &&
          typeof order.customerLongitude === "number",
        locationNote: order.locationNote,
        totalAmount: order.totalAmount,
        createdAt: order.createdAt.toISOString(),
        updatedAt: order.updatedAt.toISOString(),
        items: order.items,
        trackingLogs: logs,
        paymentConfig,
      },
    };
  } catch (err) {
    console.error("[trackOrderByTicket]", err);
    return {
      success: false,
      error: "Gagal melacak tiket pesanan. Silakan coba lagi.",
    };
  }
}

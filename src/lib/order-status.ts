// ============================================================
// PASzar — Order status transition (pure DB logic, no auth)
// ============================================================
// Dipisahkan dari Server Action agar dapat diuji langsung.
// Auth guard TETAP wajib di pemanggil (order.actions.ts).
// ============================================================

import { OrderStatus, type PrismaClient } from "@prisma/client";

export class OrderBusinessError extends Error {}

// "Stock-committed" = status di mana stok sudah dipotong dari DB.
const STOCK_COMMITTED_STATUSES = new Set<OrderStatus>([
  OrderStatus.PROCESSING,
  OrderStatus.SHIPPED,
  OrderStatus.COMPLETED,
]);

const STATUS_TRACKING_META: Record<
  OrderStatus,
  { title: string; description: string }
> = {
  PENDING: {
    title: "Menunggu Konfirmasi Admin",
    description: "Pesanan menunggu peninjauan ulang oleh tim Koperasi.",
  },
  CONFIRMED: {
    title: "Pesanan Dikonfirmasi",
    description: "Admin Koperasi telah memverifikasi ketersediaan pesanan.",
  },
  PROCESSING: {
    title: "Pesanan Sedang Dikemas",
    description: "Stok produk telah dialokasikan dan pesanan sedang disiapkan.",
  },
  SHIPPED: {
    title: "Pesanan Dikirim / Siap Diambil",
    description: "Pesanan sedang dalam pengantaran atau siap diambil di Koperasi.",
  },
  COMPLETED: {
    title: "Pesanan Selesai",
    description: "Transaksi dan penyerahan pesanan telah selesai.",
  },
  CANCELLED: {
    title: "Pesanan Dibatalkan",
    description: "Pesanan dibatalkan dan stok produk (jika sudah dipotong) dikembalikan.",
  },
  WAITING_PAYMENT: {
    title: "Menunggu Pembayaran",
    description: "Menunggu konfirmasi pelunasan pembayaran.",
  },
  PAID: {
    title: "Pembayaran Diterima",
    description: "Pembayaran telah terkonfirmasi lunas.",
  },
  PAYMENT_FAILED: {
    title: "Pembayaran Gagal",
    description: "Pembayaran gagal atau kedaluwarsa.",
  },
  REFUNDED: {
    title: "Dana Dikembalikan (Refund)",
    description: "Dana pesanan telah dikembalikan.",
  },
};

export function isStockCommitted(status: OrderStatus): boolean {
  return STOCK_COMMITTED_STATUSES.has(status);
}

export async function applyOrderStatusTransition(
  db: PrismaClient,
  orderId: string,
  targetStatus: OrderStatus
): Promise<{ id: string; status: OrderStatus }> {
  return db.$transaction(
    async (tx) => {
      const currentOrder = await tx.order.findUnique({
        where: { id: orderId },
        select: {
          status: true,
          items: {
            select: { productId: true, quantity: true, productName: true },
          },
        },
      });

      if (!currentOrder) {
        throw new OrderBusinessError("Pesanan tidak ditemukan.");
      }

      const currentStatus = currentOrder.status;
      if (currentStatus === targetStatus) {
        return { id: orderId, status: currentStatus };
      }

      const willCommitStock =
        !isStockCommitted(currentStatus) && isStockCommitted(targetStatus);
      const willRestoreStock =
        isStockCommitted(currentStatus) && !isStockCommitted(targetStatus);

      // Compare-and-set: hanya berhasil jika status belum berubah
      const cas = await tx.order.updateMany({
        where: { id: orderId, status: currentStatus },
        data: { status: targetStatus },
      });
      if (cas.count === 0) {
        throw new OrderBusinessError(
          "Status pesanan baru saja berubah. Muat ulang halaman lalu coba lagi."
        );
      }

      if (willCommitStock) {
        for (const item of currentOrder.items) {
          const res = await tx.product.updateMany({
            where: { id: item.productId, stock: { gte: item.quantity } },
            data: { stock: { decrement: item.quantity } },
          });
          if (res.count === 0) {
            const product = await tx.product.findUnique({
              where: { id: item.productId },
              select: { stock: true, name: true },
            });
            if (!product) {
              throw new OrderBusinessError(
                `Produk tidak ditemukan: ${item.productName}`
              );
            }
            throw new OrderBusinessError(
              `Stok tidak mencukupi untuk "${product.name}". ` +
                `Tersedia: ${product.stock}, dibutuhkan: ${item.quantity}.`
            );
          }
        }
      }

      if (willRestoreStock) {
        for (const item of currentOrder.items) {
          await tx.product.updateMany({
            where: { id: item.productId },
            data: { stock: { increment: item.quantity } },
          });
        }
      }

      const trackingMeta = STATUS_TRACKING_META[targetStatus];
      await tx.orderTrackingLog.create({
        data: {
          orderId,
          status: targetStatus,
          title: trackingMeta.title,
          description: trackingMeta.description,
          actor: "ADMIN",
        },
      });

      return { id: orderId, status: targetStatus };
    },
    { isolationLevel: "Serializable" }
  );
}

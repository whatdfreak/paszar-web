import type { Order, OrderItem } from "@prisma/client";
import {
  getBasePaymentType,
  getPaymentMethodLabel,
  isPickupPaymentMethod,
} from "@/lib/payment-methods";

// ── Helpers ───────────────────────────────────────────────────

function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(amount);
}

function buildPaymentConfirmationNote(
  paymentMethod: string | null | undefined,
  totalFormatted: string
): string {
  const baseType = getBasePaymentType(paymentMethod);
  const isPickup = isPickupPaymentMethod(paymentMethod);

  if (baseType === "BANK_TRANSFER") {
    return isPickup
      ? `Saya mengonfirmasi pesanan ini dengan pembayaran *Transfer Bank* sebesar *${totalFormatted}* dan akan melampirkan bukti transfer pada chat ini sebelum mengambil pesanan di Koperasi.`
      : `Saya mengonfirmasi pesanan ini dengan pembayaran *Transfer Bank* sebesar *${totalFormatted}* dan akan melampirkan bukti transfer pada chat ini untuk diproses & diantar ke titik lokasi saya.`;
  }

  if (baseType === "QRIS") {
    return isPickup
      ? `Saya mengonfirmasi pesanan ini dengan pembayaran *QRIS* sebesar *${totalFormatted}* dan akan melampirkan bukti pembayaran QRIS pada chat ini sebelum mengambil pesanan di Koperasi.`
      : `Saya mengonfirmasi pesanan ini dengan pembayaran *QRIS* sebesar *${totalFormatted}* dan akan melampirkan bukti pembayaran QRIS pada chat ini untuk diproses & diantar ke titik lokasi saya.`;
  }

  if (isPickup) {
    return `Saya mengonfirmasi pesanan ini untuk *diambil dan dibayar tunai (Cash)* sebesar *${totalFormatted}* langsung di Koperasi Lapas Kelas IIA Kupang.`;
  }

  return `Saya mengonfirmasi pesanan ini dengan pembayaran *Cash on Delivery (COD Area Kupang)* sebesar *${totalFormatted}* saat kurir tiba di titik lokasi saya.`;
}

// ── WhatsApp Message Generator ────────────────────────────────

/**
 * Membuat URL wa.me dengan pesan pesanan & konfirmasi pembayaran otomatis.
 *
 * @param order  - Row Order dari Prisma (termasuk kolom pelanggan, metode bayar & lokasi)
 * @param items  - Array OrderItem (snapshot nama & harga produk)
 * @returns      - URL wa.me yang siap dibuka di browser/link
 */
export function generateWhatsAppUrl(
  order: Order,
  items: OrderItem[],
  adminNumberOverride?: string
): string {
  const rawAdminNumber =
    adminNumberOverride?.trim() ||
    process.env.ADMIN_WHATSAPP_NUMBER ||
    "6281234567890";
  let adminNumber = rawAdminNumber.replace(/\D/g, "");
  if (adminNumber.startsWith("0")) {
    adminNumber = `62${adminNumber.slice(1)}`;
  }
  if (!adminNumber) {
    adminNumber = "6281234567890";
  }

  // ── Susun baris item ─────────────────────────────────────────
  const itemLines = items
    .map(
      (item, idx) =>
        `${idx + 1}. ${item.productName} — ${item.quantity} pcs × ${formatRupiah(item.productPrice)} = ${formatRupiah(item.subtotal)}`
    )
    .join("\n");

  const coordsLine =
    typeof order.customerLatitude === "number" &&
    typeof order.customerLongitude === "number"
      ? `Google Maps : https://www.google.com/maps?q=${order.customerLatitude},${order.customerLongitude}`
      : "";

  const locationNoteLine = order.locationNote
    ? `Patokan     : ${order.locationNote}`
    : "";

  const notesLine = order.notes ? `*Catatan Pemesan:* ${order.notes}` : "";

  const shippingLines = [
    `Nama        : ${order.customerName}`,
    `HP / WA     : ${order.customerPhone}`,
    `Alamat      : ${order.customerAddress}`,
    `Kota/Prov   : ${order.customerCity}, ${order.customerProvince} ${order.customerPostalCode}`,
    coordsLine,
    locationNoteLine,
  ]
    .filter(Boolean)
    .join("\n");

  const totalFormatted = formatRupiah(order.totalAmount);
  const paymentConfirmText = buildPaymentConfirmationNote(
    order.paymentMethod,
    totalFormatted
  );

  // ── Rakit pesan lengkap siap kirim ───────────────────────────
  const message = [
    `Halo Admin *PASzar — Koperasi Lapas Kupang*,`,
    `Mohon konfirmasi pesanan baru saya dengan rincian berikut:`,
    ``,
    `*Kode Tiket:* ${order.orderCode}`,
    `*Metode & Pengambilan:* ${getPaymentMethodLabel(order.paymentMethod)}`,
    ``,
    `*Daftar Produk:*`,
    itemLines,
    ``,
    `*Total Pembayaran:* ${totalFormatted}`,
    ``,
    `*Data Pemesan & Lokasi:*`,
    shippingLines,
    notesLine,
    ``,
    `*Konfirmasi Pembayaran:*`,
    paymentConfirmText,
    ``,
    `Terima kasih. Status tiket dapat dipantau pada menu Lacak Tiket dengan kode *${order.orderCode}*.`,
  ]
    .filter((line, idx, arr) => !(line === "" && arr[idx - 1] === ""))
    .join("\n")
    .trim();

  return `https://wa.me/${adminNumber}?text=${encodeURIComponent(message)}`;
}

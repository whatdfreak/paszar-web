import { z } from "zod";

// ── Item dalam keranjang ──────────────────────────────────────
const CheckoutItemSchema = z.object({
  productId: z.string().cuid("productId tidak valid."),
  productName: z.string().trim().min(1, "productName tidak boleh kosong.").max(200),
  productPrice: z.coerce.number().int().min(0, "productPrice tidak valid."),
  // max 99 per item — mencegah exploitation; validasi stok sesungguhnya ada di server
  quantity: z.coerce
    .number()
    .int()
    .min(1, "quantity minimal 1.")
    .max(99, "Maksimal 99 item per produk."),
});

export const PAYMENT_METHODS = [
  "BANK_TRANSFER_DELIVERY",
  "BANK_TRANSFER_PICKUP",
  "QRIS_DELIVERY",
  "QRIS_PICKUP",
  "CASH_PICKUP",
  "CASH_COD",
  "BANK_TRANSFER",
  "QRIS",
] as const;

export const PAYMENT_STATUSES = [
  "UNPAID",
  "AWAITING_VERIFICATION",
  "PAID",
  "REFUNDED",
] as const;

// ── Payload checkout dari pengunjung ─────────────────────────
export const CheckoutSchema = z.object({
  customerName: z.string().trim().min(2, "Nama minimal 2 karakter.").max(100),
  customerPhone: z
    .string()
    .trim()
    .min(8, "Nomor HP tidak valid.")
    .max(20, "Nomor HP terlalu panjang.")
    .regex(/^[0-9+\-\s()]+$/, "Format nomor HP tidak valid."),
  customerAddress: z.string().trim().min(5, "Alamat terlalu pendek.").max(500),
  customerCity: z.string().trim().min(2, "Kota wajib diisi.").max(100),
  customerProvince: z.string().trim().min(2, "Provinsi wajib diisi.").max(100),
  customerPostalCode: z
    .string()
    .trim()
    .min(5, "Kode pos tidak valid.")
    .max(10)
    .regex(/^\d+$/, "Kode pos hanya boleh berisi angka."),
  paymentMethod: z.enum(PAYMENT_METHODS).default("BANK_TRANSFER_DELIVERY"),
  customerLatitude: z.number().min(-90).max(90).optional().nullable(),
  customerLongitude: z.number().min(-180).max(180).optional().nullable(),
  locationNote: z
    .string()
    .trim()
    .max(300, "Keterangan patokan maksimal 300 karakter.")
    .optional(),
  notes: z.string().trim().max(500).optional(),
  // Honeypot anti-bot field — harus selalu kosong
  _honeypot: z.string().max(0, "Permintaan tidak valid.").optional().default(""),
  items: z
    .array(CheckoutItemSchema)
    .min(1, "Keranjang tidak boleh kosong.")
    .max(20, "Keranjang tidak boleh melebihi 20 jenis produk."),
});

export type CheckoutInput = z.infer<typeof CheckoutSchema>;
export type CheckoutItem = z.infer<typeof CheckoutItemSchema>;

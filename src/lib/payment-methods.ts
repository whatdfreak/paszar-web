// ============================================================
// PASzar — Shared Payment Method & Status Types / Helpers
// ============================================================

export type PaymentMethodCode =
  | "BANK_TRANSFER_DELIVERY"
  | "BANK_TRANSFER_PICKUP"
  | "QRIS_DELIVERY"
  | "QRIS_PICKUP"
  | "CASH_COD"
  | "CASH_PICKUP"
  | "BANK_TRANSFER"
  | "QRIS";

export type BasePaymentType = "BANK_TRANSFER" | "QRIS" | "CASH";
export type FulfillmentMode = "DELIVERY" | "PICKUP";

export type PaymentStatusCode =
  | "UNPAID"
  | "AWAITING_VERIFICATION"
  | "PAID"
  | "REFUNDED";

export interface BankAccountItem {
  id: string;
  bankName: string;
  accountNumber: string;
  accountHolder: string;
}

export interface StorePaymentConfig {
  bankName: string;
  bankAccountNumber: string;
  bankAccountHolder: string;
  bankAccounts: BankAccountItem[];
  qrisImageUrl: string | null;
  pickupAddress: string;
  whatsappNumber: string;
}

export const DEFAULT_PAYMENT_CONFIG: StorePaymentConfig = {
  bankName: "Bank BRI / Bank NTT",
  bankAccountNumber: "Belum diatur di Pengaturan Admin",
  bankAccountHolder: "Koperasi Lapas Kelas IIA Kupang",
  bankAccounts: [
    {
      id: "bank-default",
      bankName: "Bank BRI / Bank NTT",
      accountNumber: "Belum diatur di Pengaturan Admin",
      accountHolder: "Koperasi Lapas Kelas IIA Kupang",
    },
  ],
  qrisImageUrl: null,
  pickupAddress:
    "Koperasi Lapas Kelas IIA Kupang, Jl. Pemasyarakatan, Kota Kupang, NTT",
  whatsappNumber: "6281234567890",
};

export function parseBankAccounts(
  raw: unknown,
  fallback: {
    bankName?: string | null;
    bankAccountNumber?: string | null;
    bankAccountHolder?: string | null;
  }
): BankAccountItem[] {
  if (Array.isArray(raw)) {
    const valid: BankAccountItem[] = [];
    for (let i = 0; i < raw.length; i++) {
      const entry = raw[i];
      if (!entry || typeof entry !== "object") continue;
      const obj = entry as Partial<BankAccountItem>;
      const bankName = typeof obj.bankName === "string" ? obj.bankName.trim() : "";
      const accountNumber =
        typeof obj.accountNumber === "string" ? obj.accountNumber.trim() : "";
      const accountHolder =
        typeof obj.accountHolder === "string" ? obj.accountHolder.trim() : "";
      if (!bankName || !accountNumber) continue;
      valid.push({
        id:
          typeof obj.id === "string" && obj.id.trim()
            ? obj.id.trim()
            : `bank-${i + 1}`,
        bankName,
        accountNumber,
        accountHolder: accountHolder || DEFAULT_PAYMENT_CONFIG.bankAccountHolder,
      });
    }
    if (valid.length > 0) return valid;
  }

  return [
    {
      id: "bank-1",
      bankName: fallback.bankName?.trim() || DEFAULT_PAYMENT_CONFIG.bankName,
      accountNumber:
        fallback.bankAccountNumber?.trim() ||
        DEFAULT_PAYMENT_CONFIG.bankAccountNumber,
      accountHolder:
        fallback.bankAccountHolder?.trim() ||
        DEFAULT_PAYMENT_CONFIG.bankAccountHolder,
    },
  ];
}

export const PAYMENT_METHOD_LIST: readonly {
  code: PaymentMethodCode;
  label: string;
  shortLabel: string;
  desc: string;
}[] = [
  {
    code: "BANK_TRANSFER_DELIVERY",
    label: "Transfer Bank — Antar Area Kupang",
    shortLabel: "Transfer Bank (Antar)",
    desc: "Transfer ke rekening Koperasi lalu diantar ke titik lokasi Anda.",
  },
  {
    code: "BANK_TRANSFER_PICKUP",
    label: "Transfer Bank — Ambil di Koperasi",
    shortLabel: "Transfer Bank (Ambil)",
    desc: "Transfer ke rekening Koperasi lalu ambil langsung di Koperasi.",
  },
  {
    code: "QRIS_DELIVERY",
    label: "QRIS — Antar Area Kupang",
    shortLabel: "QRIS (Antar)",
    desc: "Scan barcode QRIS lalu diantar ke titik lokasi Anda.",
  },
  {
    code: "QRIS_PICKUP",
    label: "QRIS — Ambil di Koperasi",
    shortLabel: "QRIS (Ambil)",
    desc: "Scan barcode QRIS lalu ambil langsung di Koperasi.",
  },
  {
    code: "CASH_PICKUP",
    label: "Cash — Ambil di Koperasi",
    shortLabel: "Cash (Pickup)",
    desc: "Ambil pesanan & bayar tunai langsung di Koperasi Lapas Kupang.",
  },
  {
    code: "CASH_COD",
    label: "Cash — COD Area Kupang",
    shortLabel: "Cash (COD)",
    desc: "Bayar tunai di tempat saat kurir tiba di titik lokasi Anda.",
  },
];

export const PAYMENT_STATUS_LIST: readonly {
  code: PaymentStatusCode;
  label: string;
}[] = [
  { code: "UNPAID", label: "Belum Dibayar" },
  { code: "AWAITING_VERIFICATION", label: "Menunggu Verifikasi" },
  { code: "PAID", label: "Lunas" },
  { code: "REFUNDED", label: "Dikembalikan (Refund)" },
];

export function resolvePaymentMethodCode(
  payment: BasePaymentType,
  fulfillment: FulfillmentMode
): PaymentMethodCode {
  if (payment === "BANK_TRANSFER") {
    return fulfillment === "PICKUP"
      ? "BANK_TRANSFER_PICKUP"
      : "BANK_TRANSFER_DELIVERY";
  }
  if (payment === "QRIS") {
    return fulfillment === "PICKUP" ? "QRIS_PICKUP" : "QRIS_DELIVERY";
  }
  return fulfillment === "PICKUP" ? "CASH_PICKUP" : "CASH_COD";
}

export function getBasePaymentType(method?: string | null): BasePaymentType {
  if (!method) return "BANK_TRANSFER";
  if (method.startsWith("QRIS")) return "QRIS";
  if (method.startsWith("CASH")) return "CASH";
  return "BANK_TRANSFER";
}

export function isPickupPaymentMethod(method?: string | null): boolean {
  return (
    method === "CASH_PICKUP" ||
    method === "BANK_TRANSFER_PICKUP" ||
    method === "QRIS_PICKUP"
  );
}

const BULKY_CATEGORY_KEYWORDS = ["furnitur", "furniture", "mebel", "peralatan"];
const BULKY_NAME_REGEX =
  /\b(meja|kursi|lemari|rak|sofa|dipan|bufet|gazebo|ayunan|kabinet)\b/i;

export function isOversizedProduct(
  name: string,
  category?: string | null
): boolean {
  const catLower = (category ?? "").toLowerCase();
  if (BULKY_CATEGORY_KEYWORDS.some((kw) => catLower.includes(kw))) {
    return true;
  }
  return BULKY_NAME_REGEX.test(name);
}

export function getPaymentMethodLabel(method?: string | null): string {
  switch (method) {
    case "BANK_TRANSFER_DELIVERY":
      return "Transfer Bank — Antar Area Kupang";
    case "BANK_TRANSFER_PICKUP":
      return "Transfer Bank — Ambil di Koperasi";
    case "BANK_TRANSFER":
      return "Transfer Bank (TF)";
    case "QRIS_DELIVERY":
      return "QRIS — Antar Area Kupang";
    case "QRIS_PICKUP":
      return "QRIS — Ambil di Koperasi";
    case "QRIS":
      return "QRIS";
    case "CASH_PICKUP":
      return "Cash — Ambil di Koperasi";
    case "CASH_COD":
      return "Cash — COD Area Kupang";
    default:
      return "Transfer Bank — Antar Area Kupang";
  }
}

export function getPaymentStatusLabel(status?: string | null): string {
  switch (status) {
    case "PAID":
      return "Lunas";
    case "AWAITING_VERIFICATION":
      return "Menunggu Verifikasi";
    case "REFUNDED":
      return "Dikembalikan (Refund)";
    case "UNPAID":
    default:
      return "Belum Dibayar";
  }
}

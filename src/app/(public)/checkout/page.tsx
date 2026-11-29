import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import {
  DEFAULT_PAYMENT_CONFIG,
  parseBankAccounts,
  type StorePaymentConfig,
} from "@/lib/payment-methods";
import CheckoutClient from "@/components/public/CheckoutClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Checkout Pesanan",
  description:
    "Lengkapi detail pemesanan, titik lokasi, serta metode pembayaran resmi Koperasi PASzar Kupang.",
};

async function getStorePaymentConfig(): Promise<StorePaymentConfig> {
  try {
    const setting = await prisma.storeSetting.findUnique({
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
    });
    const envWa =
      process.env.ADMIN_WHATSAPP_NUMBER?.trim() ||
      DEFAULT_PAYMENT_CONFIG.whatsappNumber;
    if (!setting) {
      return { ...DEFAULT_PAYMENT_CONFIG, whatsappNumber: envWa };
    }
    const bankAccounts = parseBankAccounts(setting.bankAccounts, {
      bankName: setting.bankName,
      bankAccountNumber: setting.bankAccountNumber,
      bankAccountHolder: setting.bankAccountHolder,
    });
    return {
      bankName: bankAccounts[0].bankName,
      bankAccountNumber: bankAccounts[0].accountNumber,
      bankAccountHolder: bankAccounts[0].accountHolder,
      bankAccounts,
      qrisImageUrl: setting.qrisImageUrl,
      pickupAddress: setting.pickupAddress,
      whatsappNumber: setting.whatsappNumber || envWa,
    };
  } catch {
    return DEFAULT_PAYMENT_CONFIG;
  }
}

export default async function CheckoutPage() {
  const paymentConfig = await getStorePaymentConfig();
  return <CheckoutClient paymentConfig={paymentConfig} />;
}

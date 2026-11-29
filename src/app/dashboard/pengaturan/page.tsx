import type { Metadata } from "next";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { parseOperationalHours } from "@/lib/store-hours";
import {
  DEFAULT_PAYMENT_CONFIG,
  parseBankAccounts,
} from "@/lib/payment-methods";
import SettingsClient from "@/components/admin/SettingsClient";

export const metadata: Metadata = {
  title: "Pengaturan — PASzar Admin",
};

export const dynamic = "force-dynamic";

export default async function PengaturanPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) redirect("/login");

  const [admin, storeData] = await Promise.all([
    prisma.admin.findUnique({
      where: { id: session.user.id },
      select: { name: true, email: true },
    }),
    prisma.storeSetting
      .findUnique({
        where: { id: "default" },
        select: {
          whatsappNumber: true,
          storeName: true,
          operationalHours: true,
          bankName: true,
          bankAccountNumber: true,
          bankAccountHolder: true,
          bankAccounts: true,
          qrisImageUrl: true,
          pickupAddress: true,
        },
      })
      .catch((err) => {
        console.error("[PengaturanPage] storeSetting fetch error:", err);
        return null;
      }),
  ]);

  const envFallbackWa =
    process.env.ADMIN_WHATSAPP_NUMBER?.trim() ||
    process.env.NEXT_PUBLIC_ADMIN_WHATSAPP_NUMBER?.trim() ||
    DEFAULT_PAYMENT_CONFIG.whatsappNumber;

  const bankAccounts = parseBankAccounts(storeData?.bankAccounts, {
    bankName: storeData?.bankName,
    bankAccountNumber: storeData?.bankAccountNumber,
    bankAccountHolder: storeData?.bankAccountHolder,
  });

  return (
    <SettingsClient
      initialProfile={{
        name: admin?.name ?? session.user.name ?? "Admin",
        email: admin?.email ?? session.user.email ?? "",
      }}
      initialStore={{
        whatsappNumber: storeData?.whatsappNumber ?? envFallbackWa,
        storeName: storeData?.storeName ?? "PASzar Koperasi Lapas Kupang",
        schedule: parseOperationalHours(storeData?.operationalHours),
        bankAccounts,
        qrisImageUrl: storeData?.qrisImageUrl ?? null,
        pickupAddress:
          storeData?.pickupAddress ?? DEFAULT_PAYMENT_CONFIG.pickupAddress,
      }}
    />
  );
}

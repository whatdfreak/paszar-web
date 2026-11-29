import type { Metadata } from "next";
import OrderTrackingClient from "@/components/public/OrderTrackingClient";
import { trackOrderByTicket } from "@/actions/tracking.actions";

export const metadata: Metadata = {
  title: "Lacak Tiket Pesanan — PASzar",
  description:
    "Pantau status pembayaran, riwayat tiket pesanan, dan pengantaran produk karya warga binaan Koperasi Lapas Kupang.",
};

export const dynamic = "force-dynamic";

export default async function LacakPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string }>;
}) {
  const { code } = await searchParams;
  const trimmedCode = code?.trim().toUpperCase() ?? "";

  if (!trimmedCode) {
    return <OrderTrackingClient initialCode="" />;
  }

  const res = await trackOrderByTicket(trimmedCode);
  return (
    <OrderTrackingClient
      initialCode={trimmedCode}
      initialOrder={res.success ? res.data : null}
      initialError={res.success ? null : res.error}
    />
  );
}

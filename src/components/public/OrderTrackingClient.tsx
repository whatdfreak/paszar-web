"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  trackOrderByTicket,
  type PublicTrackedOrder,
} from "@/actions/tracking.actions";
import {
  getBasePaymentType,
  getPaymentMethodLabel,
  getPaymentStatusLabel,
  isPickupPaymentMethod,
} from "@/lib/payment-methods";

function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(amount);
}

function formatTimestamp(iso: string): string {
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

const PROGRESS_STEPS = [
  { key: "PENDING", label: "Tiket Dibuat" },
  { key: "CONFIRMED", label: "Dikonfirmasi" },
  { key: "PROCESSING", label: "Dikemas" },
  { key: "SHIPPED", label: "Dikirim / Siap Ambil" },
  { key: "COMPLETED", label: "Selesai" },
] as const;

function getStepIndex(status: string): number {
  const idx = PROGRESS_STEPS.findIndex((s) => s.key === status);
  return idx >= 0 ? idx : 0;
}

export default function OrderTrackingClient({
  initialCode = "",
  initialOrder = null,
  initialError = null,
}: {
  initialCode?: string;
  initialOrder?: PublicTrackedOrder | null;
  initialError?: string | null;
}) {
  const router = useRouter();
  const [codeInput, setCodeInput] = useState(initialCode);
  const [order, setOrder] = useState<PublicTrackedOrder | null>(initialOrder);
  const [error, setError] = useState<string | null>(initialError);
  const [isPending, startTransition] = useTransition();

  const handleTrack = (e?: React.FormEvent, explicitCode?: string) => {
    e?.preventDefault();
    const targetCode = (explicitCode ?? codeInput).trim().toUpperCase();
    if (!targetCode) {
      setError("Masukkan kode tiket pesanan Anda.");
      return;
    }

    setError(null);
    startTransition(async () => {
      const res = await trackOrderByTicket(targetCode);
      if (res.success) {
        setOrder(res.data);
        setCodeInput(res.data.orderCode);
        router.replace(`/lacak?code=${encodeURIComponent(res.data.orderCode)}`, {
          scroll: false,
        });
      } else {
        setOrder(null);
        setError(res.error);
      }
    });
  };

  const activeStepIdx = order ? getStepIndex(order.status) : 0;
  const isCancelled = order?.status === "CANCELLED";

  return (
    <div className="bg-white min-h-screen pt-20 sm:pt-24 pb-16 sm:pb-20">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Minimal Top Breadcrumb */}
        <nav className="flex items-center gap-1.5 text-[10px] uppercase tracking-widest text-stone-400 mb-5">
          <Link href="/" className="hover:text-stone-900 transition-colors">
            Beranda
          </Link>
          <span className="text-stone-300">/</span>
          <span className="text-stone-900">Lacak Tiket</span>
        </nav>

        {/* Header (Consistent Monochrome Theme) */}
        <div className="border-b border-stone-200 pb-6 mb-8">
          <p className="text-[10px] uppercase tracking-[0.3em] text-stone-400 mb-2">
            PASzar Cooperative Ticket Tracking
          </p>
          <h1
            className="text-3xl sm:text-4xl font-light text-stone-900 tracking-tight"
            style={{ fontFamily: "var(--font-display)" }}
          >
            Lacak Tiket Pesanan
          </h1>
          <p className="text-sm text-stone-500 font-light mt-2">
            Masukkan kode tiket pesanan Anda (contoh:{" "}
            <span className="font-mono text-stone-900">PZ-2611T-K7M9Q</span>)
            untuk memantau status pembayaran dan pengiriman secara real-time.
          </p>
        </div>

        {/* Search Form */}
        <form
          onSubmit={(e) => handleTrack(e)}
          className="flex flex-col sm:flex-row gap-3 mb-8"
        >
          <input
            type="text"
            value={codeInput}
            onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
            placeholder="Masukkan Kode Tiket (PZ-...)"
            aria-label="Kode Tiket Pesanan"
            className="flex-1 h-12 px-4 border border-stone-300 font-mono text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-stone-900 bg-white transition-colors"
          />
          <button
            type="submit"
            disabled={isPending}
            className="h-12 px-8 bg-stone-900 text-white text-[11px] uppercase tracking-[0.18em] hover:bg-stone-800 transition-colors disabled:opacity-50 cursor-pointer"
          >
            {isPending ? "Mencari..." : "Lacak Tiket"}
          </button>
        </form>

        {error && (
          <div className="border border-red-200 bg-red-50 px-5 py-4 text-xs text-red-700 mb-8">
            {error}
          </div>
        )}

        {!order && !error && !isPending && (
          <div className="border border-stone-200 bg-stone-50/70 p-6 sm:p-7 flex flex-col sm:flex-row items-center gap-5 sm:gap-7 text-center sm:text-left">
            <Image
              src="/images/mascots/kola.webp"
              alt="Maskot Kola Panduan Pelacakan Tiket"
              width={160}
              height={224}
              className="w-24 h-32 sm:w-28 sm:h-36 object-contain shrink-0"
              sizes="120px"
            />
            <div className="space-y-2">
              <p className="text-[10px] uppercase tracking-[0.22em] text-[#C89B3C] font-medium">
                Panduan Pelacakan Tiket
              </p>
              <h2
                className="text-lg font-normal text-stone-900"
                style={{ fontFamily: "var(--font-display)" }}
              >
                Pantau Pesanan Anda Secara Real-Time
              </h2>
              <p className="text-xs text-stone-500 font-light leading-relaxed max-w-md">
                Kode tiket (contoh:{" "}
                <span className="font-mono text-stone-800">PZ-2611T-K7M9Q</span>)
                otomatis diterbitkan setelah Anda membuat pesanan di halaman Checkout dan
                dapat dicek kapan saja untuk memantau verifikasi pembayaran serta pengiriman.
              </p>
            </div>
          </div>
        )}

        {order && (
          <div className="space-y-6 animate-fade-in">
            {/* Ticket Summary Card */}
            <div className="border border-stone-200 p-4 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-stone-200 pb-4">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.2em] text-stone-400">
                    Kode Tiket
                  </p>
                  <p className="font-mono text-lg font-medium text-stone-900 mt-0.5">
                    {order.orderCode}
                  </p>
                  <p className="text-xs text-stone-500 font-light mt-1">
                    Dibuat {formatTimestamp(order.createdAt)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-3 py-1 border border-stone-300 text-[11px] uppercase tracking-[0.12em] text-stone-800 bg-stone-50">
                    {getPaymentMethodLabel(order.paymentMethod)}
                  </span>
                  <span
                    className={`px-3 py-1 border text-[11px] uppercase tracking-[0.12em] ${
                      order.paymentStatus === "PAID"
                        ? "border-emerald-700 bg-emerald-50 text-emerald-800"
                        : "border-stone-900 bg-stone-900 text-white"
                    }`}
                  >
                    {getPaymentStatusLabel(order.paymentStatus)}
                  </span>
                </div>
              </div>

              {/* Status Stepper (Monochrome Black/Stone) */}
              {isCancelled ? (
                <div className="border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
                  Pesanan ini telah dibatalkan. Hubungi Admin Koperasi jika memerlukan informasi lanjut.
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {PROGRESS_STEPS.map((st, idx) => {
                    const done = idx <= activeStepIdx;
                    return (
                      <div
                        key={st.key}
                        className={`min-h-[54px] px-2.5 py-3 border flex items-center justify-center text-center transition-colors ${
                          done
                            ? "border-stone-900 bg-stone-900 text-white"
                            : "border-stone-200 bg-stone-50 text-stone-400"
                        }`}
                      >
                        <p className="text-[10px] uppercase tracking-[0.12em] leading-snug">
                          {idx + 1}. {st.label}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Masked Customer & Location Summary */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-stone-200 text-xs text-stone-600">
                <div className="space-y-1">
                  <p className="text-[10px] uppercase tracking-[0.18em] text-stone-400">
                    Pemesan
                  </p>
                  <p className="text-stone-900 font-normal">
                    {order.customerNameMasked} ({order.customerPhoneMasked})
                  </p>
                  <p className="font-light">
                    {order.customerCity}, {order.customerProvince}
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-[10px] uppercase tracking-[0.18em] text-stone-400">
                    Lokasi & Patokan
                  </p>
                  <p className="text-stone-900 font-normal">
                    {order.hasCoordinates
                      ? "Titik koordinat lokasi tercatat"
                      : "Pengambilan / alamat standar"}
                  </p>
                  {order.locationNote && (
                    <p className="font-light text-stone-500">
                      Patokan: {order.locationNote}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Uploaded Payment Proof Preview if Verified by Admin */}
            {order.paymentProofUrl && (
              <div className="border border-stone-200 bg-stone-50 p-5 space-y-2.5">
                <p className="text-[10px] uppercase tracking-[0.2em] text-stone-500">
                  Bukti Pembayaran Terlampir
                </p>
                <div className="flex items-center gap-4">
                  <a
                    href={order.paymentProofUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block border border-stone-200 bg-white p-1 shrink-0"
                  >
                    <img
                      src={order.paymentProofUrl}
                      alt="Bukti Pembayaran"
                      className="w-24 h-24 object-cover"
                    />
                  </a>
                  <div className="text-xs text-stone-600 space-y-1 font-light">
                    <p className="text-stone-900 font-normal">
                      Bukti pembayaran telah diunggah oleh Admin Koperasi.
                    </p>
                    <a
                      href={order.paymentProofUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-block text-stone-900 underline underline-offset-2"
                    >
                      Lihat gambar penuh →
                    </a>
                  </div>
                </div>
              </div>
            )}

            {/* Payment Instructions Reminder if UNPAID */}
            {order.paymentStatus !== "PAID" && !isCancelled && (
              <div className="border border-stone-200 bg-stone-50 p-5 space-y-3">
                <p className="text-[10px] uppercase tracking-[0.2em] text-stone-500">
                  Informasi Pembayaran ({getPaymentMethodLabel(order.paymentMethod)})
                </p>
                {getBasePaymentType(order.paymentMethod) === "BANK_TRANSFER" && (
                  <div className="space-y-2.5">
                    <p className="text-xs text-stone-700 leading-relaxed">
                      Transfer sejumlah{" "}
                      <span className="font-medium text-stone-900">
                        {formatRupiah(order.totalAmount)}
                      </span>{" "}
                      ke salah satu rekening resmi Koperasi berikut:
                    </p>
                    <div className="space-y-2">
                      {order.paymentConfig.bankAccounts.map((bank) => (
                        <div
                          key={bank.id}
                          className="border border-stone-200 bg-white px-3.5 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2"
                        >
                          <div>
                            <span className="font-medium text-stone-900">
                              {bank.bankName}
                            </span>{" "}
                            ·{" "}
                            <span className="font-mono font-medium text-stone-900">
                              {bank.accountNumber}
                            </span>
                          </div>
                          <span className="text-stone-500 font-light">
                            a.n. {bank.accountHolder}
                          </span>
                        </div>
                      ))}
                    </div>
                    <p className="text-[11px] text-stone-500 font-light">
                      {isPickupPaymentMethod(order.paymentMethod)
                        ? `Setelah lunas, ambil pesanan di ${order.paymentConfig.pickupAddress}.`
                        : "Setelah verifikasi, pesanan akan diantar ke titik lokasi Anda di area Kupang."}
                    </p>
                  </div>
                )}
                {getBasePaymentType(order.paymentMethod) === "QRIS" && (
                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                    {order.paymentConfig.qrisImageUrl && (
                      <img
                        src={order.paymentConfig.qrisImageUrl}
                        alt="QRIS Koperasi PASzar"
                        className="w-32 h-32 object-contain border border-stone-200 bg-white shrink-0"
                      />
                    )}
                    <p className="text-xs text-stone-700 leading-relaxed">
                      Silakan scan barcode QRIS sejumlah{" "}
                      <span className="font-medium text-stone-900">
                        {formatRupiah(order.totalAmount)}
                      </span>{" "}
                      lalu kirim bukti pembayaran ke WhatsApp Admin Koperasi.{" "}
                      {isPickupPaymentMethod(order.paymentMethod)
                        ? `Pengambilan langsung di ${order.paymentConfig.pickupAddress}.`
                        : "Pesanan akan diantar ke titik lokasi Anda di area Kupang."}
                    </p>
                  </div>
                )}
                {getBasePaymentType(order.paymentMethod) === "CASH" &&
                  isPickupPaymentMethod(order.paymentMethod) && (
                    <p className="text-xs text-stone-700 leading-relaxed">
                      Ambil dan bayar tunai di:{" "}
                      <span className="font-medium text-stone-900">
                        {order.paymentConfig.pickupAddress}
                      </span>
                      .
                    </p>
                  )}
                {getBasePaymentType(order.paymentMethod) === "CASH" &&
                  !isPickupPaymentMethod(order.paymentMethod) && (
                    <p className="text-xs text-stone-700 leading-relaxed">
                      Pembayaran tunai saat pesanan diantar ke titik lokasi Anda sejumlah{" "}
                      <span className="font-medium text-stone-900">
                        {formatRupiah(order.totalAmount)}
                      </span>
                      .
                    </p>
                  )}
              </div>
            )}

            {/* Ticket Tracking History Timeline */}
            <div className="border border-stone-200 p-6">
              <div className="flex items-center justify-between border-b border-stone-200 pb-3 mb-5">
                <p className="text-[11px] uppercase tracking-[0.2em] text-stone-900">
                  Riwayat Tracking Tiket ({order.trackingLogs.length})
                </p>
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => handleTrack(undefined, order.orderCode)}
                  className="text-[10px] uppercase tracking-[0.15em] text-stone-500 hover:text-stone-900 border-b border-stone-300 cursor-pointer"
                >
                  {isPending ? "Memuat..." : "Muat Ulang"}
                </button>
              </div>

              <ol className="space-y-4">
                {order.trackingLogs.map((log, index) => {
                  const isLatest = index === order.trackingLogs.length - 1;
                  return (
                    <li
                      key={log.id}
                      className={`pl-4 border-l-2 ${
                        isLatest ? "border-stone-900" : "border-stone-200"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-medium text-stone-900">
                          {log.title}
                        </p>
                        <span className="text-[11px] text-stone-400">
                          {formatTimestamp(log.createdAt)}
                        </span>
                      </div>
                      {log.description && (
                        <p className="text-xs text-stone-600 font-light mt-1">
                          {log.description}
                        </p>
                      )}
                      <p className="text-[10px] uppercase tracking-[0.14em] text-stone-400 mt-1">
                        Oleh: {log.actor}
                      </p>
                    </li>
                  );
                })}
              </ol>
            </div>

            {/* Order Items */}
            <div className="border border-stone-200 p-6">
              <p className="text-[11px] uppercase tracking-[0.2em] text-stone-900 border-b border-stone-200 pb-3 mb-4">
                Rincian Item ({order.items.length})
              </p>
              <div className="space-y-2.5">
                {order.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between text-xs"
                  >
                    <span className="text-stone-600 font-light">
                      {item.productName} × {item.quantity}
                    </span>
                    <span className="text-stone-900 font-normal">
                      {formatRupiah(item.subtotal)}
                    </span>
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-between pt-3 mt-3 border-t border-stone-200 text-sm">
                <span className="text-stone-600">Total Pembayaran</span>
                <span className="font-medium text-stone-900">
                  {formatRupiah(order.totalAmount)}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Minimal Return Link */}
        <div className="mt-10 pt-6 border-t border-stone-200 flex justify-start">
          <Link
            href="/katalog"
            className="text-[11px] uppercase tracking-[0.16em] text-stone-500 hover:text-stone-900 border-b border-stone-300 hover:border-stone-900 pb-0.5 transition-colors"
          >
            ← Kembali ke Katalog
          </Link>
        </div>
      </div>
    </div>
  );
}

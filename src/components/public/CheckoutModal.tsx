// ============================================================
// PASzar — CheckoutModal (Monochrome, Dual Fulfillment + Payment)
// ============================================================

"use client";

import { useState } from "react";
import Link from "next/link";
import { useCartStore, cartSubtotal } from "@/stores/cartStore";
import LocationPicker, {
  type LocationValue,
  type ResolvedAddressData,
} from "@/components/public/LocationPicker";
import {
  DEFAULT_PAYMENT_CONFIG,
  getBasePaymentType,
  getPaymentMethodLabel,
  isOversizedProduct,
  isPickupPaymentMethod,
  resolvePaymentMethodCode,
  type BasePaymentType,
  type FulfillmentMode,
  type PaymentMethodCode,
  type StorePaymentConfig,
} from "@/lib/payment-methods";

type CheckoutStep = 1 | 2;

interface FormData {
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  customerCity: string;
  customerProvince: string;
  customerPostalCode: string;
  notes: string;
  _honeypot: string;
}

const EMPTY_FORM: FormData = {
  customerName: "",
  customerPhone: "",
  customerAddress: "",
  customerCity: "Kota Kupang",
  customerProvince: "Nusa Tenggara Timur",
  customerPostalCode: "85228",
  notes: "",
  _honeypot: "",
};

const EMPTY_LOCATION: LocationValue = {
  latitude: null,
  longitude: null,
  locationNote: "",
};

function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(amount);
}

function validateCheckoutForm(
  form: FormData,
  fulfillment: FulfillmentMode,
  location: LocationValue
): string | null {
  if (form._honeypot.trim().length > 0) {
    return "Permintaan tidak valid.";
  }
  const name = form.customerName.trim();
  if (name.length < 2 || name.length > 100) {
    return "Nama lengkap minimal 2 karakter (maksimal 100).";
  }
  const phone = form.customerPhone.trim();
  const phoneDigits = phone.replace(/\D/g, "");
  if (
    !/^[0-9+\-\s()]+$/.test(phone) ||
    phoneDigits.length < 8 ||
    phone.length > 20
  ) {
    return "Nomor HP / WhatsApp tidak valid (minimal 8 digit).";
  }

  if (fulfillment !== "PICKUP") {
    const hasCoords =
      typeof location.latitude === "number" &&
      typeof location.longitude === "number";
    const addr = form.customerAddress.trim();

    if (!hasCoords && addr.length < 5) {
      return "Izinkan deteksi lokasi GPS atau isi alamat lengkap minimal 5 karakter.";
    }
    if (location.locationNote.trim().length < 3) {
      return "Keterangan / patokan lokasi wajib diisi agar kurir mudah menemukan titik Anda.";
    }
    if (!hasCoords) {
      const city = form.customerCity.trim();
      const prov = form.customerProvince.trim();
      const postal = form.customerPostalCode.trim();
      if (city.length < 2 || prov.length < 2 || !/^\d{5,10}$/.test(postal)) {
        return "Lengkapi Kota, Provinsi, dan Kode Pos (5–10 digit).";
      }
    }
  }

  if (form.notes.trim().length > 500) {
    return "Catatan maksimal 500 karakter.";
  }
  return null;
}

const inputClass =
  "w-full px-4 py-3 border border-stone-300 text-sm font-light text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-stone-900 transition-colors bg-white";

const BASE_PAYMENT_OPTIONS: readonly {
  code: BasePaymentType;
  label: string;
  descDelivery: string;
  descPickup: string;
}[] = [
  {
    code: "BANK_TRANSFER",
    label: "Transfer Bank (TF)",
    descDelivery: "Transfer ke rekening Koperasi, pesanan diantar ke lokasi.",
    descPickup: "Transfer ke rekening Koperasi, lalu ambil di Koperasi.",
  },
  {
    code: "QRIS",
    label: "QRIS",
    descDelivery: "Scan barcode QRIS, pesanan diantar ke lokasi.",
    descPickup: "Scan barcode QRIS, lalu ambil langsung di Koperasi.",
  },
  {
    code: "CASH",
    label: "Tunai (Cash)",
    descDelivery: "COD Area Kupang — bayar tunai saat kurir tiba.",
    descPickup: "Bayar tunai langsung saat mengambil pesanan di Koperasi.",
  },
];

export default function CheckoutModal({
  paymentConfig = DEFAULT_PAYMENT_CONFIG,
}: {
  paymentConfig?: StorePaymentConfig;
}) {
  const isCheckoutOpen = useCartStore((s) => s.isCheckoutOpen);
  const closeCheckout = useCartStore((s) => s.closeCheckout);
  const items = useCartStore((s) => s.items);
  const clearCart = useCartStore((s) => s.clearCart);
  const subtotal = useCartStore(cartSubtotal);

  const [step, setStep] = useState<CheckoutStep>(1);
  const [form, setForm] = useState<FormData>(EMPTY_FORM);
  const [fulfillmentMode, setFulfillmentMode] =
    useState<FulfillmentMode>("DELIVERY");
  const [basePayment, setBasePayment] =
    useState<BasePaymentType>("BANK_TRANSFER");
  const [location, setLocation] = useState<LocationValue>(EMPTY_LOCATION);
  const [showManualAddress, setShowManualAddress] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [orderCode, setOrderCode] = useState<string | null>(null);
  const [submittedMethod, setSubmittedMethod] = useState<PaymentMethodCode>(
    "BANK_TRANSFER_DELIVERY"
  );
  const [submittedTotal, setSubmittedTotal] = useState<number>(0);
  const [waUrl, setWaUrl] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<"ticket" | "rekening" | null>(null);

  const [idempotencyKey] = useState(() =>
    typeof crypto !== "undefined" ? crypto.randomUUID() : Math.random().toString(36)
  );

  if (!isCheckoutOpen) return null;

  const oversizedItems = items.filter((item) =>
    isOversizedProduct(item.name, item.category)
  );
  const mustPickupOnly = oversizedItems.length > 0;
  const effectiveFulfillment: FulfillmentMode = mustPickupOnly
    ? "PICKUP"
    : fulfillmentMode;
  const effectivePaymentMethod = resolvePaymentMethodCode(
    basePayment,
    effectiveFulfillment
  );

  const handleClose = () => {
    closeCheckout();
    setTimeout(() => {
      setStep(1);
      setForm(EMPTY_FORM);
      setFulfillmentMode("DELIVERY");
      setBasePayment("BANK_TRANSFER");
      setLocation(EMPTY_LOCATION);
      setShowManualAddress(false);
      setError(null);
      setOrderCode(null);
      setWaUrl(null);
      setCopiedKey(null);
    }, 300);
  };

  const handleField = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    if (error) setError(null);
  };

  const handleAutoAddressResolved = (resolved: ResolvedAddressData) => {
    setForm((prev) => ({
      ...prev,
      customerAddress: resolved.address,
      customerCity: resolved.city,
      customerProvince: resolved.province,
      customerPostalCode: resolved.postalCode,
    }));
  };

  const copyToClipboard = async (text: string, key: "ticket" | "rekening") => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // Abaikan jika clipboard diblokir browser
    }
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (loading) return;

    if (items.length === 0) {
      setError("Keranjang Anda kosong.");
      return;
    }

    const validationError = validateCheckoutForm(
      form,
      effectiveFulfillment,
      location
    );
    if (validationError) {
      setError(validationError);
      return;
    }

    const isPickup = effectiveFulfillment === "PICKUP";
    const resolvedLat = isPickup ? -10.1656 : location.latitude;
    const resolvedLng = isPickup ? 123.6214 : location.longitude;
    const fallbackCoordAddress =
      resolvedLat !== null && resolvedLng !== null
        ? `Titik Koordinat (${resolvedLat}, ${resolvedLng})`
        : paymentConfig.pickupAddress;
    const resolvedNote = isPickup
      ? location.locationNote.trim() || "Ambil langsung di Koperasi Lapas Kupang"
      : location.locationNote.trim();

    setLoading(true);
    setError(null);
    try {
      const payload = {
        customerName: form.customerName.trim(),
        customerPhone: form.customerPhone.trim(),
        customerAddress: isPickup
          ? paymentConfig.pickupAddress
          : form.customerAddress.trim() || fallbackCoordAddress,
        customerCity: isPickup
          ? "Kota Kupang"
          : form.customerCity.trim() || "Kota Kupang",
        customerProvince: isPickup
          ? "Nusa Tenggara Timur"
          : form.customerProvince.trim() || "Nusa Tenggara Timur",
        customerPostalCode: isPickup
          ? "85228"
          : /^\d{5,10}$/.test(form.customerPostalCode.trim())
          ? form.customerPostalCode.trim()
          : "85228",
        paymentMethod: effectivePaymentMethod,
        customerLatitude: resolvedLat,
        customerLongitude: resolvedLng,
        locationNote: resolvedNote || undefined,
        notes: form.notes.trim() || undefined,
        _honeypot: form._honeypot,
        items: items.map((i) => ({
          productId: i.id,
          productName: i.name,
          productPrice: i.price,
          quantity: i.quantity,
        })),
      };

      const res = await fetch("/api/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Idempotency-Key": idempotencyKey,
        },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as {
        success: boolean;
        orderCode?: string;
        paymentMethod?: PaymentMethodCode;
        totalAmount?: number;
        waUrl?: string;
        error?: string;
      };

      if (!res.ok || !data.success || !data.orderCode) {
        setError(data.error ?? "Terjadi kesalahan. Coba lagi.");
        return;
      }

      const safeWaUrl =
        data.waUrl && /^https:\/\/wa\.me\/\d+/i.test(data.waUrl)
          ? data.waUrl
          : null;

      setOrderCode(data.orderCode);
      setSubmittedMethod(data.paymentMethod ?? effectivePaymentMethod);
      setSubmittedTotal(data.totalAmount ?? subtotal);
      setWaUrl(safeWaUrl);
      clearCart();
      setStep(2);
    } catch {
      setError("Koneksi gagal. Periksa internet Anda dan coba lagi.");
    } finally {
      setLoading(false);
    }
  };

  const hasCoords =
    typeof location.latitude === "number" &&
    typeof location.longitude === "number";

  const detectedAddressSummary = [
    form.customerAddress,
    form.customerCity,
    form.customerProvince,
    form.customerPostalCode,
  ]
    .filter((s) => s.trim().length > 0)
    .join(", ");

  const submittedBasePayment = getBasePaymentType(submittedMethod);
  const submittedIsPickup = isPickupPaymentMethod(submittedMethod);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Overlay */}
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-[2px] animate-fade-in"
        onClick={handleClose}
      />

      {/* Modal */}
      <div className="relative bg-white w-full max-w-xl max-h-[90vh] overflow-y-auto animate-fade-in-up border border-stone-200">
        {/* Header */}
        <div className="sticky top-0 bg-white text-stone-900 z-10 flex items-center justify-between px-6 sm:px-8 py-4 border-b border-stone-200">
          <h2 className="text-[11px] uppercase tracking-[0.2em] text-stone-900 font-normal">
            {step === 2 ? "Tiket Pesanan & Pembayaran" : "Checkout Cepat"}
          </h2>
          <button
            type="button"
            onClick={handleClose}
            className="text-stone-400 hover:text-stone-900 transition-colors cursor-pointer"
            aria-label="Tutup checkout"
          >
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.5}
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        <div className="px-6 sm:px-8 py-6">
          {/* ── Step 1: Data Ringkas, Pengiriman/Ambil & Metode Bayar ── */}
          {step === 1 && (
            <form onSubmit={(e) => void handleSubmit(e)} noValidate>
              {/* Honeypot anti-bot field (wajib kosong) */}
              <input
                type="text"
                name="_honeypot"
                value={form._honeypot}
                onChange={handleField}
                className="hidden"
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
              />

              {/* Order Summary */}
              <div className="mb-6 pb-4 border-b border-stone-200">
                <p className="text-[11px] uppercase tracking-[0.15em] text-stone-400 font-normal mb-3">
                  Ringkasan Pesanan
                </p>
                <div className="space-y-2 mb-3">
                  {items.map((item) => (
                    <div key={item.id} className="flex justify-between text-sm">
                      <span className="text-stone-600 font-light truncate mr-4">
                        {item.name} × {item.quantity}
                      </span>
                      <span className="text-stone-900 font-normal shrink-0">
                        {formatRupiah(item.price * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="flex justify-between pt-3 border-t border-stone-200">
                  <span className="text-sm text-stone-600">Total</span>
                  <span className="text-base text-stone-900 font-normal">
                    {formatRupiah(subtotal)}
                  </span>
                </div>
              </div>

              {/* 1. Fulfillment Selector */}
              <div className="mb-6">
                <p className="text-[11px] uppercase tracking-[0.15em] text-stone-400 font-normal mb-3">
                  1. Metode Pengambilan / Pengiriman
                </p>

                {mustPickupOnly && (
                  <div className="mb-3 border border-stone-300 bg-stone-50 p-3 text-xs text-stone-700 leading-relaxed">
                    <span className="font-medium text-stone-900">
                      Khusus Pengambilan di Koperasi:
                    </span>{" "}
                    Keranjang memuat produk berukuran besar (
                    {oversizedItems.map((i) => i.name).join(", ")}) sehingga hanya tersedia untuk diambil langsung di Koperasi Lapas Kupang.
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={mustPickupOnly}
                    onClick={() => {
                      if (!mustPickupOnly) {
                        setFulfillmentMode("DELIVERY");
                        if (error) setError(null);
                      }
                    }}
                    className={`text-left p-3.5 border transition-colors ${
                      mustPickupOnly
                        ? "border-stone-200 bg-stone-100 text-stone-400 cursor-not-allowed opacity-70"
                        : effectiveFulfillment === "DELIVERY"
                        ? "border-stone-900 bg-stone-900 text-white cursor-pointer"
                        : "border-stone-200 bg-white text-stone-900 hover:border-stone-900 cursor-pointer"
                    }`}
                  >
                    <p className="text-xs font-normal tracking-wide">
                      Antar / Kurir Area Kupang
                    </p>
                    <p
                      className={`text-[11px] font-light mt-1 leading-snug ${
                        mustPickupOnly
                          ? "text-stone-400"
                          : effectiveFulfillment === "DELIVERY"
                          ? "text-white/80"
                          : "text-stone-500"
                      }`}
                    >
                      {mustPickupOnly
                        ? "Tidak tersedia untuk produk berukuran besar."
                        : "Pesanan diantar ke titik lokasi GPS Anda."}
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setFulfillmentMode("PICKUP");
                      if (error) setError(null);
                    }}
                    className={`text-left p-3.5 border transition-colors cursor-pointer ${
                      effectiveFulfillment === "PICKUP"
                        ? "border-stone-900 bg-stone-900 text-white"
                        : "border-stone-200 bg-white text-stone-900 hover:border-stone-900"
                    }`}
                  >
                    <p className="text-xs font-normal tracking-wide">
                      Ambil di Koperasi
                    </p>
                    <p
                      className={`text-[11px] font-light mt-1 leading-snug ${
                        effectiveFulfillment === "PICKUP"
                          ? "text-white/80"
                          : "text-stone-500"
                      }`}
                    >
                      Ambil langsung di Koperasi Lapas Kelas IIA Kupang.
                    </p>
                  </button>
                </div>
              </div>

              {/* 2. Payment Method Selector (Works for Both Delivery & Pickup) */}
              <div className="mb-6">
                <p className="text-[11px] uppercase tracking-[0.15em] text-stone-400 font-normal mb-3">
                  2. Metode Pembayaran
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {BASE_PAYMENT_OPTIONS.map((m) => {
                    const active = basePayment === m.code;
                    const desc =
                      effectiveFulfillment === "PICKUP"
                        ? m.descPickup
                        : m.descDelivery;
                    return (
                      <button
                        key={m.code}
                        type="button"
                        onClick={() => {
                          setBasePayment(m.code);
                          if (error) setError(null);
                        }}
                        className={`text-left p-3.5 border transition-colors cursor-pointer ${
                          active
                            ? "border-stone-900 bg-stone-900 text-white"
                            : "border-stone-200 bg-white text-stone-900 hover:border-stone-900"
                        }`}
                      >
                        <p className="text-xs font-normal tracking-wide">
                          {m.label}
                        </p>
                        <p
                          className={`text-[11px] font-light mt-1 leading-snug ${
                            active ? "text-white/80" : "text-stone-500"
                          }`}
                        >
                          {desc}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 3. Customer & Location Section */}
              <p className="text-[11px] uppercase tracking-[0.15em] text-stone-400 font-normal mb-4">
                {effectiveFulfillment === "PICKUP"
                  ? "3. Data Pemesan & Lokasi Koperasi"
                  : "3. Data Pemesan & Lokasi Pengantaran"}
              </p>

              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[12px] text-stone-600 font-light mb-1.5">
                      Nama Lengkap *
                    </label>
                    <input
                      name="customerName"
                      value={form.customerName}
                      onChange={handleField}
                      type="text"
                      maxLength={100}
                      required
                      placeholder="Nama penerima"
                      className={inputClass}
                      style={{ borderRadius: 0 }}
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] text-stone-600 font-light mb-1.5">
                      Nomor HP / WhatsApp *
                    </label>
                    <input
                      name="customerPhone"
                      value={form.customerPhone}
                      onChange={handleField}
                      type="tel"
                      maxLength={20}
                      required
                      placeholder="0812..."
                      className={inputClass}
                      style={{ borderRadius: 0 }}
                    />
                  </div>
                </div>

                {effectiveFulfillment === "PICKUP" ? (
                  <div className="border border-stone-200 bg-stone-50 p-4 space-y-1.5">
                    <p className="text-[11px] uppercase tracking-[0.15em] text-stone-900 font-medium">
                      Lokasi Pengambilan Pesanan
                    </p>
                    <p className="text-xs text-stone-800 leading-relaxed">
                      {paymentConfig.pickupAddress}
                    </p>
                    <p className="text-[11px] text-stone-500 font-light">
                      {basePayment === "CASH"
                        ? "Tunjukkan kode tiket dan lakukan pembayaran tunai langsung di Koperasi."
                        : "Selesaikan pembayaran sesuai instruksi di langkah berikutnya, lalu tunjukkan kode tiket saat mengambil pesanan."}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <LocationPicker
                      value={location}
                      autoRequest
                      detectedAddressText={
                        hasCoords ? detectedAddressSummary : undefined
                      }
                      onChange={(next) => {
                        setLocation(next);
                        if (error) setError(null);
                      }}
                      onAutoAddressResolved={handleAutoAddressResolved}
                      onLocationDenied={() => setShowManualAddress(true)}
                    />

                    {hasCoords && !showManualAddress && (
                      <button
                        type="button"
                        onClick={() => setShowManualAddress(true)}
                        className="text-[11px] text-stone-600 hover:text-stone-900 underline underline-offset-2 cursor-pointer"
                      >
                        Ubah detail alamat manual (jika perlu)
                      </button>
                    )}

                    {(showManualAddress || !hasCoords) && (
                      <div className="border border-stone-200 bg-stone-50 p-4 space-y-3">
                        <div>
                          <label className="block text-[12px] text-stone-600 font-light mb-1">
                            Alamat Lengkap {hasCoords ? "(otomatis terisi)" : "*"}
                          </label>
                          <input
                            name="customerAddress"
                            value={form.customerAddress}
                            onChange={handleField}
                            type="text"
                            maxLength={500}
                            placeholder="Jalan, No. Rumah, Kelurahan"
                            className={inputClass}
                            style={{ borderRadius: 0 }}
                          />
                        </div>
                        <div className="grid grid-cols-3 gap-2.5">
                          <div>
                            <label className="block text-[11px] text-stone-500 font-light mb-1">
                              Kota
                            </label>
                            <input
                              name="customerCity"
                              value={form.customerCity}
                              onChange={handleField}
                              type="text"
                              maxLength={100}
                              className={inputClass}
                              style={{ borderRadius: 0 }}
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] text-stone-500 font-light mb-1">
                              Provinsi
                            </label>
                            <input
                              name="customerProvince"
                              value={form.customerProvince}
                              onChange={handleField}
                              type="text"
                              maxLength={100}
                              className={inputClass}
                              style={{ borderRadius: 0 }}
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] text-stone-500 font-light mb-1">
                              Kode Pos
                            </label>
                            <input
                              name="customerPostalCode"
                              value={form.customerPostalCode}
                              onChange={handleField}
                              type="text"
                              inputMode="numeric"
                              maxLength={10}
                              className={inputClass}
                              style={{ borderRadius: 0 }}
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <div>
                  <label className="block text-[12px] text-stone-600 font-light mb-1.5">
                    Catatan (opsional)
                  </label>
                  <input
                    name="notes"
                    value={form.notes}
                    onChange={handleField}
                    type="text"
                    maxLength={500}
                    placeholder="Mis. waktu pengantaran / pengambilan"
                    className={inputClass}
                    style={{ borderRadius: 0 }}
                  />
                </div>
              </div>

              {error && (
                <p className="mt-4 text-[12px] text-red-600 font-light">{error}</p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full mt-7 py-4 bg-stone-900 text-white text-[11px] uppercase tracking-[0.15em] font-normal hover:bg-stone-800 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {loading ? "Memproses..." : "Buat Tiket Pesanan"}
              </button>
            </form>
          )}

          {/* ── Step 2: Tiket, Instruksi Pembayaran & Tracking Link ──── */}
          {step === 2 && orderCode && (
            <div className="py-4 space-y-6">
              <div className="text-center">
                <div className="w-14 h-14 border border-stone-900 bg-stone-900 text-white flex items-center justify-center mx-auto mb-4">
                  <svg
                    className="w-7 h-7"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={1.75}
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M4.5 12.75l6 6 9-13.5"
                    />
                  </svg>
                </div>
                <h3
                  className="text-2xl font-light text-stone-900 mb-1"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  Tiket Pesanan Dibuat
                </h3>
                <p className="text-xs text-stone-500 font-light">
                  Simpan kode tiket ini atau lacak lewat ikon tiket di kanan atas navbar.
                </p>

                <div className="mt-4 inline-flex items-center gap-3 border border-stone-300 px-4 py-2.5 bg-stone-50">
                  <span className="font-mono text-sm font-medium text-stone-900 tracking-wider">
                    {orderCode}
                  </span>
                  <button
                    type="button"
                    onClick={() => void copyToClipboard(orderCode, "ticket")}
                    className="text-[10px] uppercase tracking-[0.15em] text-stone-700 hover:text-stone-900 border-l border-stone-300 pl-3 cursor-pointer"
                  >
                    {copiedKey === "ticket" ? "Tersalin" : "Salin"}
                  </button>
                </div>
              </div>

              {/* Payment Instructions Box */}
              <div className="border border-stone-200 bg-stone-50 p-5 space-y-3">
                <div className="flex items-center justify-between border-b border-stone-200 pb-2.5 gap-2">
                  <span className="text-[10px] uppercase tracking-[0.18em] text-stone-500 font-medium">
                    Instruksi Pembayaran
                  </span>
                  <span className="text-xs font-medium text-stone-900 text-right">
                    {getPaymentMethodLabel(submittedMethod)}
                  </span>
                </div>

                <div className="flex items-center justify-between text-sm">
                  <span className="text-stone-600 font-light">Total Bayar</span>
                  <span className="font-medium text-stone-900">
                    {formatRupiah(submittedTotal)}
                  </span>
                </div>

                {submittedBasePayment === "BANK_TRANSFER" && (
                  <div className="border border-stone-200 bg-white p-3.5 space-y-1.5 text-xs">
                    <p className="text-stone-500 font-light">
                      {paymentConfig.bankName}
                    </p>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-sm font-medium text-stone-900">
                        {paymentConfig.bankAccountNumber}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          void copyToClipboard(
                            paymentConfig.bankAccountNumber,
                            "rekening"
                          )
                        }
                        className="px-2.5 py-1 border border-stone-300 text-[10px] uppercase tracking-wider text-stone-800 hover:border-stone-900 cursor-pointer"
                      >
                        {copiedKey === "rekening" ? "Tersalin" : "Salin"}
                      </button>
                    </div>
                    <p className="text-stone-700">
                      a.n. {paymentConfig.bankAccountHolder}
                    </p>
                    <p className="text-[11px] text-stone-500 font-light pt-1 border-t border-stone-100">
                      {submittedIsPickup
                        ? `Pengambilan di Koperasi: ${paymentConfig.pickupAddress}`
                        : "Setelah verifikasi transfer, pesanan akan diantar ke titik lokasi GPS Anda."}
                    </p>
                  </div>
                )}

                {submittedBasePayment === "QRIS" && (
                  <div className="border border-stone-200 bg-white p-4 flex flex-col items-center text-center gap-2.5">
                    {paymentConfig.qrisImageUrl ? (
                      <img
                        src={paymentConfig.qrisImageUrl}
                        alt="Barcode QRIS PASzar Koperasi Lapas Kupang"
                        className="w-48 h-48 object-contain border border-stone-200"
                      />
                    ) : (
                      <div className="w-44 h-44 border border-dashed border-stone-300 bg-stone-50 flex items-center justify-center p-4 text-[11px] text-stone-500 font-light">
                        Barcode QRIS belum diunggah di Pengaturan Admin. Klik WhatsApp di bawah untuk menerima QRIS resmi Koperasi.
                      </div>
                    )}
                    <p className="text-[11px] text-stone-500 font-light">
                      Scan menggunakan QRIS (Mobile Banking / GoPay / OVO / DANA), lalu konfirmasi via WhatsApp.{" "}
                      {submittedIsPickup
                        ? `Ambil pesanan di ${paymentConfig.pickupAddress}.`
                        : "Pesanan akan diantar ke titik lokasi GPS Anda."}
                    </p>
                  </div>
                )}

                {submittedBasePayment === "CASH" && submittedIsPickup && (
                  <div className="border border-stone-200 bg-white p-3.5 text-xs text-stone-700 space-y-1">
                    <p className="font-medium text-stone-900">
                      Bayar Tunai di Lokasi Koperasi:
                    </p>
                    <p>{paymentConfig.pickupAddress}</p>
                  </div>
                )}

                {submittedBasePayment === "CASH" && !submittedIsPickup && (
                  <div className="border border-stone-200 bg-white p-3.5 text-xs text-stone-700 space-y-1">
                    <p className="font-medium text-stone-900">
                      Bayar Tunai di Tempat (COD Kupang)
                    </p>
                    <p>
                      Siapkan uang tunai sebesar {formatRupiah(submittedTotal)}. Kurir Koperasi akan menuju titik GPS Anda setelah dikonfirmasi.
                    </p>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="space-y-2.5">
                {waUrl && (
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block w-full py-3.5 bg-stone-900 text-white text-[11px] uppercase tracking-[0.15em] font-normal hover:bg-stone-800 transition-colors text-center"
                  >
                    Konfirmasi via WhatsApp
                  </a>
                )}
                <Link
                  href={`/lacak?code=${encodeURIComponent(orderCode)}`}
                  onClick={handleClose}
                  className="block w-full py-3.5 border border-stone-300 text-stone-900 text-[11px] uppercase tracking-[0.15em] font-normal hover:border-stone-900 hover:bg-stone-50 transition-colors text-center"
                >
                  Lacak Status Tiket Sekarang
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

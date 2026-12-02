// ============================================================
// PASzar — Dedicated Checkout Page Client (Bilingual ID / EN)
// ============================================================

"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useCartStore, cartSubtotal } from "@/stores/cartStore";
import { useDictionary } from "@/hooks/useDictionary";
import { useEffectiveLang } from "@/components/public/LangHydrator";
import { translateCategoryName } from "@/lib/category-i18n";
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

const inputClass =
  "w-full px-4 py-3 border border-stone-300 text-sm font-light text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-stone-900 transition-colors bg-white";

export default function CheckoutClient({
  paymentConfig = DEFAULT_PAYMENT_CONFIG,
}: {
  paymentConfig?: StorePaymentConfig;
}) {
  const dict = useDictionary();
  const c = dict.checkout;
  const lang = useEffectiveLang();
  const isEn = lang === "en";

  const items = useCartStore((s) => s.items);
  const updateQty = useCartStore((s) => s.updateQty);
  const removeItem = useCartStore((s) => s.removeItem);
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
  const totalUnitCount = items.reduce((sum, item) => sum + item.quantity, 0);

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

  const validateForm = (): string | null => {
    if (form._honeypot.trim().length > 0) return c.validation.invalid;
    const name = form.customerName.trim();
    if (name.length < 2 || name.length > 100) return c.validation.nameLen;

    const phone = form.customerPhone.trim();
    const phoneDigits = phone.replace(/\D/g, "");
    if (
      !/^[0-9+\-\s()]+$/.test(phone) ||
      phoneDigits.length < 8 ||
      phone.length > 20
    ) {
      return c.validation.phoneInvalid;
    }

    if (effectiveFulfillment !== "PICKUP") {
      const hasCoords =
        typeof location.latitude === "number" &&
        typeof location.longitude === "number";
      const addr = form.customerAddress.trim();

      if (!hasCoords && addr.length < 5) return c.validation.locationRequired;
      if (location.locationNote.trim().length < 3) return c.validation.noteRequired;
      if (!hasCoords) {
        const city = form.customerCity.trim();
        const prov = form.customerProvince.trim();
        const postal = form.customerPostalCode.trim();
        if (city.length < 2 || prov.length < 2 || !/^\d{5,10}$/.test(postal)) {
          return c.validation.cityProvPostal;
        }
      }
    }

    if (form.notes.trim().length > 500) return c.validation.notesLen;
    return null;
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (loading) return;

    if (items.length === 0) {
      setError(c.validation.emptyCart);
      return;
    }

    const validationError = validateForm();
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
        setError(data.error ?? c.validation.genericError);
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
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setError(c.validation.connectionError);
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

  const paymentOptions: readonly {
    code: BasePaymentType;
    label: string;
    descDelivery: string;
    descPickup: string;
  }[] = [
    {
      code: "BANK_TRANSFER",
      label: c.paymentOptions.bankLabel,
      descDelivery: c.paymentOptions.bankDeliveryDesc,
      descPickup: c.paymentOptions.bankPickupDesc,
    },
    {
      code: "QRIS",
      label: c.paymentOptions.qrisLabel,
      descDelivery: c.paymentOptions.qrisDeliveryDesc,
      descPickup: c.paymentOptions.qrisPickupDesc,
    },
    {
      code: "CASH",
      label: c.paymentOptions.cashLabel,
      descDelivery: c.paymentOptions.cashDeliveryDesc,
      descPickup: c.paymentOptions.cashPickupDesc,
    },
  ];

  const activePaymentLabel =
    paymentOptions.find((opt) => opt.code === basePayment)?.label ??
    c.paymentOptions.bankLabel;

  const submittedBasePayment = getBasePaymentType(submittedMethod);
  const submittedIsPickup = isPickupPaymentMethod(submittedMethod);

  return (
    <div className="bg-white min-h-screen pt-20 sm:pt-24 pb-16 sm:pb-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Top Breadcrumb + Page Title */}
        <div className="border-b border-stone-200 pb-6 mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <nav className="flex items-center gap-1.5 text-[10px] uppercase tracking-widest text-stone-400 mb-3">
              <Link href="/" className="hover:text-stone-900 transition-colors">
                {dict.katalog.breadcrumb.home}
              </Link>
              <span className="text-stone-300">/</span>
              <span className="text-stone-800">{c.breadcrumb}</span>
            </nav>
            <h1
              className="text-3xl md:text-4xl font-light text-stone-900 tracking-tight"
              style={{ fontFamily: "var(--font-display)" }}
            >
              {step === 2 ? c.step2Title : c.pageTitle}
            </h1>
          </div>

          {step === 1 && (
            <Link
              href="/katalog"
              className="text-[11px] uppercase tracking-[0.15em] text-stone-500 hover:text-stone-900 border-b border-stone-300 pb-0.5 transition-colors self-start sm:self-auto"
            >
              ← {c.backToShop}
            </Link>
          )}
        </div>

        {/* Clean 2-Step Checkout Progress Bar */}
        <div className="flex flex-wrap items-center gap-3 sm:gap-6 border-b border-stone-100 pb-5 mb-9 text-[11px] uppercase tracking-[0.16em]">
          <div
            className={`flex items-center gap-2.5 ${
              step === 1 ? "text-stone-900 font-medium" : "text-stone-400"
            }`}
          >
            <span
              className={`w-5 h-5 flex items-center justify-center border text-[10px] ${
                step === 1
                  ? "bg-stone-900 border-stone-900 text-white"
                  : "border-stone-300 text-stone-500"
              }`}
            >
              1
            </span>
            <span>{isEn ? "Delivery & Payment" : "Pengiriman & Pembayaran"}</span>
          </div>
          <span className="h-px w-8 bg-stone-200" aria-hidden="true" />
          <div
            className={`flex items-center gap-2.5 ${
              step === 2 ? "text-stone-900 font-medium" : "text-stone-400"
            }`}
          >
            <span
              className={`w-5 h-5 flex items-center justify-center border text-[10px] ${
                step === 2
                  ? "bg-stone-900 border-stone-900 text-white"
                  : "border-stone-300 text-stone-500"
              }`}
            >
              2
            </span>
            <span>{isEn ? "Ticket & Confirmation" : "Tiket & Konfirmasi"}</span>
          </div>
        </div>

        {/* Empty Cart State */}
        {step === 1 && items.length === 0 && (
          <div className="max-w-lg mx-auto py-14 sm:py-16 text-center border border-stone-200 bg-stone-50 px-6">
            <Image
              src="/images/mascots/dola.webp"
              alt="Maskot Dola Kemenimipas NTT"
              width={160}
              height={224}
              className="w-24 h-32 object-contain mx-auto mb-5"
              sizes="96px"
            />
            <h2
              className="text-2xl font-light text-stone-900 mb-2"
              style={{ fontFamily: "var(--font-display)" }}
            >
              {c.emptyTitle}
            </h2>
            <p className="text-sm text-stone-500 font-light leading-relaxed mb-8">
              {c.emptyDesc}
            </p>
            <Link
              href="/katalog"
              className="inline-flex items-center justify-center px-8 py-3.5 bg-stone-900 text-white text-[11px] uppercase tracking-[0.18em] font-normal hover:bg-stone-800 transition-colors"
            >
              {c.emptyCta}
            </Link>
          </div>
        )}

        {/* Step 1: 2-Column Checkout Form & Interactive Order Summary */}
        {step === 1 && items.length > 0 && (
          <form
            onSubmit={(e) => void handleSubmit(e)}
            noValidate
            className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start"
          >
            {/* Left Column: Fulfillment, Payment & Customer Details */}
            <div className="lg:col-span-7 space-y-8">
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

              {/* 1. Fulfillment Selector */}
              <section>
                <p className="text-[11px] uppercase tracking-[0.15em] text-stone-400 font-normal mb-3">
                  {c.fulfillmentTitle}
                </p>

                {mustPickupOnly && (
                  <div className="mb-3 border border-stone-300 bg-stone-50 p-3.5 text-xs text-stone-700 leading-relaxed">
                    <span className="font-medium text-stone-900">
                      {c.oversizedTitle}
                    </span>{" "}
                    {c.oversizedDesc(oversizedItems.map((i) => i.name).join(", "))}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    disabled={mustPickupOnly}
                    onClick={() => {
                      if (!mustPickupOnly) {
                        setFulfillmentMode("DELIVERY");
                        if (error) setError(null);
                      }
                    }}
                    className={`text-left p-4 border transition-colors ${
                      mustPickupOnly
                        ? "border-stone-200 bg-stone-100 text-stone-400 cursor-not-allowed opacity-70"
                        : effectiveFulfillment === "DELIVERY"
                        ? "border-stone-900 bg-stone-900 text-white cursor-pointer"
                        : "border-stone-200 bg-white text-stone-900 hover:border-stone-900 cursor-pointer"
                    }`}
                  >
                    <p className="text-xs font-normal tracking-wide">
                      {c.deliveryTitle}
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
                      {mustPickupOnly ? c.deliveryDisabledDesc : c.deliveryDesc}
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setFulfillmentMode("PICKUP");
                      if (error) setError(null);
                    }}
                    className={`text-left p-4 border transition-colors cursor-pointer ${
                      effectiveFulfillment === "PICKUP"
                        ? "border-stone-900 bg-stone-900 text-white"
                        : "border-stone-200 bg-white text-stone-900 hover:border-stone-900"
                    }`}
                  >
                    <p className="text-xs font-normal tracking-wide">
                      {c.pickupTitle}
                    </p>
                    <p
                      className={`text-[11px] font-light mt-1 leading-snug ${
                        effectiveFulfillment === "PICKUP"
                          ? "text-white/80"
                          : "text-stone-500"
                      }`}
                    >
                      {c.pickupDesc}
                    </p>
                  </button>
                </div>
              </section>

              {/* 2. Payment Method Selector */}
              <section>
                <p className="text-[11px] uppercase tracking-[0.15em] text-stone-400 font-normal mb-3">
                  {c.paymentTitle}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {paymentOptions.map((m) => {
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
                        className={`text-left p-4 border transition-colors cursor-pointer ${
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
              </section>

              {/* 3. Customer & Location Details */}
              <section className="space-y-4">
                <p className="text-[11px] uppercase tracking-[0.15em] text-stone-400 font-normal">
                  {effectiveFulfillment === "PICKUP"
                    ? c.customerPickupTitle
                    : c.customerDeliveryTitle}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[12px] text-stone-600 font-light mb-1.5">
                      {c.nameLabel}
                    </label>
                    <input
                      name="customerName"
                      value={form.customerName}
                      onChange={handleField}
                      type="text"
                      maxLength={100}
                      required
                      placeholder={c.namePlaceholder}
                      className={inputClass}
                      style={{ borderRadius: 0 }}
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] text-stone-600 font-light mb-1.5">
                      {c.phoneLabel}
                    </label>
                    <input
                      name="customerPhone"
                      value={form.customerPhone}
                      onChange={handleField}
                      type="tel"
                      maxLength={20}
                      required
                      placeholder={c.phonePlaceholder}
                      className={inputClass}
                      style={{ borderRadius: 0 }}
                    />
                  </div>
                </div>

                {effectiveFulfillment === "PICKUP" ? (
                  <div className="border border-stone-200 bg-stone-50 p-4 space-y-1.5">
                    <p className="text-[11px] uppercase tracking-[0.15em] text-stone-900 font-medium">
                      {c.pickupBoxTitle}
                    </p>
                    <p className="text-xs text-stone-800 leading-relaxed">
                      {paymentConfig.pickupAddress}
                    </p>
                    <p className="text-[11px] text-stone-500 font-light">
                      {basePayment === "CASH"
                        ? c.pickupCashHint
                        : c.pickupTransferHint}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <LocationPicker
                      value={location}
                      lang={lang}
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
                        {c.editManualBtn}
                      </button>
                    )}

                    {(showManualAddress || !hasCoords) && (
                      <div className="border border-stone-200 bg-stone-50 p-4 space-y-3">
                        <div>
                          <label className="block text-[12px] text-stone-600 font-light mb-1">
                            {c.addressLabel}{" "}
                            {hasCoords ? c.addressAutoSuffix : "*"}
                          </label>
                          <input
                            name="customerAddress"
                            value={form.customerAddress}
                            onChange={handleField}
                            type="text"
                            maxLength={500}
                            placeholder={c.addressPlaceholder}
                            className={inputClass}
                            style={{ borderRadius: 0 }}
                          />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                          <div>
                            <label className="block text-[11px] text-stone-500 font-light mb-1">
                              {c.cityLabel}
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
                              {c.provinceLabel}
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
                              {c.postalLabel}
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
                    {c.notesLabel}
                  </label>
                  <input
                    name="notes"
                    value={form.notes}
                    onChange={handleField}
                    type="text"
                    maxLength={500}
                    placeholder={c.notesPlaceholder}
                    className={inputClass}
                    style={{ borderRadius: 0 }}
                  />
                </div>
              </section>

              {error && (
                <p className="text-[12px] text-red-600 bg-red-50 border border-red-200 px-3.5 py-2.5 font-light">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-4 bg-stone-900 text-white text-[11px] uppercase tracking-[0.18em] font-normal hover:bg-stone-800 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {loading ? c.submitLoading : c.submitIdle}
              </button>
            </div>

            {/* Right Column: Sticky Interactive E-Commerce Order Summary */}
            <aside className="lg:col-span-5 lg:sticky lg:top-24 border border-stone-200 bg-stone-50 p-6 space-y-5">
              <div className="flex items-center justify-between border-b border-stone-200 pb-3.5">
                <p className="text-[11px] uppercase tracking-[0.18em] text-stone-900 font-normal">
                  {c.summaryTitle} ({totalUnitCount})
                </p>
                <span className="text-[11px] text-stone-500 font-light">
                  {items.length} {isEn ? "products" : "jenis produk"}
                </span>
              </div>

              <div className="space-y-4 max-h-[48vh] overflow-y-auto pr-1">
                {items.map((item) => (
                  <div
                    key={item.id}
                    className="flex gap-3.5 pb-4 border-b border-stone-200 last:border-b-0 last:pb-0"
                  >
                    <Link
                      href={`/produk/${item.slug}`}
                      className="relative w-16 h-20 bg-white border border-stone-200 shrink-0 overflow-hidden"
                    >
                      <Image
                        src={item.image}
                        alt={item.name}
                        fill
                        className="object-cover"
                        sizes="64px"
                      />
                    </Link>

                    <div className="flex-1 min-w-0">
                      {item.category && (
                        <p className="text-[9px] uppercase tracking-[0.16em] text-stone-400 truncate">
                          {translateCategoryName(item.category, lang)}
                        </p>
                      )}
                      <Link
                        href={`/produk/${item.slug}`}
                        className="text-sm text-stone-900 font-normal leading-snug line-clamp-2 hover:underline"
                      >
                        {item.name}
                      </Link>
                      <p className="text-xs text-stone-500 font-light mt-0.5">
                        {formatRupiah(item.price)}
                      </p>

                      <div className="flex items-center justify-between gap-2 mt-2.5">
                        <div className="inline-flex items-center border border-stone-300 bg-white">
                          <button
                            type="button"
                            onClick={() => updateQty(item.id, item.quantity - 1)}
                            aria-label={isEn ? "Decrease" : "Kurangi"}
                            className="w-6 h-6 flex items-center justify-center text-stone-500 hover:text-stone-900 text-xs cursor-pointer"
                          >
                            −
                          </button>
                          <span className="w-7 h-6 flex items-center justify-center text-[11px] text-stone-900 border-x border-stone-300">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQty(item.id, item.quantity + 1)}
                            aria-label={isEn ? "Increase" : "Tambah"}
                            className="w-6 h-6 flex items-center justify-center text-stone-500 hover:text-stone-900 text-xs cursor-pointer"
                          >
                            +
                          </button>
                        </div>

                        <div className="text-right">
                          <p className="text-xs font-medium text-stone-900">
                            {formatRupiah(item.price * item.quantity)}
                          </p>
                          <button
                            type="button"
                            onClick={() => removeItem(item.id)}
                            className="text-[10px] text-stone-400 hover:text-red-700 underline underline-offset-2 cursor-pointer"
                          >
                            {isEn ? "Remove" : "Hapus"}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Cost & Method Breakdown Box */}
              <div className="border-t border-stone-200 pt-4 space-y-2.5 text-xs">
                <div className="flex items-center justify-between text-stone-600 font-light">
                  <span>
                    {c.subtotal} ({totalUnitCount} item)
                  </span>
                  <span className="text-stone-900 font-normal">
                    {formatRupiah(subtotal)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-stone-600 font-light">
                  <span>{isEn ? "Fulfillment" : "Pengiriman / Ambil"}</span>
                  <span className="text-stone-900 font-normal">
                    {effectiveFulfillment === "PICKUP"
                      ? c.pickupTitle
                      : c.deliveryTitle}
                  </span>
                </div>
                <div className="flex items-center justify-between text-stone-600 font-light">
                  <span>{isEn ? "Payment Method" : "Metode Pembayaran"}</span>
                  <span className="text-stone-900 font-normal">
                    {activePaymentLabel}
                  </span>
                </div>
                <div className="flex items-center justify-between text-stone-600 font-light">
                  <span>{isEn ? "Service Fee" : "Biaya Layanan"}</span>
                  <span className="text-stone-900 font-normal">
                    {isEn ? "Free" : "Gratis"}
                  </span>
                </div>

                <div className="flex items-center justify-between text-base text-stone-900 pt-3 border-t border-stone-200">
                  <span className="font-normal">{c.total}</span>
                  <span className="font-medium">{formatRupiah(subtotal)}</span>
                </div>
              </div>

              {/* 3-Point Cooperative Assurance Footer */}
              <div className="border-t border-stone-200 pt-4 space-y-1.5 text-[11px] text-stone-500 font-light">
                <p>✓ {isEn ? "Official order desk of Koperasi Lapas Kupang" : "Pesanan diproses langsung oleh Koperasi Lapas Kupang"}</p>
                <p>✓ {isEn ? "Trackable real-time order & payment ticket" : "Kode tiket terpantau real-time via menu Lacak Tiket"}</p>
                <p>✓ {isEn ? "100% authentic guided artisan craftsmanship" : "100% produk karya autentik warga binaan NTT"}</p>
              </div>
            </aside>
          </form>
        )}

        {/* Step 2: Ticket & Complete Payment Instructions */}
        {step === 2 && orderCode && (
          <div className="max-w-xl mx-auto py-4 space-y-6">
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
              <p className="text-xs text-stone-500 font-light max-w-md mx-auto">
                {c.step2Subtitle}
              </p>

              <div className="mt-5 inline-flex items-center gap-3 border border-stone-300 px-5 py-3 bg-stone-50">
                <span className="font-mono text-sm font-medium text-stone-900 tracking-wider">
                  {orderCode}
                </span>
                <button
                  type="button"
                  onClick={() => void copyToClipboard(orderCode, "ticket")}
                  className="text-[10px] uppercase tracking-[0.15em] text-stone-700 hover:text-stone-900 border-l border-stone-300 pl-3 cursor-pointer"
                >
                  {copiedKey === "ticket" ? c.copiedBtn : c.copyBtn}
                </button>
              </div>
            </div>

            {/* Payment Instructions Box */}
            <div className="border border-stone-200 bg-stone-50 p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-stone-200 pb-3 gap-2">
                <span className="text-[10px] uppercase tracking-[0.18em] text-stone-500 font-medium">
                  {c.instructionsTitle}
                </span>
                <span className="text-xs font-medium text-stone-900 text-right">
                  {getPaymentMethodLabel(submittedMethod)}
                </span>
              </div>

              <div className="flex items-center justify-between text-sm">
                <span className="text-stone-600 font-light">{c.totalDue}</span>
                <span className="font-medium text-stone-900">
                  {formatRupiah(submittedTotal)}
                </span>
              </div>

              {submittedBasePayment === "BANK_TRANSFER" && (
                <div className="space-y-2.5 text-xs">
                  {paymentConfig.bankAccounts.map((bank) => (
                    <div
                      key={bank.id}
                      className="border border-stone-200 bg-white p-4 space-y-1.5"
                    >
                      <p className="text-stone-500 font-light">
                        {bank.bankName}
                      </p>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-sm font-medium text-stone-900">
                          {bank.accountNumber}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            void copyToClipboard(
                              bank.accountNumber,
                              "rekening"
                            )
                          }
                          className="px-2.5 py-1 border border-stone-300 text-[10px] uppercase tracking-wider text-stone-800 hover:border-stone-900 cursor-pointer"
                        >
                          {copiedKey === "rekening" ? c.copiedBtn : c.copyBtn}
                        </button>
                      </div>
                      <p className="text-stone-700">
                        a.n. {bank.accountHolder}
                      </p>
                    </div>
                  ))}
                  <p className="text-[11px] text-stone-500 font-light pt-1">
                    {submittedIsPickup
                      ? c.pickupConfirmNote(paymentConfig.pickupAddress)
                      : c.deliveryConfirmNote}
                  </p>
                </div>
              )}

              {submittedBasePayment === "QRIS" && (
                <div className="border border-stone-200 bg-white p-4 flex flex-col items-center text-center gap-3">
                  {paymentConfig.qrisImageUrl ? (
                    <img
                      src={paymentConfig.qrisImageUrl}
                      alt="Barcode QRIS PASzar Koperasi Lapas Kupang"
                      className="w-48 h-48 object-contain border border-stone-200"
                    />
                  ) : (
                    <div className="w-44 h-44 border border-dashed border-stone-300 bg-stone-50 flex items-center justify-center p-4 text-[11px] text-stone-500 font-light">
                      {c.qrisPlaceholder}
                    </div>
                  )}
                  <p className="text-[11px] text-stone-500 font-light leading-relaxed">
                    {submittedIsPickup
                      ? c.qrisGuidePickup(paymentConfig.pickupAddress)
                      : c.qrisGuideDelivery}
                  </p>
                </div>
              )}

              {submittedBasePayment === "CASH" && submittedIsPickup && (
                <div className="border border-stone-200 bg-white p-4 text-xs text-stone-700 space-y-1">
                  <p className="font-medium text-stone-900">
                    {c.cashPickupHeading}
                  </p>
                  <p>{paymentConfig.pickupAddress}</p>
                </div>
              )}

              {submittedBasePayment === "CASH" && !submittedIsPickup && (
                <div className="border border-stone-200 bg-white p-4 text-xs text-stone-700 space-y-1">
                  <p className="font-medium text-stone-900">
                    {c.cashCodHeading}
                  </p>
                  <p>{c.cashCodBody(formatRupiah(submittedTotal))}</p>
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="space-y-3">
              {waUrl && (
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block w-full py-4 bg-stone-900 text-white text-[11px] uppercase tracking-[0.16em] font-normal hover:bg-stone-800 transition-colors text-center"
                >
                  {c.waButton}
                </a>
              )}
              <Link
                href={`/lacak?code=${encodeURIComponent(orderCode)}`}
                className="block w-full py-3.5 border border-stone-300 text-stone-900 text-[11px] uppercase tracking-[0.16em] font-normal hover:border-stone-900 hover:bg-stone-50 transition-colors text-center"
              >
                {c.trackButton}
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

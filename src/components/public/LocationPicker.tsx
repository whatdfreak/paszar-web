"use client";

import { useEffect, useRef, useState } from "react";
import InteractivePinMap from "@/components/public/InteractivePinMap";

export interface LocationValue {
  latitude: number | null;
  longitude: number | null;
  locationNote: string;
}

export interface ResolvedAddressData {
  address: string;
  city: string;
  province: string;
  postalCode: string;
}

interface NominatimAddress {
  road?: string;
  house_number?: string;
  suburb?: string;
  village?: string;
  neighbourhood?: string;
  city?: string;
  town?: string;
  county?: string;
  municipality?: string;
  state?: string;
  postcode?: string;
}

interface LocationPickerProps {
  value: LocationValue;
  onChange: (next: LocationValue) => void;
  onAutoAddressResolved?: (resolved: ResolvedAddressData) => void;
  onLocationDenied?: () => void;
  autoRequest?: boolean;
  detectedAddressText?: string;
  lang?: "id" | "en";
}

type BrowserPermissionState = "unknown" | "prompt" | "granted" | "denied";

function extractResolvedAddress(
  lat: number,
  lng: number,
  displayName?: string,
  addr?: NominatimAddress
): ResolvedAddressData {
  const streetParts = [
    addr?.road,
    addr?.house_number,
    addr?.neighbourhood || addr?.suburb || addr?.village,
  ].filter((part): part is string => Boolean(part && part.trim()));

  const resolvedAddress =
    streetParts.join(", ") ||
    displayName?.slice(0, 220) ||
    `Titik Koordinat (${lat}, ${lng})`;
  const resolvedCity =
    addr?.city ||
    addr?.town ||
    addr?.county ||
    addr?.municipality ||
    "Kota Kupang";
  const resolvedProvince = addr?.state || "Nusa Tenggara Timur";
  const rawPostal = addr?.postcode?.replace(/\D/g, "") ?? "";
  const resolvedPostal =
    rawPostal.length >= 5 && rawPostal.length <= 10 ? rawPostal : "85228";

  return {
    address: resolvedAddress,
    city: resolvedCity,
    province: resolvedProvince,
    postalCode: resolvedPostal,
  };
}

export default function LocationPicker({
  value,
  onChange,
  onAutoAddressResolved,
  onLocationDenied,
  autoRequest = true,
  detectedAddressText,
  lang = "id",
}: LocationPickerProps) {
  const isEn = lang === "en";
  const [locating, setLocating] = useState(false);
  const [permissionState, setPermissionState] =
    useState<BrowserPermissionState>("unknown");
  const [geoError, setGeoError] = useState<string | null>(null);
  const [focusSeq, setFocusSeq] = useState(0);

  const hasCheckedPermissionRef = useRef(false);
  const latestValueRef = useRef(value);

  useEffect(() => {
    latestValueRef.current = value;
  }, [value]);

  const hasCoords =
    typeof value.latitude === "number" &&
    typeof value.longitude === "number" &&
    !Number.isNaN(value.latitude) &&
    !Number.isNaN(value.longitude);

  const reverseGeocodeCoords = async (lat: number, lng: number) => {
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&accept-language=${
          isEn ? "en" : "id"
        }`
      );
      if (res.ok) {
        const data = (await res.json()) as {
          display_name?: string;
          address?: NominatimAddress;
        };
        onAutoAddressResolved?.(
          extractResolvedAddress(lat, lng, data.display_name, data.address)
        );
      } else {
        onAutoAddressResolved?.(extractResolvedAddress(lat, lng));
      }
    } catch {
      onAutoAddressResolved?.(extractResolvedAddress(lat, lng));
    }
  };

  const requestCurrentLocation = () => {
    setGeoError(null);
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGeoError(
        isEn
          ? "Your browser does not support automatic GPS detection. Open the manual map pin or edit the address below."
          : "Browser tidak mendukung deteksi GPS otomatis. Buka peta manual di bawah atau ubah detail alamat manual."
      );
      onLocationDenied?.();
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        setPermissionState("granted");
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));

        onChange({
          ...latestValueRef.current,
          latitude: lat,
          longitude: lng,
        });
        setFocusSeq((n) => n + 1);

        await reverseGeocodeCoords(lat, lng);
        setLocating(false);
      },
      (err) => {
        setLocating(false);
        if (err.code === err.PERMISSION_DENIED) {
          setPermissionState("denied");
          setGeoError(
            isEn
              ? "Location access is blocked in your browser settings. Enable it via the lock/tune icon next to the URL bar, or place your pin manually on the map below."
              : "Akses lokasi diblokir oleh browser Anda. Aktifkan lewat ikon gembok/pengaturan di sebelah URL browser, atau pasang titik manual pada peta."
          );
        } else {
          setGeoError(
            isEn
              ? "Could not detect GPS coordinates automatically. Try again or place your pin manually on the map."
              : "Titik GPS belum terdeteksi otomatis. Coba lagi atau pasang titik manual pada peta."
          );
        }
        onLocationDenied?.();
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  useEffect(() => {
    if (hasCoords || hasCheckedPermissionRef.current) return;
    hasCheckedPermissionRef.current = true;

    const inspectPermission = async () => {
      try {
        if (
          typeof navigator !== "undefined" &&
          navigator.permissions &&
          typeof navigator.permissions.query === "function"
        ) {
          const status = await navigator.permissions.query({
            name: "geolocation",
          });
          setPermissionState(status.state);

          if ((status.state === "granted" || status.state === "prompt") && autoRequest) {
            requestCurrentLocation();
            return;
          }
          if (status.state === "denied") {
            setGeoError(
              isEn
                ? "Location access is currently blocked in your browser. Enable it via the address bar settings, or place your pin manually on the map."
                : "Akses lokasi saat ini diblokir di pengaturan browser Anda. Aktifkan lewat ikon pengaturan di sebelah URL, atau pasang titik manual pada peta."
            );
            onLocationDenied?.();
            return;
          }
        }
      } catch {
        // Safari atau browser tertentu tidak mendukung Permissions API untuk geolocation
      }
      setPermissionState("prompt");
      if (autoRequest) {
        requestCurrentLocation();
      }
    };

    void inspectPermission();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoRequest, hasCoords]);

  const handlePickManualKupangCenter = async () => {
    const defaultLat = -10.1772;
    const defaultLng = 123.607;
    setGeoError(null);
    onChange({
      ...latestValueRef.current,
      latitude: defaultLat,
      longitude: defaultLng,
    });
    setFocusSeq((n) => n + 1);
    await reverseGeocodeCoords(defaultLat, defaultLng);
  };

  const handleManualPinMove = async (lat: number, lng: number) => {
    setGeoError(null);
    onChange({
      ...latestValueRef.current,
      latitude: lat,
      longitude: lng,
    });
    await reverseGeocodeCoords(lat, lng);
  };

  return (
    <div className="border border-stone-200 bg-stone-50 p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[11px] uppercase tracking-[0.15em] text-stone-900 font-medium">
            {isEn ? "Delivery Pinpoint & Location" : "Titik Lokasi Pengantaran"}
          </p>
          <p className="text-[11px] text-stone-500 font-light mt-0.5">
            {isEn
              ? "Allow browser GPS or drag the map pin to match your exact delivery spot."
              : "Izinkan GPS browser atau geser pin pada peta sesuai lokasi pengantaran Anda."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!hasCoords && (
            <button
              type="button"
              onClick={() => void handlePickManualKupangCenter()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-stone-300 bg-white hover:border-stone-900 text-stone-900 text-[10px] uppercase tracking-[0.14em] transition-colors cursor-pointer"
            >
              {isEn ? "Open Map Pin" : "Pilih Manual di Peta"}
            </button>
          )}
          <button
            type="button"
            onClick={requestCurrentLocation}
            disabled={locating}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-stone-900 hover:bg-stone-800 text-white text-[10px] uppercase tracking-[0.14em] transition-colors disabled:opacity-50 cursor-pointer"
          >
            <svg
              className="w-3.5 h-3.5"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.6}
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z"
              />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z"
              />
            </svg>
            <span>
              {locating
                ? isEn
                  ? "Waiting Permission..."
                  : "Menunggu Izin..."
                : hasCoords
                ? isEn
                  ? "Re-detect GPS"
                  : "Deteksi Ulang GPS"
                : permissionState === "denied"
                ? isEn
                  ? "Retry GPS"
                  : "Coba Lagi GPS"
                : isEn
                ? "Use Current GPS"
                : "Izinkan & Ambil GPS"}
            </span>
          </button>
        </div>
      </div>

      {/* Waiting for native browser permission prompt */}
      {locating && (
        <div className="flex items-center gap-2 border border-stone-200 bg-white px-3 py-2 text-[11px] text-stone-700 font-light">
          <span
            className="w-2 h-2 bg-stone-900 animate-pulse shrink-0"
            aria-hidden="true"
          />
          <span>
            {isEn ? (
              <>
                Waiting for browser permission — choose{" "}
                <span className="font-medium text-stone-900">&ldquo;Allow&rdquo;</span>{" "}
                in your browser notification popup.
              </>
            ) : (
              <>
                Menunggu izin lokasi dari browser — pilih{" "}
                <span className="font-medium text-stone-900">&ldquo;Izinkan&rdquo;</span>{" "}
                pada pop-up notifikasi browser Anda.
              </>
            )}
          </span>
        </div>
      )}

      {geoError && (
        <p className="text-[11px] text-red-700 bg-red-50 border border-red-200 px-3 py-2 font-light leading-relaxed">
          {geoError}
        </p>
      )}

      {/* Detected Address Summary & Map Preview */}
      {hasCoords && value.latitude !== null && value.longitude !== null && (
        <div className="space-y-2">
          <div className="border border-stone-200 bg-white p-3 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] uppercase tracking-[0.15em] text-stone-500 font-medium">
                {isEn ? "Selected Pinpoint" : "Titik Koordinat Terpasang"}
              </span>
              <span className="font-mono text-[11px] text-stone-600">
                {value.latitude}, {value.longitude}
              </span>
            </div>
            {detectedAddressText && (
              <p className="text-xs text-stone-900 font-normal leading-relaxed">
                {detectedAddressText}
              </p>
            )}
          </div>

          <InteractivePinMap
            latitude={value.latitude}
            longitude={value.longitude}
            focusSeq={focusSeq}
            lang={lang}
            onPinMove={(lat, lng) => void handleManualPinMove(lat, lng)}
          />

          <div className="flex justify-end">
            <a
              href={`https://www.google.com/maps?q=${value.latitude},${value.longitude}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[11px] text-stone-900 underline underline-offset-2 hover:text-stone-600 transition-colors"
            >
              {isEn ? "Verify pin on Google Maps →" : "Cek titik di Google Maps →"}
            </a>
          </div>
        </div>
      )}

      {/* Landmark / Keterangan Patokan Lokasi */}
      <div>
        <label className="block text-[12px] text-stone-700 font-normal mb-1">
          {isEn
            ? "Location Landmark / Specific Note *"
            : "Keterangan / Patokan Lokasi *"}
        </label>
        <input
          type="text"
          maxLength={300}
          required
          value={value.locationNote}
          onChange={(e) =>
            onChange({ ...value, locationNote: e.target.value })
          }
          placeholder={
            isEn
              ? "e.g. Black gate house next to grocery kiosk, across Gang Mawar"
              : "Contoh: Rumah pagar hitam sebelah warung, depan gang Mawar"
          }
          className="w-full px-3.5 py-2.5 border border-stone-300 text-xs sm:text-sm font-light text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-stone-900 bg-white transition-colors"
          style={{ borderRadius: 0 }}
        />
      </div>
    </div>
  );
}

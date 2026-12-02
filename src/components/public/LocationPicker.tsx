"use client";

import { useEffect, useRef, useState } from "react";
import {
  searchKupangPlaces,
  type PlaceSuggestion,
} from "@/actions/location.actions";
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

const NEARBY_DEBOUNCE_MS = 350;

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

function parseGoogleMapsCoords(input: string): { lat: number; lng: number } | null {
  const trimmed = input.trim();
  const atMatch = trimmed.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
  if (atMatch) {
    return { lat: parseFloat(atMatch[1]), lng: parseFloat(atMatch[2]) };
  }
  const qMatch = trimmed.match(/[?&](?:q|query)=(-?\d+\.\d+),(-?\d+\.\d+)/);
  if (qMatch) {
    return { lat: parseFloat(qMatch[1]), lng: parseFloat(qMatch[2]) };
  }
  const rawMatch = trimmed.match(/^(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)$/);
  if (rawMatch) {
    return { lat: parseFloat(rawMatch[1]), lng: parseFloat(rawMatch[2]) };
  }
  return null;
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

  const [placeQuery, setPlaceQuery] = useState("");
  const [searchingPlaces, setSearchingPlaces] = useState(false);
  const [placeResults, setPlaceResults] = useState<PlaceSuggestion[]>([]);
  const [placeSearchError, setPlaceSearchError] = useState<string | null>(null);
  const [focusSeq, setFocusSeq] = useState(0);

  const hasCheckedPermissionRef = useRef(false);
  const latestValueRef = useRef(value);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchSeqRef = useRef(0);

  useEffect(() => {
    latestValueRef.current = value;
  }, [value]);

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    };
  }, []);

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
          ? "Your browser does not support automatic GPS detection. Use the nearby place search or paste a Google Maps link below."
          : "Browser tidak mendukung deteksi GPS otomatis. Gunakan kolom cari lokasi atau tempel link Google Maps di bawah."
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
              ? "Location access is blocked in your browser settings. Enable it via the lock/tune icon next to the URL bar, or search a place / paste a Google Maps link below."
              : "Akses lokasi diblokir oleh browser Anda. Aktifkan lewat ikon gembok/pengaturan di sebelah URL browser, atau ketik lokasi / tempel link Google Maps di bawah."
          );
        } else {
          setGeoError(
            isEn
              ? "Could not detect GPS coordinates automatically. Try again or search a place / paste a Google Maps link below."
              : "Titik GPS belum terdeteksi otomatis. Coba lagi atau ketik lokasi / tempel link Google Maps di bawah."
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
                ? "Location access is currently blocked in your browser. Enable it via the address bar settings, or search a place / paste a Google Maps link below."
                : "Akses lokasi saat ini diblokir di pengaturan browser Anda. Aktifkan lewat ikon pengaturan di sebelah URL, atau ketik lokasi / tempel link Google Maps di bawah."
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

  const executeNearbySearch = async (rawQuery: string) => {
    const trimmed = rawQuery.trim();
    if (trimmed.length < 2) {
      setPlaceResults([]);
      setPlaceSearchError(null);
      return;
    }

    // Cek jika user menempelkan link Google Maps atau koordinat mentah
    const pastedCoords = parseGoogleMapsCoords(trimmed);
    if (
      pastedCoords &&
      pastedCoords.lat >= -90 &&
      pastedCoords.lat <= 90 &&
      pastedCoords.lng >= -180 &&
      pastedCoords.lng <= 180
    ) {
      const lat = Number(pastedCoords.lat.toFixed(6));
      const lng = Number(pastedCoords.lng.toFixed(6));
      setPlaceResults([]);
      setPlaceSearchError(null);
      setGeoError(null);
      onChange({ ...latestValueRef.current, latitude: lat, longitude: lng });
      setFocusSeq((n) => n + 1);
      setSearchingPlaces(true);
      await reverseGeocodeCoords(lat, lng);
      setSearchingPlaces(false);
      return;
    }

    const reqSeq = ++searchSeqRef.current;
    setSearchingPlaces(true);
    setPlaceSearchError(null);
    try {
      const res = await searchKupangPlaces({ query: trimmed, lang });
      if (reqSeq !== searchSeqRef.current) return;

      if (!res.success) {
        setPlaceResults([]);
        setPlaceSearchError(res.error ?? null);
        return;
      }

      setPlaceResults(res.results);
      if (res.results.length === 0) {
        setPlaceSearchError(
          isEn
            ? "No matching place found in Kupang. Try another street name, or paste a Google Maps link / coordinates directly."
            : "Tempat belum terindeks di peta publik. Coba ketik nama jalan terdekat, atau langsung salin-tempel link titik dari Google Maps ke kolom ini."
        );
      }
    } catch {
      if (reqSeq !== searchSeqRef.current) return;
      setPlaceSearchError(
        isEn
          ? "Failed to search nearby places. Try again or paste a Google Maps link."
          : "Gagal mencari lokasi. Coba lagi atau tempel link Google Maps."
      );
    } finally {
      if (reqSeq === searchSeqRef.current) {
        setSearchingPlaces(false);
      }
    }
  };

  const handlePlaceInputChange = (nextVal: string) => {
    setPlaceQuery(nextVal);
    setPlaceSearchError(null);
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }

    const cleaned = nextVal.trim();
    if (cleaned.length < 2) {
      searchSeqRef.current++;
      setPlaceResults([]);
      setSearchingPlaces(false);
      return;
    }

    debounceTimerRef.current = setTimeout(() => {
      void executeNearbySearch(cleaned);
    }, NEARBY_DEBOUNCE_MS);
  };

  const handleSelectPlace = (place: PlaceSuggestion) => {
    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    searchSeqRef.current++;
    setGeoError(null);
    setPlaceSearchError(null);
    setPlaceResults([]);
    setPlaceQuery(place.title);

    onChange({
      ...latestValueRef.current,
      latitude: place.latitude,
      longitude: place.longitude,
    });
    setFocusSeq((n) => n + 1);
    onAutoAddressResolved?.({
      address: place.fullAddress,
      city: place.city,
      province: place.province,
      postalCode: place.postalCode,
    });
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
              ? "Allow browser GPS, type any place/street, or paste a Google Maps share link."
              : "Izinkan GPS browser, ketik nama tempat/jalan, atau salin-tempel link Google Maps."}
          </p>
        </div>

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

      {/* Grab/Gojek-Style Live Nearby Search + Google Maps Link Paste */}
      <div className="space-y-2 relative">
        <label className="block text-[11px] uppercase tracking-[0.12em] text-stone-600 font-normal">
          {isEn
            ? "Search Place / Street or Paste Google Maps Link (Kupang)"
            : "Cari Tempat / Jalan atau Tempel Link Google Maps (Kupang)"}
        </label>
        <div className="flex items-stretch border border-stone-300 focus-within:border-stone-900 bg-white transition-colors">
          <div className="flex items-center pl-3 text-stone-400">
            <svg
              className="w-3.5 h-3.5"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.5}
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z"
              />
            </svg>
          </div>
          <input
            type="text"
            value={placeQuery}
            onChange={(e) => handlePlaceInputChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
                void executeNearbySearch(placeQuery);
              }
            }}
            placeholder={
              isEn
                ? "Type e.g. Hotel, Jl. El Tari, or paste https://maps.google.com/..."
                : "Ketik mis. Hotel, Jl. El Tari, atau tempel link Google Maps..."
            }
            className="flex-1 px-3 py-2.5 bg-white text-xs text-stone-900 placeholder:text-stone-400 focus:outline-none rounded-none"
          />
          {placeQuery && (
            <button
              type="button"
              onClick={() => {
                searchSeqRef.current++;
                setPlaceQuery("");
                setPlaceResults([]);
                setPlaceSearchError(null);
              }}
              aria-label="Clear location search"
              className="px-2.5 text-stone-400 hover:text-stone-900 transition-colors cursor-pointer"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
          <button
            type="button"
            disabled={searchingPlaces}
            onClick={() => {
              if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
              void executeNearbySearch(placeQuery);
            }}
            className="px-4 bg-stone-900 text-white text-[10px] uppercase tracking-[0.14em] hover:bg-stone-800 transition-colors disabled:opacity-50 cursor-pointer"
          >
            {searchingPlaces ? "..." : isEn ? "Find" : "Cari"}
          </button>
        </div>

        {placeSearchError && (
          <p className="text-[11px] text-red-700 bg-red-50 border border-red-200 px-3 py-2 font-light">
            {placeSearchError}
          </p>
        )}

        {placeResults.length > 0 && (
          <div className="border border-stone-200 bg-white divide-y divide-stone-100 max-h-56 overflow-y-auto">
            {placeResults.map((place) => (
              <button
                key={place.id}
                type="button"
                onClick={() => handleSelectPlace(place)}
                className="w-full text-left px-3 py-2.5 hover:bg-stone-50 transition-colors flex items-start gap-2.5 cursor-pointer"
              >
                <svg
                  className="w-3.5 h-3.5 text-stone-500 mt-0.5 shrink-0"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.5}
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
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-stone-900 truncate">
                    {place.title}
                  </p>
                  {place.subtitle && (
                    <p className="text-[11px] text-stone-500 font-light line-clamp-1">
                      {place.subtitle}
                    </p>
                  )}
                </div>
              </button>
            ))}
          </div>
        )}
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

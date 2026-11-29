"use server";

import { z } from "zod";

const SearchKupangSchema = z.object({
  query: z.string().trim().min(2).max(200),
  lang: z.enum(["id", "en"]).optional().default("id"),
});

export interface PlaceSuggestion {
  id: string;
  title: string;
  subtitle: string;
  fullAddress: string;
  latitude: number;
  longitude: number;
  city: string;
  province: string;
  postalCode: string;
  source: "google" | "photon" | "osm";
}

interface GooglePlaceAddressComponent {
  longText?: string;
  types?: string[];
}

interface GooglePlaceItem {
  id?: string;
  displayName?: { text?: string };
  formattedAddress?: string;
  location?: { latitude?: number; longitude?: number };
  addressComponents?: GooglePlaceAddressComponent[];
}

interface PhotonFeature {
  geometry?: { coordinates?: [number, number] };
  properties?: {
    osm_id?: number;
    name?: string;
    street?: string;
    housenumber?: string;
    district?: string;
    city?: string;
    county?: string;
    state?: string;
    postcode?: string;
    country?: string;
  };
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

interface NominatimItem {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
  address?: NominatimAddress;
}

function extractPostal(raw?: string): string {
  const digits = raw?.replace(/\D/g, "") ?? "";
  return digits.length >= 5 && digits.length <= 10 ? digits : "85228";
}

async function queryGooglePlaces(
  query: string,
  lang: "id" | "en",
  apiKey: string
): Promise<PlaceSuggestion[] | null> {
  try {
    const res = await fetch(
      "https://places.googleapis.com/v1/places:searchText",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Goog-Api-Key": apiKey,
          "X-Goog-FieldMask":
            "places.id,places.displayName,places.formattedAddress,places.location,places.addressComponents",
        },
        body: JSON.stringify({
          textQuery: query,
          languageCode: lang,
          regionCode: "ID",
          maxResultCount: 6,
          locationBias: {
            circle: {
              center: { latitude: -10.1772, longitude: 123.607 },
              radius: 25000.0,
            },
          },
        }),
        cache: "no-store",
      }
    );

    if (!res.ok) return null;
    const data = (await res.json()) as { places?: GooglePlaceItem[] };
    const places = data.places ?? [];

    const mapped: PlaceSuggestion[] = [];
    for (const p of places) {
      const lat = p.location?.latitude;
      const lng = p.location?.longitude;
      if (typeof lat !== "number" || typeof lng !== "number") continue;

      const comps = p.addressComponents ?? [];
      const findComp = (typeName: string) =>
        comps.find((c) => c.types?.includes(typeName))?.longText;

      const city =
        findComp("administrative_area_level_2") ||
        findComp("locality") ||
        "Kota Kupang";
      const province =
        findComp("administrative_area_level_1") || "Nusa Tenggara Timur";
      const postalCode = extractPostal(findComp("postal_code"));

      const title = p.displayName?.text?.trim() || "Lokasi";
      const formatted = p.formattedAddress?.trim() || title;

      mapped.push({
        id: `g-${p.id ?? `${lat}-${lng}`}`,
        title,
        subtitle: formatted,
        fullAddress: formatted,
        latitude: Number(lat.toFixed(6)),
        longitude: Number(lng.toFixed(6)),
        city,
        province,
        postalCode,
        source: "google",
      });
    }
    return mapped;
  } catch {
    return null;
  }
}

async function queryPhotonPlaces(query: string): Promise<PlaceSuggestion[]> {
  try {
    const searchQ = query.toLowerCase().includes("kupang")
      ? query
      : `${query} Kupang`;
    const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(
      searchQ
    )}&lat=-10.1772&lon=123.607&limit=6&bbox=123.45,-10.30,123.80,-10.00`;
    const res = await fetch(url, {
      headers: { "User-Agent": "PASzar-Kupang/1.0" },
      cache: "no-store",
    });
    if (!res.ok) return [];
    const data = (await res.json()) as { features?: PhotonFeature[] };
    const features = data.features ?? [];

    const mapped: PlaceSuggestion[] = [];
    for (let idx = 0; idx < features.length; idx++) {
      const feat = features[idx];
      const coords = feat.geometry?.coordinates;
      if (!coords || coords.length < 2) continue;
      const lng = Number(coords[0].toFixed(6));
      const lat = Number(coords[1].toFixed(6));
      const props = feat.properties ?? {};

      const title =
        props.name ||
        [props.street, props.housenumber].filter(Boolean).join(" ") ||
        `Titik (${lat}, ${lng})`;
      const subtitleParts = [
        props.street,
        props.district,
        props.city || props.county || "Kota Kupang",
        props.state || "Nusa Tenggara Timur",
      ].filter((part): part is string => Boolean(part && part.trim()));
      const subtitle = subtitleParts.join(", ") || "Kota Kupang, NTT";

      mapped.push({
        id: `p-${props.osm_id ?? idx}-${lat}`,
        title,
        subtitle,
        fullAddress:
          title === subtitle ? subtitle : `${title}, ${subtitle}`,
        latitude: lat,
        longitude: lng,
        city: props.city || props.county || "Kota Kupang",
        province: props.state || "Nusa Tenggara Timur",
        postalCode: extractPostal(props.postcode),
        source: "photon",
      });
    }
    return mapped;
  } catch {
    return [];
  }
}

async function queryNominatimPlaces(
  query: string,
  lang: "id" | "en"
): Promise<PlaceSuggestion[]> {
  try {
    const q = query.toLowerCase().includes("kupang")
      ? query
      : `${query}, Kupang`;
    const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(
      q
    )}&countrycodes=id&viewbox=123.50,-10.05,123.75,-10.28&limit=6&addressdetails=1&accept-language=${lang}`;
    const res = await fetch(url, {
      headers: { "User-Agent": "PASzar-Kupang/1.0" },
      cache: "no-store",
    });
    if (!res.ok) return [];
    const items = (await res.json()) as NominatimItem[];

    return items.map((item) => {
      const lat = Number(parseFloat(item.lat).toFixed(6));
      const lng = Number(parseFloat(item.lon).toFixed(6));
      const parts = item.display_name.split(",").map((s) => s.trim());
      const title = parts[0] || item.display_name;
      const subtitle = parts.slice(1).join(", ");
      const addr = item.address;

      return {
        id: `o-${item.place_id}`,
        title,
        subtitle: subtitle || item.display_name,
        fullAddress: item.display_name,
        latitude: lat,
        longitude: lng,
        city:
          addr?.city ||
          addr?.town ||
          addr?.county ||
          addr?.municipality ||
          "Kota Kupang",
        province: addr?.state || "Nusa Tenggara Timur",
        postalCode: extractPostal(addr?.postcode),
        source: "osm",
      };
    });
  } catch {
    return [];
  }
}

/**
 * Mencari lokasi & POI di area Kupang menggunakan Google Places API (jika tersedia),
 * atau fallback paralel ke Photon (Komoot) + OpenStreetMap Nominatim.
 */
export async function searchKupangPlaces(rawInput: {
  query: string;
  lang?: "id" | "en";
}): Promise<{
  success: boolean;
  results: PlaceSuggestion[];
  provider: "google" | "osm";
  error?: string;
}> {
  const parsed = SearchKupangSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      success: false,
      results: [],
      provider: "osm",
      error: "Minimal 2 karakter untuk mencari lokasi.",
    };
  }

  const { query, lang } = parsed.data;
  const googleApiKey = process.env.GOOGLE_MAPS_API_KEY?.trim();

  if (googleApiKey) {
    const googleResults = await queryGooglePlaces(query, lang, googleApiKey);
    if (googleResults && googleResults.length > 0) {
      return { success: true, results: googleResults, provider: "google" };
    }
  }

  const [photonSettled, osmSettled] = await Promise.allSettled([
    queryPhotonPlaces(query),
    queryNominatimPlaces(query, lang),
  ]);

  const combined: PlaceSuggestion[] = [
    ...(photonSettled.status === "fulfilled" ? photonSettled.value : []),
    ...(osmSettled.status === "fulfilled" ? osmSettled.value : []),
  ];

  const seenCoords = new Set<string>();
  const deduped: PlaceSuggestion[] = [];
  for (const item of combined) {
    if (Number.isNaN(item.latitude) || Number.isNaN(item.longitude)) continue;
    const coordKey = `${item.latitude.toFixed(4)},${item.longitude.toFixed(4)}`;
    if (seenCoords.has(coordKey)) continue;
    seenCoords.add(coordKey);
    deduped.push(item);
    if (deduped.length >= 6) break;
  }

  return { success: true, results: deduped, provider: "osm" };
}

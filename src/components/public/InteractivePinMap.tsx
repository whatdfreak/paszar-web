"use client";

import { useEffect, useRef } from "react";
import type LType from "leaflet";
import "leaflet/dist/leaflet.css";

interface InteractivePinMapProps {
  latitude: number;
  longitude: number;
  onPinMove: (lat: number, lng: number) => void;
  focusSeq?: number;
  lang?: "id" | "en";
}

const DEFAULT_FOCUS_ZOOM = 18;

export default function InteractivePinMap({
  latitude,
  longitude,
  onPinMove,
  focusSeq = 0,
  lang = "id",
}: InteractivePinMapProps) {
  const isEn = lang === "en";
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LType.Map | null>(null);
  const onPinMoveRef = useRef(onPinMove);
  const isProgrammaticMoveRef = useRef(false);
  const lastFocusSeqRef = useRef(focusSeq);
  const lastCoordsRef = useRef<{ lat: number; lng: number }>({
    lat: latitude,
    lng: longitude,
  });

  useEffect(() => {
    onPinMoveRef.current = onPinMove;
  }, [onPinMove]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    let disposed = false;

    const initMap = async () => {
      const L = await import("leaflet");
      if (disposed || !containerRef.current) return;

      const map = L.map(containerRef.current, {
        center: [latitude, longitude],
        zoom: DEFAULT_FOCUS_ZOOM,
        maxZoom: 20,
        zoomControl: false,
        attributionControl: false,
      });

      const cartoKey = process.env.NEXT_PUBLIC_CARTO_API_KEY?.trim();
      const osmUrl = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
      const tileUrl = cartoKey
        ? `https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png?key=${encodeURIComponent(cartoKey)}`
        : osmUrl;

      const activeLayer = L.tileLayer(tileUrl, {
        maxZoom: 20,
        maxNativeZoom: cartoKey ? 18 : 19,
        ...(cartoKey ? { subdomains: "abcd" } : {}),
      }).addTo(map);

      if (cartoKey) {
        let hasLoadedCartoTile = false;
        let switchedToFallback = false;
        activeLayer.on("tileload", () => {
          hasLoadedCartoTile = true;
        });
        activeLayer.on("tileerror", () => {
          if (hasLoadedCartoTile || switchedToFallback) return;
          switchedToFallback = true;
          map.removeLayer(activeLayer);
          L.tileLayer(osmUrl, { maxZoom: 20, maxNativeZoom: 19 }).addTo(map);
        });
      }

      map.on("click", (e: LType.LeafletMouseEvent) => {
        map.panTo(e.latlng, { animate: true });
      });

      map.on("moveend", () => {
        if (isProgrammaticMoveRef.current) {
          isProgrammaticMoveRef.current = false;
          return;
        }
        const center = map.getCenter();
        const nextLat = Number(center.lat.toFixed(6));
        const nextLng = Number(center.lng.toFixed(6));
        const prev = lastCoordsRef.current;
        if (
          Math.abs(nextLat - prev.lat) < 0.00001 &&
          Math.abs(nextLng - prev.lng) < 0.00001
        ) {
          return;
        }
        lastCoordsRef.current = { lat: nextLat, lng: nextLng };
        onPinMoveRef.current(nextLat, nextLng);
      });

      mapRef.current = map;
    };

    void initMap();

    return () => {
      disposed = true;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const prev = lastCoordsRef.current;
    const coordsChanged =
      Math.abs(latitude - prev.lat) >= 0.00001 ||
      Math.abs(longitude - prev.lng) >= 0.00001;
    const focusTriggered = focusSeq !== lastFocusSeqRef.current;

    if (!coordsChanged && !focusTriggered) {
      return;
    }

    lastCoordsRef.current = { lat: latitude, lng: longitude };
    lastFocusSeqRef.current = focusSeq;
    isProgrammaticMoveRef.current = true;
    const nextZoom = focusTriggered
      ? DEFAULT_FOCUS_ZOOM
      : Math.max(map.getZoom(), DEFAULT_FOCUS_ZOOM);
    map.setView([latitude, longitude], nextZoom, {
      animate: true,
    });
  }, [latitude, longitude, focusSeq]);

  const handleZoom = (delta: number) => {
    const map = mapRef.current;
    if (!map) return;
    if (delta > 0) {
      map.zoomIn();
    } else {
      map.zoomOut();
    }
  };

  return (
    <div className="relative isolate z-0 w-full h-56 sm:h-64 border border-stone-200 bg-stone-100 overflow-hidden select-none">
      <div ref={containerRef} className="w-full h-full z-0" />

      {/* Fixed Grab/Gojek-Style Monochrome Center Pin Overlay */}
      <div
        className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-full z-[400] flex flex-col items-center"
        aria-hidden="true"
      >
        <div className="w-7 h-7 bg-stone-900 text-white border border-white flex items-center justify-center">
          <div className="w-2 h-2 bg-white" />
        </div>
        <div className="w-0.5 h-3 bg-stone-900" />
        <div className="w-2 h-0.5 bg-stone-900/40" />
      </div>

      {/* Subtle Top-Left Drag Hint */}
      <div className="pointer-events-none absolute top-2.5 left-2.5 z-[400] bg-white/95 border border-stone-200 px-2.5 py-1 text-[10px] uppercase tracking-[0.12em] text-stone-700">
        {isEn
          ? "Drag map or click to adjust pin"
          : "Geser peta atau klik untuk geser titik"}
      </div>

      {/* Legal CARTO + OpenStreetMap Attribution */}
      <div className="absolute bottom-2 left-2.5 z-[400] bg-white/90 border border-stone-200 px-2 py-0.5 text-[9px] text-stone-500 leading-tight">
        &copy;{" "}
        <a
          href="https://www.openstreetmap.org/copyright"
          target="_blank"
          rel="noopener noreferrer"
          className="hover:text-stone-900 underline underline-offset-2"
        >
          OpenStreetMap
        </a>{" "}
        contributors &middot; &copy;{" "}
        <a
          href="https://carto.com/attributions"
          target="_blank"
          rel="noopener noreferrer"
          className="hover:text-stone-900 underline underline-offset-2"
        >
          CARTO
        </a>
      </div>

      {/* Clean Monochrome Zoom Controls */}
      <div className="absolute bottom-2.5 right-2.5 z-[400] flex flex-col border border-stone-200 bg-white divide-y divide-stone-200">
        <button
          type="button"
          onClick={() => handleZoom(1)}
          aria-label={isEn ? "Zoom in" : "Perbesar peta"}
          className="w-7 h-7 flex items-center justify-center text-sm text-stone-900 hover:bg-stone-900 hover:text-white transition-colors cursor-pointer"
        >
          +
        </button>
        <button
          type="button"
          onClick={() => handleZoom(-1)}
          aria-label={isEn ? "Zoom out" : "Perkecil peta"}
          className="w-7 h-7 flex items-center justify-center text-sm text-stone-900 hover:bg-stone-900 hover:text-white transition-colors cursor-pointer"
        >
          −
        </button>
      </div>
    </div>
  );
}

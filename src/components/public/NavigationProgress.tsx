"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { EmblemSpinnerOverlay } from "@/components/ui/EmblemSpinner";
import { useLangStore } from "@/stores/langStore";

function NavigationProgressInner() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const routeKey = `${pathname}?${searchParams?.toString() ?? ""}`;
  const lang = useLangStore((s) => s.lang);

  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(0);

  const isActiveRef = useRef(false);
  const trickleTimerRef = useRef<number | null>(null);
  const hideTimerRef = useRef<number | null>(null);
  const safetyTimerRef = useRef<number | null>(null);

  const clearAllTimers = () => {
    if (trickleTimerRef.current !== null) {
      window.clearInterval(trickleTimerRef.current);
      trickleTimerRef.current = null;
    }
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
    if (safetyTimerRef.current !== null) {
      window.clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }
  };

  useEffect(() => {
    const startNavigation = () => {
      clearAllTimers();
      isActiveRef.current = true;
      setVisible(true);
      setProgress(22);

      trickleTimerRef.current = window.setInterval(() => {
        setProgress((prev) => {
          if (prev >= 88) return prev;
          const step = prev < 50 ? 10 : prev < 75 ? 4 : 1.5;
          return Math.min(88, Number((prev + step).toFixed(1)));
        });
      }, 180);

      safetyTimerRef.current = window.setTimeout(() => {
        isActiveRef.current = false;
        clearAllTimers();
        setVisible(false);
        setProgress(0);
      }, 8000);
    };

    const handleClick = (e: MouseEvent) => {
      if (e.defaultPrevented) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
        return;
      }

      const target = e.target as Element | null;
      const anchor = target?.closest("a[href]") as HTMLAnchorElement | null;
      if (!anchor) return;
      if (anchor.target && anchor.target !== "_self") return;
      if (anchor.hasAttribute("download")) return;

      let targetUrl: URL;
      try {
        targetUrl = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }

      if (targetUrl.origin !== window.location.origin) return;
      if (targetUrl.pathname.startsWith("/api/")) return;

      const currentUrl = window.location.pathname + window.location.search;
      const nextUrl = targetUrl.pathname + targetUrl.search;
      if (currentUrl === nextUrl) return;

      startNavigation();
    };

    const handlePopState = () => {
      startNavigation();
    };

    const handleCustomNavStart = () => {
      startNavigation();
    };

    document.addEventListener("click", handleClick);
    window.addEventListener("popstate", handlePopState);
    window.addEventListener("paszar:nav-start", handleCustomNavStart);

    return () => {
      document.removeEventListener("click", handleClick);
      window.removeEventListener("popstate", handlePopState);
      window.removeEventListener("paszar:nav-start", handleCustomNavStart);
      clearAllTimers();
    };
  }, []);

  useEffect(() => {
    const completeTimer = window.setTimeout(() => {
      if (!isActiveRef.current) return;
      isActiveRef.current = false;
      clearAllTimers();
      setProgress(100);
      hideTimerRef.current = window.setTimeout(() => {
        setVisible(false);
        setProgress(0);
      }, 180);
    }, 0);

    return () => window.clearTimeout(completeTimer);
  }, [routeKey]);

  if (!visible) return null;

  return (
    <>
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progress)}
        className="fixed top-0 left-0 right-0 z-[9999] h-[2px] bg-stone-200/60 pointer-events-none"
      >
        <div
          className="h-full bg-stone-900 transition-[width] duration-200 ease-out"
          style={{ width: `${progress}%` }}
        />
      </div>

      <EmblemSpinnerOverlay
        ariaLabel={lang === "en" ? "Loading page" : "Memuat halaman"}
        zIndexClass="z-[190]"
      />
    </>
  );
}

export default function NavigationProgress() {
  return (
    <Suspense fallback={null}>
      <NavigationProgressInner />
    </Suspense>
  );
}

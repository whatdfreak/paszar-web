// ============================================================
// PASzar — SSR Language Hydrator, Scroll Restorer & Emblem Loader
// ============================================================

"use client";

import {
  createContext,
  useContext,
  useEffect,
  useSyncExternalStore,
} from "react";
import { EmblemSpinnerOverlay } from "@/components/ui/EmblemSpinner";
import {
  SCROLL_PATH_KEY,
  SCROLL_Y_KEY,
  useLangStore,
  type Lang,
} from "@/stores/langStore";

const InitialLangContext = createContext<Lang>("id");
const emptySubscribe = () => () => {};

export function useEffectiveLang(): Lang {
  const initialLang = useContext(InitialLangContext);
  const storeLang = useLangStore((s) => s.lang);
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  return isClient ? storeLang : initialLang;
}

export default function LangHydrator({
  initialLang,
  children,
}: {
  initialLang: Lang;
  children: React.ReactNode;
}) {
  const isTextMorphing = useLangStore((s) => s.isTextMorphing);
  const targetLang = useLangStore((s) => s.targetLang);

  useEffect(() => {
    const current = useLangStore.getState().lang;
    const resolved: Lang =
      current === "en" || current === "id" ? current : initialLang;

    document.cookie = `paszar_lang=${resolved}; path=/; max-age=31536000; SameSite=Lax`;
    document.documentElement.lang = resolved;

    try {
      const savedPath = window.sessionStorage.getItem(SCROLL_PATH_KEY);
      const savedY = window.sessionStorage.getItem(SCROLL_Y_KEY);
      if (savedPath === window.location.pathname && savedY !== null) {
        const y = Number(savedY);
        window.sessionStorage.removeItem(SCROLL_PATH_KEY);
        window.sessionStorage.removeItem(SCROLL_Y_KEY);
        if (!Number.isNaN(y) && y > 0) {
          window.requestAnimationFrame(() => {
            window.scrollTo(0, y);
          });
        }
      }
    } catch {
      // Ignore storage access errors
    }
  }, [initialLang]);

  return (
    <InitialLangContext.Provider value={initialLang}>
      {children}

      {isTextMorphing && (
        <EmblemSpinnerOverlay
          ariaLabel={
            targetLang === "en"
              ? "Switching to English"
              : "Memuat Bahasa Indonesia"
          }
          zIndexClass="z-[200]"
        />
      )}
    </InitialLangContext.Provider>
  );
}

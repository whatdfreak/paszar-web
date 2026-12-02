"use client";

import Image from "next/image";
import { useEffectiveLang } from "@/components/public/LangHydrator";

interface DolaKolaBadgeProps {
  variant?: "dark" | "light";
  compact?: boolean;
}

export default function DolaKolaBadge({
  variant = "light",
  compact = false,
}: DolaKolaBadgeProps) {
  const lang = useEffectiveLang();
  const isEn = lang === "en";
  const isDark = variant === "dark";

  return (
    <div
      className={`flex flex-col sm:flex-row items-center gap-4 sm:gap-5 border p-5 text-center sm:text-left ${
        isDark
          ? "bg-[#0B2542]/75 border-[#C89B3C]/45 text-white"
          : "bg-white border-stone-200 text-stone-900"
      }`}
    >
      <div className="flex items-end justify-center gap-2 shrink-0">
        <Image
          src="/images/mascots/dola.webp"
          alt="Maskot Dola Kemenimipas NTT"
          width={140}
          height={196}
          className={
            compact
              ? "w-14 h-20 object-contain"
              : "w-16 h-24 sm:w-[74px] sm:h-[104px] object-contain"
          }
          sizes="80px"
        />
        <Image
          src="/images/mascots/kola.webp"
          alt="Maskot Kola Kemenimipas NTT"
          width={140}
          height={196}
          className={
            compact
              ? "w-14 h-20 object-contain"
              : "w-16 h-24 sm:w-[74px] sm:h-[104px] object-contain"
          }
          sizes="80px"
        />
      </div>

      <div className="min-w-0 space-y-1.5">
        <p
          className={`text-[10px] uppercase tracking-[0.22em] font-medium ${
            isDark ? "text-[#EEBF63]" : "text-[#C89B3C]"
          }`}
        >
          {isEn ? "Official NTT Ambassadors" : "Ikon Kemenimipas NTT"}
        </p>
        <p
          className={`text-base font-normal leading-snug ${
            isDark ? "text-white" : "text-[#07213D]"
          }`}
          style={{ fontFamily: "var(--font-display)" }}
        >
          Dola &amp; Kola
        </p>
        <p
          className={`text-xs font-light leading-relaxed ${
            isDark ? "text-slate-200" : "text-stone-500"
          }`}
        >
          {isEn
            ? "Official public service & artisan empowerment ambassadors of East Nusa Tenggara."
            : "Sahabat pelayanan & pembinaan karya warga binaan Nusa Tenggara Timur."}
        </p>
      </div>
    </div>
  );
}

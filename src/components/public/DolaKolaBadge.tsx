import Image from "next/image";

interface DolaKolaBadgeProps {
  variant?: "dark" | "light";
  compact?: boolean;
}

export default function DolaKolaBadge({
  variant = "light",
  compact = false,
}: DolaKolaBadgeProps) {
  const isDark = variant === "dark";

  return (
    <div
      className={`flex items-center gap-4 border p-3.5 ${
        isDark
          ? "bg-[#1B4965]/40 border-[#C89B3C]/50 text-white"
          : "bg-white border-stone-200 text-[#07213D]"
      }`}
    >
      <div
        className={`relative shrink-0 overflow-hidden border ${
          compact ? "w-24 h-16" : "w-28 h-20"
        } ${
          isDark
            ? "bg-white/95 border-[#C89B3C]/60"
            : "bg-stone-50 border-stone-200"
        }`}
      >
        <Image
          src="/images/mascots/dola-kola.svg"
          alt="Maskot Dola & Kola Kemenimipas Kupang"
          fill
          className="object-contain p-1"
          sizes="120px"
        />
      </div>

      <div className="min-w-0 space-y-1">
        <p
          className={`text-[10px] uppercase tracking-[0.2em] font-medium ${
            isDark ? "text-[#EEBF63]" : "text-[#C89B3C]"
          }`}
        >
          Ikon Kemenimipas Kupang
        </p>
        <p
          className={`text-sm font-normal leading-snug ${
            isDark ? "text-white" : "text-[#07213D]"
          }`}
        >
          Dola &amp; Kola
        </p>
        <p
          className={`text-[11px] font-light leading-snug ${
            isDark ? "text-slate-200" : "text-stone-500"
          }`}
        >
          Sahabat pelayanan &amp; pembinaan karya warga binaan NTT.
        </p>
      </div>
    </div>
  );
}

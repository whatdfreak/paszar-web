// ============================================================
// PASzar — Geometric Motif Tenun Sumba (Kaliuda & Mamuli Weave)
// ============================================================
// Digunakan khusus sebagai pola latar belakang halaman/section
// katalog dan showcase produk (bukan menutupi foto produk).
// ============================================================

export const TENUN_SUMBA_DARK_BG = `url("data:image/svg+xml,%3Csvg width='72' height='72' viewBox='0 0 72 72' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' stroke='%23EEBF63' stroke-width='1'%3E%3Cpath d='M36 4L68 36L36 68L4 36Z'/%3E%3Cpath d='M36 14L58 36L36 58L14 36Z'/%3E%3Cpath d='M36 24L48 36L36 48L24 36Z'/%3E%3Cpath d='M0 0L14 14M72 0L58 14M0 72L14 58M72 72L58 58'/%3E%3Cpath d='M36 0V8M36 64V72M0 36H8M64 36H72'/%3E%3C/g%3E%3Crect x='33.5' y='33.5' width='5' height='5' transform='rotate(45 36 36)' fill='%23C89B3C'/%3E%3Crect x='3.5' y='3.5' width='3' height='3' transform='rotate(45 5 5)' fill='%23EEBF63' opacity='0.75'/%3E%3Crect x='65.5' y='3.5' width='3' height='3' transform='rotate(45 67 5)' fill='%23EEBF63' opacity='0.75'/%3E%3C/svg%3E")`;

export const TENUN_SUMBA_LIGHT_BG = `url("data:image/svg+xml,%3Csvg width='72' height='72' viewBox='0 0 72 72' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' stroke='%2307213D' stroke-width='1'%3E%3Cpath d='M36 4L68 36L36 68L4 36Z'/%3E%3Cpath d='M36 15L57 36L36 57L15 36Z'/%3E%3Cpath d='M0 0L14 14M72 0L58 14M0 72L14 58M72 72L58 58'/%3E%3C/g%3E%3Cpath d='M36 24L48 36L36 48L24 36Z' fill='none' stroke='%23C89B3C' stroke-width='1.1'/%3E%3Crect x='33.5' y='33.5' width='5' height='5' transform='rotate(45 36 36)' fill='%23C89B3C'/%3E%3C/svg%3E")`;

const TENUN_SUMBA_STRIP_SVG = `url("data:image/svg+xml,%3Csvg width='40' height='12' viewBox='0 0 40 12' xmlns='http://www.w3.org/2000/svg'%3E%3Crect width='40' height='12' fill='%2307213D'/%3E%3Cpath d='M0 6L10 1L20 6L10 11Z' fill='none' stroke='%23EEBF63' stroke-width='1'/%3E%3Cpath d='M20 6L30 1L40 6L30 11Z' fill='none' stroke='%23C89B3C' stroke-width='1'/%3E%3Crect x='8.5' y='4.5' width='3' height='3' transform='rotate(45 10 6)' fill='%23EEBF63'/%3E%3Crect x='28.5' y='4.5' width='3' height='3' transform='rotate(45 30 6)' fill='%231B4965' stroke='%23EEBF63' stroke-width='0.7'/%3E%3C/svg%3E")`;

export function TenunSumbaBorder({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`w-full h-3 bg-[#07213D] border-y border-[#C89B3C]/60 ${className}`}
      style={{
        backgroundImage: TENUN_SUMBA_STRIP_SVG,
        backgroundRepeat: "repeat-x",
        backgroundSize: "40px 12px",
      }}
    />
  );
}

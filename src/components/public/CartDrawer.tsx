// ============================================================
// PASzar — CartDrawer (Multi-select Delete, Clear All, Direct /checkout)
// ============================================================

"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useCartStore, cartSubtotal } from "@/stores/cartStore";
import { useEffectiveLang } from "@/components/public/LangHydrator";
import { translateCategoryName } from "@/lib/category-i18n";

function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(amount);
}

export default function CartDrawer() {
  const router = useRouter();
  const lang = useEffectiveLang();
  const isEn = lang === "en";

  const items = useCartStore((s) => s.items);
  const isOpen = useCartStore((s) => s.isOpen);
  const closeCart = useCartStore((s) => s.closeCart);
  const removeItem = useCartStore((s) => s.removeItem);
  const removeItems = useCartStore((s) => s.removeItems);
  const updateQty = useCartStore((s) => s.updateQty);
  const clearCart = useCartStore((s) => s.clearCart);
  const subtotal = useCartStore(cartSubtotal);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const validSelectedIds = selectedIds.filter((id) =>
    items.some((i) => i.id === id)
  );
  const allSelected =
    items.length > 0 && validSelectedIds.length === items.length;

  const toggleSelectItem = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(items.map((i) => i.id));
    }
  };

  const handleDeleteSelected = () => {
    if (validSelectedIds.length === 0) return;
    removeItems(validSelectedIds);
    setSelectedIds([]);
  };

  const handleClearAll = () => {
    clearCart();
    setSelectedIds([]);
  };

  const handleGoToCheckout = () => {
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("paszar:nav-start"));
    }
    closeCart();
    router.push("/checkout");
  };

  return (
    <div className="fixed inset-0 z-50">
      {/* Overlay */}
      <div
        className="absolute inset-0 bg-black/40 animate-fade-in"
        onClick={closeCart}
      />

      {/* Drawer */}
      <div className="absolute inset-y-0 right-0 w-full max-w-md bg-white border-l border-stone-200 animate-slide-in-right flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-stone-200">
          <h2 className="text-[11px] uppercase tracking-[0.2em] text-stone-900 font-normal">
            {isEn ? "Cart" : "Keranjang"} ({items.length})
          </h2>
          <button
            onClick={closeCart}
            className="text-stone-400 hover:text-stone-900 transition-colors cursor-pointer"
            aria-label={isEn ? "Close cart" : "Tutup keranjang"}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Multi-Select & Clear All Toolbar */}
        {items.length > 0 && (
          <div className="px-6 py-2.5 border-b border-stone-200 bg-stone-50 flex items-center justify-between gap-3 text-[11px]">
            <label className="inline-flex items-center gap-2 cursor-pointer text-stone-600 hover:text-stone-900">
              <input
                type="checkbox"
                checked={allSelected}
                onChange={toggleSelectAll}
                className="w-4 h-4 rounded-none border-stone-300 text-stone-900 focus:ring-stone-900 focus:ring-1 cursor-pointer"
              />
              <span>{isEn ? "Select All" : "Pilih Semua"}</span>
            </label>

            <div className="flex items-center gap-3">
              {validSelectedIds.length > 0 && (
                <button
                  type="button"
                  onClick={handleDeleteSelected}
                  className="text-red-700 hover:text-red-900 underline underline-offset-2 transition-colors cursor-pointer"
                >
                  {isEn
                    ? `Delete Selected (${validSelectedIds.length})`
                    : `Hapus Terpilih (${validSelectedIds.length})`}
                </button>
              )}
              <button
                type="button"
                onClick={handleClearAll}
                className="text-stone-500 hover:text-stone-900 underline underline-offset-2 transition-colors cursor-pointer"
              >
                {isEn ? "Clear All" : "Hapus Semua"}
              </button>
            </div>
          </div>
        )}

        {/* Items */}
        <div className="flex-1 overflow-y-auto px-6 py-6">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <p className="text-sm text-stone-400 font-light mb-4">
                {isEn ? "Your cart is empty" : "Keranjang Anda kosong"}
              </p>
              <button
                onClick={closeCart}
                className="text-[11px] uppercase tracking-[0.15em] font-normal border border-stone-900 px-8 py-3 rounded-none text-stone-900 hover:bg-stone-50 transition-colors cursor-pointer"
              >
                {isEn ? "Continue Shopping" : "Lanjut Belanja"}
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {items.map((item) => {
                const isSelected = validSelectedIds.includes(item.id);
                return (
                  <div
                    key={item.id}
                    className="flex gap-3.5 pb-6 border-b border-stone-200 items-start"
                  >
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleSelectItem(item.id)}
                      aria-label={item.name}
                      className="mt-1 w-4 h-4 rounded-none border-stone-300 text-stone-900 focus:ring-stone-900 focus:ring-1 shrink-0 cursor-pointer"
                    />

                    {/* Thumbnail */}
                    <div className="relative w-20 h-24 bg-stone-100 shrink-0 overflow-hidden">
                      <Image
                        src={item.image}
                        alt={item.name}
                        fill
                        className="object-cover"
                        sizes="80px"
                      />
                    </div>

                    {/* Details */}
                    <div className="flex-1 min-w-0">
                      {item.category && (
                        <p className="text-[9px] uppercase tracking-[0.16em] text-stone-400 truncate mb-0.5">
                          {translateCategoryName(item.category, lang)}
                        </p>
                      )}
                      <p className="text-sm font-normal text-stone-900 leading-snug truncate mb-1">
                        {item.name}
                      </p>
                      <p className="text-sm font-light text-stone-600 mb-3">
                        {formatRupiah(item.price)}
                      </p>

                      {/* Qty + Remove */}
                      <div className="flex items-center justify-between">
                        <div className="inline-flex items-center border border-stone-300">
                          <button
                            onClick={() => updateQty(item.id, item.quantity - 1)}
                            className="w-8 h-8 flex items-center justify-center text-stone-500 hover:text-stone-900 text-sm font-light cursor-pointer"
                            aria-label={isEn ? "Decrease" : "Kurangi"}
                          >
                            −
                          </button>
                          <span className="w-8 h-8 flex items-center justify-center text-[12px] font-normal text-stone-900 border-x border-stone-300">
                            {item.quantity}
                          </span>
                          <button
                            onClick={() => updateQty(item.id, item.quantity + 1)}
                            className="w-8 h-8 flex items-center justify-center text-stone-500 hover:text-stone-900 text-sm font-light cursor-pointer"
                            aria-label={isEn ? "Increase" : "Tambah"}
                          >
                            +
                          </button>
                        </div>
                        <button
                          onClick={() => {
                            removeItem(item.id);
                            setSelectedIds((prev) => prev.filter((x) => x !== item.id));
                          }}
                          className="text-[11px] text-stone-400 hover:text-stone-900 font-light underline underline-offset-2 transition-colors cursor-pointer"
                        >
                          {isEn ? "Remove" : "Hapus"}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="border-t border-stone-200 px-6 py-6">
            <div className="flex items-center justify-between mb-6">
              <p className="text-[11px] uppercase tracking-[0.15em] text-stone-500 font-normal">
                Subtotal
              </p>
              <p className="text-base font-normal text-stone-900">
                {formatRupiah(subtotal)}
              </p>
            </div>
            <button
              onClick={handleGoToCheckout}
              className="w-full py-4 bg-stone-900 text-white text-[11px] uppercase tracking-[0.15em] font-normal hover:bg-stone-800 transition-colors duration-200 cursor-pointer"
            >
              {isEn ? "Proceed to Checkout" : "Lanjut ke Checkout"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

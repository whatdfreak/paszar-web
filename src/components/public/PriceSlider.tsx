"use client";

import { useState } from "react";

interface PriceSliderProps {
  minPrice: number;
  maxPrice: number;
  onCommit: (min: number, max: number) => void;
  onLiveChange?: (min: number, max: number) => void;
  formatRupiah: (amount: number) => string;
}

export default function PriceSlider({
  minPrice,
  maxPrice,
  onCommit,
  onLiveChange,
  formatRupiah,
}: PriceSliderProps) {
  const [localMin, setLocalMin] = useState(minPrice);
  const [localMax, setLocalMax] = useState(maxPrice);

  const [prevMin, setPrevMin] = useState(minPrice);
  const [prevMax, setPrevMax] = useState(maxPrice);

  // Sync local state when the filter is cleared or changed externally
  if (minPrice !== prevMin || maxPrice !== prevMax) {
    setPrevMin(minPrice);
    setPrevMax(maxPrice);
    setLocalMin(minPrice);
    setLocalMax(maxPrice);
  }

  const handleChange = (type: "min" | "max", val: number) => {
    if (type === "min") {
      const nextMin = Math.min(val, localMax - 1000);
      setLocalMin(nextMin);
      onLiveChange?.(nextMin, localMax);
    } else {
      const nextMax = Math.max(val, localMin + 1000);
      setLocalMax(nextMax);
      onLiveChange?.(localMin, nextMax);
    }
  };

  const handleRelease = () => {
    onCommit(localMin, localMax);
  };

  return (
    <>
      <div className="relative h-1 bg-stone-200 w-full mb-6 touch-none">
        <div
          className="absolute h-full bg-stone-900"
          style={{
            left: `${(localMin / 5000000) * 100}%`,
            right: `${100 - (localMax / 5000000) * 100}%`,
          }}
        ></div>
        <input
          type="range"
          min="0"
          max="5000000"
          step="1000"
          value={localMin}
          onChange={(e) => handleChange("min", Number(e.target.value))}
          onPointerUp={handleRelease}
          onTouchEnd={handleRelease}
          onKeyUp={handleRelease}
          className="absolute w-full h-1 touch-none appearance-none bg-transparent pointer-events-none [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:h-5 md:[&::-webkit-slider-thumb]:w-4 md:[&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:bg-stone-900 [&::-webkit-slider-thumb]:rounded-[4px] [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:shadow-none [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:bg-stone-900 [&::-moz-range-thumb]:rounded-[4px] [&::-moz-range-thumb]:cursor-pointer z-10"
        />
        <input
          type="range"
          min="0"
          max="5000000"
          step="1000"
          value={localMax}
          onChange={(e) => handleChange("max", Number(e.target.value))}
          onPointerUp={handleRelease}
          onTouchEnd={handleRelease}
          onKeyUp={handleRelease}
          className="absolute w-full h-1 touch-none appearance-none bg-transparent pointer-events-none [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:h-5 md:[&::-webkit-slider-thumb]:w-4 md:[&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:bg-stone-900 [&::-webkit-slider-thumb]:rounded-[4px] [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:shadow-none [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:bg-stone-900 [&::-moz-range-thumb]:rounded-[4px] [&::-moz-range-thumb]:cursor-pointer z-20"
        />
      </div>
      <div className="flex justify-between items-center text-[11px] text-stone-500 font-light">
        <span>{formatRupiah(localMin)}</span>
        <span>{formatRupiah(localMax)}</span>
      </div>
    </>
  );
}

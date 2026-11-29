import type { Lang } from "@/stores/langStore";

const CATEGORY_EN_MAP: Readonly<Record<string, string>> = {
  "kerajinan tangan": "Handicrafts",
  "dekorasi & bunga hias": "Decor & Floral Crafts",
  "tenun tradisional": "Traditional Tenun",
  "miniatur & koleksi": "Miniatures & Collectibles",
  "aksesoris & fashion": "Accessories & Fashion",
  "furnitur & peralatan": "Furniture & Homeware",
  "kuliner & hasil tani": "Culinary & Harvest",
  mebel: "Furniture",
  anyaman: "Woven Crafts",
  "kriya kayu": "Woodcraft",
};

export function translateCategoryName(name: string, lang: Lang): string {
  if (lang !== "en") return name;
  const key = name.trim().toLowerCase();
  return CATEGORY_EN_MAP[key] ?? name;
}

import HomeClient from "@/components/public/HomeClient";
import { EmblemSpinnerOverlay } from "@/components/ui/EmblemSpinner";

export default function Loading() {
  return (
    <div className="relative">
      <HomeClient products={[]} isLoadingPreview />
      <EmblemSpinnerOverlay ariaLabel="Memuat Beranda" zIndexClass="z-[180]" />
    </div>
  );
}

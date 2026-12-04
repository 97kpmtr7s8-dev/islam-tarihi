import { useEffect, useState } from "react";
import { ArrowRight, Compass, Maximize2, X } from "lucide-react";
import { ATLAS_PLATES, type AtlasPlate } from "../data/atlasPlates";
import type { ResearchLens } from "../types/research";

interface DynastyAtlasIllustrationProps {
  activePlate: AtlasPlate;
  contextLabel: string;
  onSelectPlate: (plate: AtlasPlate) => void;
  onLaunchResearch: (query: string, era?: string, lens?: ResearchLens) => void;
}

export function DynastyAtlasIllustration({
  activePlate,
  contextLabel,
  onSelectPlate,
  onLaunchResearch,
}: DynastyAtlasIllustrationProps) {
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);

  useEffect(() => {
    if (!isLightboxOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsLightboxOpen(false);
      }
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [isLightboxOpen]);

  return (
    <div className="mt-8 pt-8 border-t border-stone-200/90">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-5">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#9A6324] mb-1">
            {activePlate.plateCode} · YAPAY ZEKA TARİHÎ ATLAS İLLÜSTRASYONU
          </p>
          <h3 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1A1918]">
            {activePlate.title}
          </h3>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <span className="font-mono text-xs text-stone-500 tabular-nums">
            Aktif Görünüm: <span className="text-[#1B3B6F] font-medium">{contextLabel}</span>
          </span>
          <button
            type="button"
            onClick={() => setIsLightboxOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1A1918] bg-white border border-stone-300 hover:border-[#1B3B6F] hover:text-[#1B3B6F] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Büyüt</span>
          </button>
        </div>
      </div>

      {/* Main 12-Column Archival Plate Spread */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Framed Illuminated Cartographic Plate (Clean Artwork, No Overlays) */}
        <div className="lg:col-span-8 bg-[#EFECE3] border border-stone-300/90 p-2.5 sm:p-3.5 flex flex-col justify-between">
          <button
            type="button"
            onClick={() => setIsLightboxOpen(true)}
            aria-label={`${activePlate.title} illüstrasyonunu tam ekran büyüt`}
            className="group block w-full overflow-hidden border border-stone-300/80 bg-[#E6DFCF] aspect-[16/9] cursor-zoom-in text-left"
          >
            <img
              src={activePlate.image}
              alt={activePlate.alt}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.015]"
            />
          </button>

          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-stone-600 px-0.5">
            <span className="font-serif italic">
              <span className="not-italic font-mono text-[10.5px] text-stone-500 mr-1.5">
                {activePlate.plateCode}
              </span>
              {activePlate.geographicSpan}
            </span>
            <span className="font-mono text-[10.5px] text-stone-500 tabular-nums">
              {activePlate.eraSpan}
            </span>
          </div>
        </div>

        {/* Right: Archival Cartographic Notes */}
        <aside className="lg:col-span-4 bg-white border border-stone-200 p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-stone-500 pb-3 border-b border-stone-200/80">
              <Compass className="w-3.5 h-3.5 text-[#9A6324]" aria-hidden="true" />
              <span>Dönem Coğrafyası ve Sınırlar</span>
            </div>

            <dl className="mt-4 divide-y divide-stone-200/80 text-sm">
              <div className="pb-3.5">
                <dt className="font-mono text-[10.5px] uppercase tracking-wider text-stone-500 mb-1">
                  Sınırların Yayılımı
                </dt>
                <dd className="text-stone-700 leading-relaxed">{activePlate.borderSummary}</dd>
              </div>
              <div className="py-3.5">
                <dt className="font-mono text-[10.5px] uppercase tracking-wider text-stone-500 mb-1">
                  Coğrafi Kapsam
                </dt>
                <dd className="text-[#1A1918] font-medium leading-relaxed">
                  {activePlate.geographicSpan}
                </dd>
              </div>
              <div className="pt-3.5">
                <dt className="font-mono text-[10.5px] uppercase tracking-wider text-stone-500 mb-1">
                  Ana Yollar ve Koridorlar
                </dt>
                <dd className="text-stone-600 text-xs leading-relaxed">{activePlate.corridors}</dd>
              </div>
            </dl>
          </div>

          <button
            type="button"
            onClick={() =>
              onLaunchResearch(
                `${activePlate.title} (${activePlate.eraSpan}) dönemindeki siyasi sınırları, eyalet teşkilatını ve başlıca ticaret-ilim güzergâhlarını TDV İslâm Ansiklopedisi ışığında incele.`,
                "all",
                "general"
              )
            }
            className="mt-5 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium text-white bg-[#1B3B6F] hover:bg-[#152E58] transition-colors cursor-pointer"
          >
            <span>Dönem Coğrafyasını Araştır</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </aside>
      </div>

      {/* 6-Plate Period Gallery Strip (Syncs Both Illustration & Interactive Map) */}
      <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        {ATLAS_PLATES.map((plate) => {
          const isCurrent = plate.id === activePlate.id;
          return (
            <button
              key={plate.id}
              type="button"
              onClick={() => onSelectPlate(plate)}
              aria-pressed={isCurrent}
              className={`text-left border p-1.5 transition-colors cursor-pointer ${
                isCurrent
                  ? "bg-[#F3F5F9] border-[#1B3B6F]"
                  : "bg-white border-stone-200 hover:border-stone-400"
              }`}
            >
              <div className="aspect-[16/9] overflow-hidden bg-[#E6DFCF] border border-stone-200/80">
                <img
                  src={plate.image}
                  alt={plate.shortTitle}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <p className="mt-1.5 font-mono text-[9.5px] text-stone-500 tabular-nums">
                {plate.plateCode}
              </p>
              <p
                className={`text-[11px] font-medium truncate ${
                  isCurrent ? "text-[#1B3B6F]" : "text-[#1A1918]"
                }`}
              >
                {plate.shortTitle}
              </p>
            </button>
          );
        })}
      </div>

      {/* Fullscreen Archival Plate Lightbox */}
      {isLightboxOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activePlate.title}
          onClick={() => setIsLightboxOpen(false)}
          className="fixed inset-0 z-50 bg-stone-950/85 p-4 sm:p-8 flex items-center justify-center"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-6xl bg-[#FAF9F6] border border-stone-300 shadow-2xl p-4 sm:p-5"
          >
            <div className="flex items-start justify-between gap-4 pb-3 mb-3 border-b border-stone-200">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-wider text-[#9A6324] tabular-nums">
                  {activePlate.plateCode} · {activePlate.eraSpan}
                </p>
                <h4 className="font-serif text-xl sm:text-2xl font-semibold text-[#1A1918]">
                  {activePlate.title}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setIsLightboxOpen(false)}
                aria-label="Tam ekran görünümü kapat"
                className="p-1.5 text-stone-500 hover:text-[#1A1918] border border-stone-200 bg-white transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="aspect-[16/9] overflow-hidden border border-stone-300 bg-[#E6DFCF]">
              <img
                src={activePlate.image}
                alt={activePlate.alt}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>

            <p className="mt-3 text-xs text-stone-600 leading-relaxed">
              {activePlate.borderSummary}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

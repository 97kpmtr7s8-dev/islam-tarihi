import { useRef, useState } from "react";
import { ArrowRight, Loader2, MapPin, Scale } from "lucide-react";
import { CIVILIZATION_CENTERS, DYNASTIES } from "../data/islamicHistory";
import type { DynastyComparisonResult, ResearchLens } from "../types/research";
import { DynastyTerritoryMap } from "./DynastyTerritoryMap";

interface DynastyAtlasViewProps {
  onLaunchResearch: (query: string, era?: string, lens?: ResearchLens) => void;
}

export function DynastyAtlasView({ onLaunchResearch }: DynastyAtlasViewProps) {
  const [selectedTerritoryDynastyId, setSelectedTerritoryDynastyId] = useState<string>("abbasiler");
  const [dynastyFocusNonce, setDynastyFocusNonce] = useState<number>(0);
  const [activeCityId, setActiveCityId] = useState<string>("bagdat");
  const [firstDynastyId, setFirstDynastyId] = useState<string>("abbasiler");
  const [secondDynastyId, setSecondDynastyId] = useState<string>("endulus");
  const [focusAxis, setFocusAxis] = useState<string>("");

  const [aiComparison, setAiComparison] = useState<DynastyComparisonResult | null>(null);
  const [comparing, setComparing] = useState(false);
  const [compareError, setCompareError] = useState<string | null>(null);

  const territoryMapRef = useRef<HTMLDivElement>(null);

  const activeCity =
    CIVILIZATION_CENTERS.find((c) => c.id === activeCityId) || CIVILIZATION_CENTERS[0];
  const firstDynasty = DYNASTIES.find((d) => d.id === firstDynastyId) || DYNASTIES[2];
  const secondDynasty = DYNASTIES.find((d) => d.id === secondDynastyId) || DYNASTIES[3];

  const handleInspectOnMap = (dynastyId: string) => {
    setSelectedTerritoryDynastyId(dynastyId);
    setDynastyFocusNonce((n) => n + 1);
    territoryMapRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleGenerateAiComparison = async () => {
    if (firstDynasty.id === secondDynasty.id) {
      setCompareError("Lütfen karşılaştırma için birbirinden farklı iki hanedan seçin.");
      return;
    }
    setComparing(true);
    setCompareError(null);

    try {
      const res = await fetch("/api/compare", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dynastyA: `${firstDynasty.name} (${firstDynasty.spanMiladi})`,
          dynastyB: `${secondDynasty.name} (${secondDynasty.spanMiladi})`,
          focus: focusAxis.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Karşılaştırma oluşturulamadı.");
      }
      setAiComparison(data as DynastyComparisonResult);
    } catch (err) {
      setCompareError(
        err instanceof Error ? err.message : "Karşılaştırma sırasında bir hata oluştu."
      );
    } finally {
      setComparing(false);
    }
  };

  return (
    <div className="max-w-[1320px] mx-auto px-5 sm:px-8 py-10 lg:py-14 space-y-16">
      {/* Header */}
      <header className="pb-8 border-b border-stone-200">
        <p className="font-mono text-xs text-stone-500 tracking-wider mb-2">
          COĞRAFYA VE SİYASİ TARİH ATLASI · KURTUBA'DAN SEMERKAND'A
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl font-semibold text-[#1A1918]">
          Hanedanlar ve Medeniyet Merkezleri
        </h1>
        <p className="mt-3 text-[15.5px] text-stone-600 max-w-2xl leading-relaxed">
          İslam tarihinin büyük ilim başkentlerini harita üzerinde inceleyin, hanedanların kurumsal
          yapılarını yan yana mukayese edin.
        </p>
      </header>

      {/* Part 1: Interactive Dynasty Territory Map */}
      <div ref={territoryMapRef} className="scroll-mt-24">
        <DynastyTerritoryMap
          selectedDynastyId={selectedTerritoryDynastyId}
          dynastyFocusNonce={dynastyFocusNonce}
          onSelectDynasty={setSelectedTerritoryDynastyId}
          onLaunchResearch={onLaunchResearch}
        />
      </div>

      {/* Part 2: Archival Cartographic Map of Civilization Centers */}
      <section className="pt-12 border-t border-stone-200">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <p className="font-mono text-xs text-stone-500 tracking-wider mb-1">
              02. İLİM VE KÜLTÜR COĞRAFYASI
            </p>
            <h2 className="font-serif text-3xl font-semibold text-[#1A1918]">
              Tarihi Medeniyet Merkezleri Haritası
            </h2>
          </div>
          <p className="text-xs text-stone-500">
            İncelemek istediğiniz şehrin üzerine tıklayın.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Interactive SVG Historical Map */}
          <div className="lg:col-span-8 bg-[#F4F1EA] border border-stone-200 p-4 sm:p-6 flex flex-col justify-between">
            <svg
              viewBox="0 0 880 440"
              role="img"
              aria-label="Kurtuba'dan Semerkand'a klasik İslam medeniyeti merkezleri haritası"
              className="w-full h-auto select-none"
            >
              {/* Subtle Cartographic Graticule */}
              <g stroke="#DDD7CB" strokeWidth="0.75">
                {[80, 160, 240, 320, 400].map((y) => (
                  <line key={`lat-${y}`} x1="20" y1={y} x2="860" y2={y} strokeDasharray="3 4" />
                ))}
                {[120, 240, 360, 480, 600, 720, 840].map((x) => (
                  <line key={`lon-${x}`} x1={x} y1="20" x2={x} y2="420" strokeDasharray="3 4" />
                ))}
              </g>

              {/* Stylized Historical Landmass Contours (Iberia, North Africa, Anatolia, Levant, Arabia, Persia, Transoxiana) */}
              <g fill="#EAE4D7" stroke="#CFC7B8" strokeWidth="1.2">
                {/* Iberia / Andalus */}
                <path d="M 65 135 L 152 128 L 166 155 L 142 192 L 88 195 L 62 172 Z" />
                {/* Maghrib & North Africa */}
                <path d="M 75 215 L 185 204 L 265 200 L 305 245 L 405 252 L 456 260 L 468 380 L 290 385 L 70 365 Z" />
                {/* Anatolia & Balkans */}
                <path d="M 355 112 L 485 116 L 520 155 L 478 188 L 385 186 L 348 152 Z" />
                {/* Levant, Mesopotamia, Persia & Transoxiana */}
                <path d="M 476 188 L 520 155 L 620 120 L 745 108 L 835 128 L 845 255 L 740 285 L 642 292 L 580 262 L 478 258 Z" />
                {/* Arabian Peninsula */}
                <path d="M 472 258 L 578 264 L 646 332 L 625 405 L 522 414 L 478 332 Z" />
              </g>

              {/* Subtle Geographic Sea Labels */}
              <g fill="#9A9386" fontSize="10" fontFamily="serif" fontStyle="italic" letterSpacing="2">
                <text x="242" y="180">AKDENİZ</text>
                <text x="486" y="388" transform="rotate(62 486 388)">KIZILDENİZ</text>
                <text x="612" y="114">HAZAR</text>
              </g>

              {/* Scholarly & Trade Route Arcs (Silk Road, Hajj & Maghrib Routes) */}
              <g fill="none" stroke="#1B3B6F" strokeOpacity="0.28" strokeWidth="1.25" strokeDasharray="4 4">
                <path d="M 118 162 Q 182 200 245 215 T 432 266" />
                <path d="M 432 266 Q 462 238 486 212 Q 524 214 562 222" />
                <path d="M 412 148 Q 450 180 486 212" />
                <path d="M 486 212 Q 500 270 514 326 L 525 368" />
                <path d="M 562 222 Q 624 202 682 194 Q 732 174 778 158" />
              </g>

              {/* Interactive City Nodes */}
              {CIVILIZATION_CENTERS.map((city) => {
                const isSelected = city.id === activeCity.id;
                return (
                  <g
                    key={city.id}
                    onClick={() => setActiveCityId(city.id)}
                    className="cursor-pointer"
                    role="button"
                    tabIndex={0}
                    aria-label={`${city.name}, ${city.region}`}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setActiveCityId(city.id);
                      }
                    }}
                  >
                    {isSelected && (
                      <circle
                        cx={city.x}
                        cy={city.y}
                        r={13}
                        fill="#1B3B6F"
                        fillOpacity="0.14"
                        stroke="#1B3B6F"
                        strokeWidth="1"
                      />
                    )}
                    <circle
                      cx={city.x}
                      cy={city.y}
                      r={isSelected ? 5.5 : 4}
                      fill={isSelected ? "#1B3B6F" : "#7C5329"}
                      stroke="#FAF9F6"
                      strokeWidth="1.5"
                    />
                    <text
                      x={city.x}
                      y={city.y - 11}
                      textAnchor="middle"
                      fontSize={isSelected ? "12.5" : "11"}
                      fontWeight={isSelected ? "600" : "500"}
                      fill={isSelected ? "#1B3B6F" : "#292524"}
                      fontFamily="Plus Jakarta Sans, sans-serif"
                    >
                      {city.name}
                    </text>
                  </g>
                );
              })}
            </svg>

            {/* Quick City Selector Strip */}
            <div className="mt-4 pt-3 border-t border-stone-300/70 flex flex-wrap gap-x-4 gap-y-1.5 text-xs">
              {CIVILIZATION_CENTERS.map((city) => (
                <button
                  key={city.id}
                  type="button"
                  onClick={() => setActiveCityId(city.id)}
                  className={`transition-colors cursor-pointer ${
                    city.id === activeCity.id
                      ? "text-[#1B3B6F] font-semibold underline underline-offset-4"
                      : "text-stone-600 hover:text-[#1A1918]"
                  }`}
                >
                  {city.name}
                </button>
              ))}
            </div>
          </div>

          {/* City Detail Card */}
          <aside className="lg:col-span-4 bg-white border border-stone-200 p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 text-xs font-mono text-stone-500 mb-2">
                <MapPin className="w-3.5 h-3.5 text-[#1B3B6F]" aria-hidden="true" />
                <span>
                  {activeCity.region} · {activeCity.goldenEra}
                </span>
              </div>
              <h3 className="font-serif text-3xl font-semibold text-[#1A1918]">
                {activeCity.name}
              </h3>
              <p className="mt-3 text-sm text-stone-700 leading-relaxed">
                {activeCity.description}
              </p>

              <dl className="mt-5 divide-y divide-stone-200/80 border-t border-stone-200/80 text-sm">
                <div className="py-3">
                  <dt className="font-mono text-[11px] uppercase tracking-wider text-stone-500 mb-1">
                    Başlıca İlim ve Kültür Kurumları
                  </dt>
                  <dd className="text-stone-700">{activeCity.institutions.join(" · ")}</dd>
                </div>
                <div className="py-3">
                  <dt className="font-mono text-[11px] uppercase tracking-wider text-stone-500 mb-1">
                    Önde Gelen Alimler
                  </dt>
                  <dd className="text-stone-700">{activeCity.notableScholars.join(" · ")}</dd>
                </div>
              </dl>
            </div>

            <button
              type="button"
              onClick={() =>
                onLaunchResearch(
                  `${activeCity.name} şehrinin İslam medeniyeti tarihindeki yeri, başlıca ilim kurumları (${activeCity.institutions.join(", ")}) ve yetiştirdiği alimler hakkında kapsamlı bir inceleme hazırla.`,
                  "all",
                  "general"
                )
              }
              className="mt-6 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium text-white bg-[#1B3B6F] hover:bg-[#152E58] transition-colors cursor-pointer"
            >
              <span>{activeCity.name} İlim Hayatını Araştır</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </aside>
        </div>
      </section>

      {/* Part 3: Side-by-Side Dynasty Comparison Workbench */}
      <section className="pt-12 border-t border-stone-200">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6">
          <div>
            <p className="font-mono text-xs text-stone-500 tracking-wider mb-1">
              03. MUKAYESELİ TARİH MASASI
            </p>
            <h2 className="font-serif text-3xl font-semibold text-[#1A1918]">
              İki Hanedanı Yan Yana Karşılaştırın
            </h2>
          </div>
          <p className="text-sm text-stone-600 max-w-lg">
            Arşiv verilerini anında karşılaştırın veya seçtiğiniz iki devlet arasında özel bir
            akademik mukayese raporu oluşturun.
          </p>
        </div>

        {/* Selector Controls */}
        <div className="bg-white border border-stone-200 p-5 sm:p-6">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
            <div className="md:col-span-4">
              <label htmlFor="dynasty-a" className="block text-xs text-stone-500 mb-1.5">
                Birinci Devlet / Hanedan
              </label>
              <select
                id="dynasty-a"
                value={firstDynastyId}
                onChange={(e) => {
                  setFirstDynastyId(e.target.value);
                  setAiComparison(null);
                }}
                className="w-full bg-[#FAF9F6] border border-stone-300 px-3 py-2 text-sm font-medium text-[#1A1918] focus:border-[#1B3B6F] cursor-pointer"
              >
                {DYNASTIES.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.spanMiladi})
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-4">
              <label htmlFor="dynasty-b" className="block text-xs text-stone-500 mb-1.5">
                İkinci Devlet / Hanedan
              </label>
              <select
                id="dynasty-b"
                value={secondDynastyId}
                onChange={(e) => {
                  setSecondDynastyId(e.target.value);
                  setAiComparison(null);
                }}
                className="w-full bg-[#FAF9F6] border border-stone-300 px-3 py-2 text-sm font-medium text-[#1A1918] focus:border-[#1B3B6F] cursor-pointer"
              >
                {DYNASTIES.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.spanMiladi})
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-4">
              <label htmlFor="compare-focus" className="block text-xs text-stone-500 mb-1.5">
                Odak Ekseni (İsteğe Bağlı)
              </label>
              <div className="flex gap-2">
                <input
                  id="compare-focus"
                  type="text"
                  value={focusAxis}
                  onChange={(e) => setFocusAxis(e.target.value)}
                  placeholder="Örn: Bilim himayesi, vergi..."
                  className="flex-1 min-w-0 bg-[#FAF9F6] border border-stone-300 px-3 py-2 text-sm text-[#1A1918] placeholder:text-stone-400 focus:border-[#1B3B6F]"
                />
                <button
                  type="button"
                  onClick={handleGenerateAiComparison}
                  disabled={comparing}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#1B3B6F] hover:bg-[#152E58] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {comparing ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Scale className="w-4 h-4" />
                  )}
                  <span>Mukayese Üret</span>
                </button>
              </div>
            </div>
          </div>

          {compareError && (
            <p className="mt-4 text-xs text-red-800 bg-red-50/70 border border-red-200 p-3">
              {compareError}
            </p>
          )}

          {/* Static Archival Comparison Matrix */}
          <div className="mt-6 overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-y border-stone-200 bg-[#FAF9F6]">
                  <th className="py-3 px-4 font-mono text-xs uppercase tracking-wider text-stone-500 w-44">
                    Ölçüt
                  </th>
                  <th className="py-3 px-4 font-serif text-xl font-semibold text-[#1A1918]">
                    {firstDynasty.name}{" "}
                    <span className="font-mono text-xs font-normal text-stone-500 tabular-nums ml-1">
                      ({firstDynasty.spanMiladi})
                    </span>
                  </th>
                  <th className="py-3 px-4 font-serif text-xl font-semibold text-[#1A1918]">
                    {secondDynasty.name}{" "}
                    <span className="font-mono text-xs font-normal text-stone-500 tabular-nums ml-1">
                      ({secondDynasty.spanMiladi})
                    </span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200/80">
                <tr>
                  <td className="py-3.5 px-4 font-mono text-xs text-stone-500 align-top">
                    Hicrî Dönem
                  </td>
                  <td className="py-3.5 px-4 font-mono text-xs text-stone-700 tabular-nums">
                    {firstDynasty.spanHijri}
                  </td>
                  <td className="py-3.5 px-4 font-mono text-xs text-stone-700 tabular-nums">
                    {secondDynasty.spanHijri}
                  </td>
                </tr>
                <tr>
                  <td className="py-3.5 px-4 font-mono text-xs text-stone-500 align-top">
                    Başkentler
                  </td>
                  <td className="py-3.5 px-4 text-stone-700">{firstDynasty.capitals.join(", ")}</td>
                  <td className="py-3.5 px-4 text-stone-700">{secondDynasty.capitals.join(", ")}</td>
                </tr>
                <tr>
                  <td className="py-3.5 px-4 font-mono text-xs text-stone-500 align-top">
                    Yönetim Yapısı
                  </td>
                  <td className="py-3.5 px-4 text-stone-700 leading-relaxed">
                    {firstDynasty.governance}
                  </td>
                  <td className="py-3.5 px-4 text-stone-700 leading-relaxed">
                    {secondDynasty.governance}
                  </td>
                </tr>
                <tr>
                  <td className="py-3.5 px-4 font-mono text-xs text-stone-500 align-top">
                    İlmi ve Kültürel Miras
                  </td>
                  <td className="py-3.5 px-4 text-stone-700 leading-relaxed">
                    {firstDynasty.intellectualLegacy}
                  </td>
                  <td className="py-3.5 px-4 text-stone-700 leading-relaxed">
                    {secondDynasty.intellectualLegacy}
                  </td>
                </tr>
                <tr>
                  <td className="py-3.5 px-4 font-mono text-xs text-stone-500 align-top">
                    Mimari İmza
                  </td>
                  <td className="py-3.5 px-4 text-stone-700 leading-relaxed">
                    {firstDynasty.architecturalSignature}
                  </td>
                  <td className="py-3.5 px-4 text-stone-700 leading-relaxed">
                    {secondDynasty.architecturalSignature}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Live Generated Academic Comparison Output */}
          {aiComparison && (
            <div className="mt-8 pt-7 border-t border-stone-300/80">
              <p className="font-mono text-xs text-[#1B3B6F] tracking-wider uppercase mb-2">
                AKADEMİK MUKAYESE SENTEZİ
              </p>
              <h3 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1A1918]">
                {aiComparison.headline}
              </h3>
              <p className="mt-3 text-[15px] text-stone-700 leading-relaxed max-w-3xl">
                {aiComparison.synthesis}
              </p>

              <div className="mt-6 divide-y divide-stone-200 border-y border-stone-200">
                {aiComparison.dimensions.map((dim, idx) => (
                  <div
                    key={idx}
                    className="py-4 grid grid-cols-1 md:grid-cols-12 gap-4 text-sm"
                  >
                    <div className="md:col-span-3 font-medium text-[#1A1918]">{dim.criterion}</div>
                    <div className="md:col-span-4 text-stone-700 leading-relaxed">
                      <span className="block font-mono text-[11px] text-stone-500 mb-1">
                        {firstDynasty.name}
                      </span>
                      {dim.firstValue}
                    </div>
                    <div className="md:col-span-5 text-stone-700 leading-relaxed">
                      <span className="block font-mono text-[11px] text-stone-500 mb-1">
                        {secondDynasty.name}
                      </span>
                      {dim.secondValue}
                    </div>
                  </div>
                ))}
              </div>

              {aiComparison.recommendedReading.length > 0 && (
                <div className="mt-5">
                  <p className="font-mono text-xs text-stone-500 uppercase tracking-wider mb-1.5">
                    Önerilen Kaynak Okumaları
                  </p>
                  <p className="text-sm font-serif italic text-stone-700">
                    {aiComparison.recommendedReading.join(" · ")}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Part 4: Full Archival Directory of Islamic States */}
      <section className="pt-12 border-t border-stone-200">
        <p className="font-mono text-xs text-stone-500 tracking-wider mb-1">
          04. HANEDAN KATALOĞU
        </p>
        <h2 className="font-serif text-3xl font-semibold text-[#1A1918] mb-8">
          Büyük İslam Devletleri Arşivi
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {DYNASTIES.map((dyn) => (
            <article
              key={dyn.id}
              className={`bg-white border p-6 flex flex-col justify-between transition-colors ${
                selectedTerritoryDynastyId === dyn.id
                  ? "border-[#1B3B6F]"
                  : "border-stone-200"
              }`}
            >
              <div>
                <p className="font-mono text-xs text-stone-500 tabular-nums">
                  {dyn.accessionCode} · {dyn.spanHijri} / M. {dyn.spanMiladi}
                </p>
                <h3 className="font-serif text-2xl font-semibold text-[#1A1918] mt-1.5">
                  {dyn.name}
                </h3>
                <p className="text-xs text-stone-500 mt-1">
                  Başkent: {dyn.capitals.join(", ")} <span aria-hidden="true">·</span> {dyn.region}
                </p>
                <p className="mt-3.5 text-sm text-stone-700 leading-relaxed">
                  {dyn.intellectualLegacy}
                </p>
                <p className="mt-2.5 text-xs text-stone-600 leading-relaxed">
                  <span className="font-medium text-stone-800">Kırılma Noktası:</span>{" "}
                  {dyn.turningPoint}
                </p>
              </div>

              <div className="mt-5 pt-4 border-t border-stone-200/80 flex items-center justify-between gap-4">
                <span className="text-xs text-stone-500 truncate">
                  {dyn.keyFigures.slice(0, 3).join(" · ")}
                </span>
                <div className="flex items-center gap-4 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleInspectOnMap(dyn.id)}
                    className="text-xs font-medium text-stone-600 hover:text-[#1B3B6F] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Haritada Gör
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onLaunchResearch(
                        `${dyn.name} (${dyn.spanMiladi}) döneminin devlet teşkilatı, ilmi hayatı ve İslam tarihindeki mirası hakkında ayrıntılı araştırma dosyası hazırla.`,
                        "all",
                        "general"
                      )
                    }
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1B3B6F] hover:underline underline-offset-4 whitespace-nowrap cursor-pointer"
                  >
                    <span>Araştır</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}

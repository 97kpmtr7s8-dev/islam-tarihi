import { useMemo, useRef, useState } from "react";
import { ArrowRight, Bookmark, BookmarkCheck, Calendar, Search } from "lucide-react";
import { ERAS, TIMELINE_EVENTS } from "../data/islamicHistory";
import type { ResearchLens, TimelineEvent } from "../types/research";
import {
  formatGregorianDateTr,
  formatHijriDateTr,
  getHijriYearSpanInMiladi,
  getMiladiYearSpanInHijri,
} from "../utils/hijriCalendar";

interface ChronologyViewProps {
  onLaunchResearch: (query: string, era?: string, lens?: ResearchLens) => void;
  savedIds: Set<string>;
  onBookmarkEvent: (event: TimelineEvent) => void;
}

export function ChronologyView({
  onLaunchResearch,
  savedIds,
  onBookmarkEvent,
}: ChronologyViewProps) {
  const [selectedEra, setSelectedEra] = useState<string>("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedEventId, setSelectedEventId] = useState<string>(TIMELINE_EVENTS[1].id);

  // Hijri <-> Miladi converter state
  const [converterMode, setConverterMode] = useState<"miladi-to-hijri" | "hijri-to-miladi">(
    "miladi-to-hijri"
  );
  const [yearInput, setYearInput] = useState<string>("750");

  const detailPanelRef = useRef<HTMLElement>(null);

  const handleSelectEvent = (id: string) => {
    setSelectedEventId(id);
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      setTimeout(() => {
        detailPanelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 60);
    }
  };

  const filteredEvents = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return TIMELINE_EVENTS.filter((evt) => {
      if (selectedEra !== "all" && evt.eraId !== selectedEra) return false;
      if (!q) return true;
      return (
        evt.title.toLowerCase().includes(q) ||
        evt.location.toLowerCase().includes(q) ||
        evt.summary.toLowerCase().includes(q) ||
        evt.yearMiladiLabel.toLowerCase().includes(q) ||
        evt.yearHijriLabel.toLowerCase().includes(q) ||
        evt.keyFigures.some((f) => f.toLowerCase().includes(q))
      );
    });
  }, [selectedEra, searchTerm]);

  const activeEvent =
    filteredEvents.find((e) => e.id === selectedEventId) ||
    TIMELINE_EVENTS.find((e) => e.id === selectedEventId) ||
    filteredEvents[0] ||
    TIMELINE_EVENTS[0];

  const activeEraDef = ERAS.find((e) => e.id === activeEvent.eraId);

  const conversionResult = useMemo(() => {
    const num = Number.parseInt(yearInput, 10);
    if (!Number.isFinite(num)) return null;

    if (converterMode === "miladi-to-hijri") {
      if (num < 622 || num > 2200) {
        return { error: "Miladî yıl için 622 ile 2200 arasında bir değer girin." };
      }
      const span = getMiladiYearSpanInHijri(num);
      const nearby = TIMELINE_EVENTS.filter((e) => Math.abs(e.yearMiladi - num) <= 25).slice(0, 2);
      return {
        primary: `H. ${span.start.year}${span.end.year !== span.start.year ? ` – ${span.end.year}` : ""}`,
        detail: `1 Ocak ${num} ≈ ${formatHijriDateTr(span.start)} · 31 Aralık ${num} ≈ ${formatHijriDateTr(span.end)}`,
        nearby,
      };
    } else {
      if (num < 1 || num > 1600) {
        return { error: "Hicrî yıl için 1 ile 1600 arasında bir değer girin." };
      }
      const span = getHijriYearSpanInMiladi(num);
      const midMiladi = Math.round((span.start.year + span.end.year) / 2);
      const nearby = TIMELINE_EVENTS.filter((e) => Math.abs(e.yearMiladi - midMiladi) <= 25).slice(
        0,
        2
      );
      return {
        primary: `M. ${span.start.year}${span.end.year !== span.start.year ? ` – ${span.end.year}` : ""}`,
        detail: `1 Muharrem ${num} ≈ ${formatGregorianDateTr(span.start)} · Yıl sonu ≈ ${formatGregorianDateTr(span.end)}`,
        nearby,
      };
    }
  }, [converterMode, yearInput]);

  return (
    <div className="max-w-[1320px] mx-auto px-5 sm:px-8 py-10 lg:py-14">
      {/* Section Header */}
      <header className="pb-8 border-b border-stone-200">
        <p className="font-mono text-xs text-stone-500 tracking-wider mb-2">
          KRONOLOJİ ARŞİVİ · H. Ö. 13 – H. 923 / M. 610 – 1517+
        </p>
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div>
            <h1 className="font-serif text-4xl sm:text-5xl font-semibold text-[#1A1918]">
              İslam Tarihi Kronolojisi
            </h1>
            <p className="mt-3 text-[15.5px] text-stone-600 max-w-2xl leading-relaxed">
              Dönüm noktalarını Hicrî ve Miladî tarih karşılıklarıyla inceleyin, birincil klasik
              kaynakları görüntüleyin ve seçtiğiniz olay hakkında derinlemesine araştırma başlatın.
            </p>
          </div>

          {/* Search input */}
          <div className="relative w-full lg:w-80 shrink-0">
            <Search
              className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Olay, şehir, yıl veya kişi ara..."
              className="w-full bg-white border border-stone-300 pl-9 pr-3 py-2 text-sm text-[#1A1918] placeholder:text-stone-400 focus:border-[#1B3B6F]"
            />
          </div>
        </div>

        {/* Era Filter Bar */}
        <div className="mt-6 flex flex-wrap items-center gap-1.5 p-1 bg-[#F3F1EC] border border-stone-200/80">
          <button
            type="button"
            onClick={() => setSelectedEra("all")}
            className={`px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              selectedEra === "all"
                ? "bg-white text-[#1B3B6F] border border-stone-200/80"
                : "text-stone-600 hover:text-[#1A1918]"
            }`}
          >
            Tüm Dönemler ({TIMELINE_EVENTS.length})
          </button>
          {ERAS.map((era) => {
            const active = selectedEra === era.id;
            return (
              <button
                key={era.id}
                type="button"
                onClick={() => setSelectedEra(era.id)}
                className={`px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? "bg-white text-[#1B3B6F] border border-stone-200/80"
                    : "text-stone-600 hover:text-[#1A1918]"
                }`}
              >
                {era.index}. {era.name.split(" ")[0]} ({era.spanMiladi})
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Two-Column Chronology Workspace */}
      <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Left: Chronological Catalog Table */}
        <div className="lg:col-span-7">
          {filteredEvents.length === 0 ? (
            <div className="p-8 bg-white border border-stone-200 text-center">
              <p className="font-serif text-xl text-[#1A1918]">Kayıt bulunamadı</p>
              <p className="text-sm text-stone-600 mt-1">
                Arama ölçütünüzü değiştirerek tüm kronolojik kayıtları görüntüleyebilirsiniz.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchTerm("");
                  setSelectedEra("all");
                }}
                className="mt-4 px-4 py-2 text-xs font-medium text-[#1B3B6F] border border-[#1B3B6F] hover:bg-[#1B3B6F] hover:text-white transition-colors cursor-pointer"
              >
                Filtreleri Sıfırla
              </button>
            </div>
          ) : (
            <div className="divide-y divide-stone-200 border-y border-stone-200 bg-white">
              {filteredEvents.map((evt) => {
                const isSelected = activeEvent.id === evt.id;
                return (
                  <button
                    key={evt.id}
                    type="button"
                    onClick={() => handleSelectEvent(evt.id)}
                    className={`w-full text-left px-5 py-4 transition-colors grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-4 items-baseline cursor-pointer ${
                      isSelected ? "bg-[#F3F5F9]" : "hover:bg-[#FAF9F6]"
                    }`}
                  >
                    <div className="sm:col-span-3 font-mono text-xs tabular-nums">
                      <span
                        className={`font-medium ${
                          isSelected ? "text-[#1B3B6F]" : "text-[#1A1918]"
                        }`}
                      >
                        {evt.yearMiladiLabel}
                      </span>
                      <span className="text-stone-400 mx-1.5">/</span>
                      <span className="text-stone-500">{evt.yearHijriLabel}</span>
                    </div>
                    <div className="sm:col-span-9 flex items-center justify-between gap-3">
                      <div>
                        <h2
                          className={`font-serif text-xl font-semibold leading-snug ${
                            isSelected ? "text-[#1B3B6F]" : "text-[#1A1918]"
                          }`}
                        >
                          {evt.title}
                        </h2>
                        <p className="mt-1 text-xs text-stone-500">
                          {evt.location} <span aria-hidden="true">·</span> {evt.accessionCode}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-[#1B3B6F] shrink-0">
                        <span className="hidden xs:inline">İncele</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Accession Detail Dossier + Hijri/Miladi Converter */}
        <div className="lg:col-span-5 space-y-8">
          {/* Accession Detail Panel */}
          <aside
            ref={detailPanelRef}
            className="bg-white border border-stone-200 p-6 sm:p-7 scroll-mt-20"
          >
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-stone-200">
              <span className="font-mono text-xs text-stone-500 tabular-nums">
                {activeEvent.accessionCode} · {activeEvent.yearHijriLabel} /{" "}
                {activeEvent.yearMiladiLabel}
              </span>
              <button
                type="button"
                onClick={() => onBookmarkEvent(activeEvent)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 hover:text-[#1B3B6F] transition-colors cursor-pointer"
              >
                {savedIds.has(activeEvent.id) ? (
                  <>
                    <BookmarkCheck className="w-4 h-4 text-[#1B3B6F]" />
                    <span className="text-[#1B3B6F]">Defterde</span>
                  </>
                ) : (
                  <>
                    <Bookmark className="w-4 h-4" />
                    <span>Deftere Ekle</span>
                  </>
                )}
              </button>
            </div>

            <h2 className="font-serif text-3xl font-semibold text-[#1A1918] mt-5 leading-tight">
              {activeEvent.title}
            </h2>
            <p className="mt-1.5 text-xs text-stone-500">
              {activeEraDef?.name} <span aria-hidden="true">·</span> {activeEvent.location}
            </p>

            <p className="mt-5 text-[15px] leading-relaxed text-stone-700">{activeEvent.summary}</p>

            <dl className="mt-6 divide-y divide-stone-200/80 border-t border-stone-200/80 text-sm">
              <div className="py-3.5">
                <dt className="font-mono text-[11px] uppercase tracking-wider text-stone-500 mb-1">
                  Tarihsel Önemi
                </dt>
                <dd className="text-stone-700 leading-relaxed">{activeEvent.significance}</dd>
              </div>
              <div className="py-3.5">
                <dt className="font-mono text-[11px] uppercase tracking-wider text-stone-500 mb-1">
                  Öne Çıkan Şahsiyetler
                </dt>
                <dd className="text-stone-700">{activeEvent.keyFigures.join(" · ")}</dd>
              </div>
              <div className="py-3.5">
                <dt className="font-mono text-[11px] uppercase tracking-wider text-stone-500 mb-1">
                  Klasik Ana Kaynaklar
                </dt>
                <dd className="text-stone-700 space-y-1">
                  {activeEvent.primarySources.map((src) => (
                    <div key={src} className="font-serif italic text-[15px]">
                      {src}
                    </div>
                  ))}
                </dd>
              </div>
            </dl>

            <button
              type="button"
              onClick={() =>
                onLaunchResearch(
                  `${activeEvent.title} (${activeEvent.yearHijriLabel} / ${activeEvent.yearMiladiLabel}) olayının tarihsel arka planı, klasik kaynaklardaki rivayetleri ve uzun vadeli etkileri nelerdir?`,
                  activeEvent.eraId,
                  "sources"
                )
              }
              className="mt-6 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium text-white bg-[#1B3B6F] hover:bg-[#152E58] transition-colors cursor-pointer"
            >
              <span>Bu Olayı Derinlemesine Araştır</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </aside>

          {/* Hijri <-> Miladi Calendar Converter */}
          <section className="bg-[#F3F1EC] border border-stone-200 p-6">
            <div className="flex items-center gap-2 mb-2">
              <Calendar className="w-4 h-4 text-[#1B3B6F]" aria-hidden="true" />
              <h3 className="font-serif text-xl font-semibold text-[#1A1918]">
                Hicrî – Miladî Tarih Çevirici
              </h3>
            </div>
            <p className="text-xs text-stone-600 leading-relaxed mb-4">
              Klasik metinlerdeki Hicrî yılları Miladî karşılıklarına (veya tersine) dönüştürün.
            </p>

            <div className="grid grid-cols-2 gap-1 p-1 bg-white border border-stone-200 mb-4">
              <button
                type="button"
                onClick={() => {
                  setConverterMode("miladi-to-hijri");
                  setYearInput("750");
                }}
                className={`py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  converterMode === "miladi-to-hijri"
                    ? "bg-[#1B3B6F] text-white"
                    : "text-stone-600 hover:text-[#1A1918]"
                }`}
              >
                Miladî → Hicrî
              </button>
              <button
                type="button"
                onClick={() => {
                  setConverterMode("hijri-to-miladi");
                  setYearInput("132");
                }}
                className={`py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  converterMode === "hijri-to-miladi"
                    ? "bg-[#1B3B6F] text-white"
                    : "text-stone-600 hover:text-[#1A1918]"
                }`}
              >
                Hicrî → Miladî
              </button>
            </div>

            <div className="flex items-center gap-3">
              <label htmlFor="year-convert-input" className="text-xs text-stone-600 shrink-0">
                {converterMode === "miladi-to-hijri" ? "Miladî Yıl:" : "Hicrî Yıl:"}
              </label>
              <input
                id="year-convert-input"
                type="number"
                value={yearInput}
                onChange={(e) => setYearInput(e.target.value)}
                className="w-32 bg-white border border-stone-300 px-3 py-1.5 font-mono text-sm tabular-nums text-[#1A1918] focus:border-[#1B3B6F]"
              />
            </div>

            {conversionResult && "error" in conversionResult ? (
              <p className="mt-3 text-xs text-red-800">{conversionResult.error}</p>
            ) : conversionResult ? (
              <div className="mt-4 pt-4 border-t border-stone-300/70">
                <p className="font-mono text-lg font-medium text-[#1B3B6F] tabular-nums">
                  {conversionResult.primary}
                </p>
                <p className="mt-1 text-xs text-stone-600 leading-relaxed tabular-nums">
                  {conversionResult.detail}
                </p>
                {conversionResult.nearby.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-stone-300/60">
                    <p className="text-[11px] font-mono uppercase tracking-wider text-stone-500 mb-1.5">
                      Yakın Dönem Kayıtları
                    </p>
                    <ul className="space-y-1">
                      {conversionResult.nearby.map((ev) => (
                        <li key={ev.id}>
                          <button
                            type="button"
                            onClick={() => handleSelectEvent(ev.id)}
                            className="text-xs text-stone-700 hover:text-[#1B3B6F] underline underline-offset-2 decoration-stone-300 cursor-pointer"
                          >
                            {ev.yearMiladiLabel} ({ev.yearHijriLabel}) — {ev.title}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ) : null}
          </section>
        </div>
      </div>
    </div>
  );
}
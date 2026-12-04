import { useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Bookmark,
  BookmarkCheck,
  ExternalLink,
  Loader2,
  RotateCw,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { EXTRA_SCHOLARS } from "../data/extraScholars";
import { ARCHIVE_IMAGES, SCHOLARS as BASE_SCHOLARS } from "../data/islamicHistory";
import type {
  BookOverviewResult,
  ResearchLens,
  ScholarBookRef,
  ScholarDiscipline,
  ScholarProfile,
} from "../types/research";
import { ResilientImage } from "./ResilientImage";

const SCHOLARS: ScholarProfile[] = [...BASE_SCHOLARS, ...EXTRA_SCHOLARS];

interface ScholarsCatalogViewProps {
  onLaunchResearch: (query: string, era?: string, lens?: ResearchLens) => void;
  savedIds: Set<string>;
  onBookmarkScholar: (scholar: ScholarProfile) => void;
}

const DISCIPLINES: ScholarDiscipline[] = [
  "Tümü",
  "Dört Mezhep İmamı",
  "Hadis ve Sünnet",
  "Tarihçilik",
  "Felsefe ve Kelam",
  "Matematik ve Astronomi",
  "Tıp ve Doğa Bilimleri",
  "Coğrafya ve Seyahat",
];

function normalizeSearchText(value: string): string {
  return value
    .toLocaleLowerCase("tr-TR")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ı/g, "i")
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ş/g, "s")
    .replace(/ö/g, "o")
    .replace(/ç/g, "c")
    .replace(/['’`\-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function ScholarsCatalogView({
  onLaunchResearch,
  savedIds,
  onBookmarkScholar,
}: ScholarsCatalogViewProps) {
  const [discipline, setDiscipline] = useState<ScholarDiscipline>("Tümü");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedId, setSelectedId] = useState<string>(SCHOLARS[1].id);
  const [activeOverviewKey, setActiveOverviewKey] = useState<string | null>(null);
  const [loadingOverviewKey, setLoadingOverviewKey] = useState<string | null>(null);
  const [overviewCache, setOverviewCache] = useState<Record<string, BookOverviewResult>>({});
  const [overviewErrors, setOverviewErrors] = useState<Record<string, string>>({});

  const detailPanelRef = useRef<HTMLElement>(null);

  const handleSelectScholar = (id: string) => {
    setSelectedId(id);
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      setTimeout(() => {
        detailPanelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 60);
    }
  };

  const handleQuickLook = async (
    scholar: ScholarProfile,
    work: ScholarBookRef,
    forceRefresh = false
  ) => {
    const key = `${scholar.id}::${work.title}`;

    if (!forceRefresh && activeOverviewKey === key && !overviewErrors[key]) {
      setActiveOverviewKey(null);
      return;
    }

    setActiveOverviewKey(key);

    if (!forceRefresh && overviewCache[key]) {
      return;
    }

    setLoadingOverviewKey(key);
    setOverviewErrors((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });

    try {
      const res = await fetch("/api/book-overview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookTitle: work.title,
          authorName: scholar.name,
          discipline: scholar.discipline,
          bookNote: work.note,
          sourceUrl: work.url,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Eser özeti oluşturulamadı.");
      }

      const result: BookOverviewResult = {
        bookTitle: data.bookTitle || work.title,
        authorName: data.authorName || scholar.name,
        summary: data.summary,
        tdvReference: data.tdvReference,
      };

      setOverviewCache((prev) => ({ ...prev, [key]: result }));
    } catch (err) {
      setOverviewErrors((prev) => ({
        ...prev,
        [key]:
          err instanceof Error
            ? err.message
            : "Özet alınırken beklenmeyen bir hata oluştu.",
      }));
    } finally {
      setLoadingOverviewKey((prev) => (prev === key ? null : prev));
    }
  };

  const filteredScholars = useMemo(() => {
    const normalizedQuery = normalizeSearchText(searchQuery);
    return SCHOLARS.filter((scholar) => {
      if (discipline !== "Tümü" && scholar.discipline !== discipline) {
        return false;
      }
      if (!normalizedQuery) return true;

      const worksText = scholar.majorWorks.map((w) => `${w.title} ${w.note}`).join(" ");
      const searchable = normalizeSearchText(
        `${scholar.name} ${scholar.fullName} ${scholar.magnumOpus} ${worksText} ${scholar.discipline} ${scholar.originCity}`
      );
      return normalizedQuery
        .split(" ")
        .every((token) => searchable.includes(token));
    });
  }, [discipline, searchQuery]);

  const activeScholar =
    filteredScholars.find((s) => s.id === selectedId) ||
    filteredScholars[0] ||
    SCHOLARS.find((s) => s.id === selectedId) ||
    SCHOLARS[0];

  const hasActiveFilter = searchQuery.trim().length > 0 || discipline !== "Tümü";

  return (
    <div className="max-w-[1320px] mx-auto px-5 sm:px-8 py-10 lg:py-14">
      <header className="pb-10 border-b border-stone-200 grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-between">
          <div>
            <p className="font-mono text-xs text-stone-500 tracking-wider mb-2">
              ALİMLER VE KLASİK KAYNAKLAR KATALOĞU · {SCHOLARS.length} KURUCU ŞAHSİYET
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl font-semibold text-[#1A1918] leading-[1.1]">
              Tarihçiler, Mütefekkirler ve Bilim Öncüleri
            </h1>
            <p className="mt-4 text-[15.5px] text-stone-600 leading-relaxed max-w-xl">
              Taberî'nin rivayet tenkidinden İbn Haldun'un ümran nazariyesine, İbnü'l-Heysem'in
              deneysel optiğinden Kâtip Çelebi'nin bibliyografya sistemine kadar İslam entelektüel
              mirasının ana referans isimleri.
            </p>
          </div>

          <div className="mt-8 space-y-3">
            <div className="relative flex items-center bg-white border border-stone-300 focus-within:border-[#1B3B6F] transition-colors">
              <Search
                className="w-4 h-4 text-stone-400 ml-3.5 shrink-0 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Eser adı veya yazar ara (örn. Mukaddime, Sahîh-i Buhârî, İmam Mâtürîdî)..."
                aria-label="Klasik kaynak kütüphanesinde eser veya yazar ara"
                className="w-full py-2.5 pl-2.5 pr-9 text-sm text-[#1A1918] placeholder:text-stone-400 bg-transparent focus:outline-none"
              />
              {searchQuery.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Aramayı temizle"
                  className="absolute right-2.5 p-1 text-stone-400 hover:text-[#1A1918] transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-1.5 p-1 bg-[#F3F1EC] border border-stone-200/80">
              {DISCIPLINES.map((item) => {
                const active = discipline === item;
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setDiscipline(item)}
                    className={`px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? "bg-white text-[#1B3B6F] border border-stone-200/80"
                        : "text-stone-600 hover:text-[#1A1918]"
                    }`}
                  >
                    {item}
                  </button>
                );
              })}
            </div>

            {hasActiveFilter && (
              <div className="flex items-center justify-between text-xs text-stone-500 pt-0.5">
                <span className="font-mono tabular-nums">
                  {filteredScholars.length} / {SCHOLARS.length} eser ve alim gösteriliyor
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setDiscipline("Tümü");
                  }}
                  className="text-[#1B3B6F] hover:underline underline-offset-2 cursor-pointer"
                >
                  Filtreyi sıfırla
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-5">
          <ResilientImage
            src={ARCHIVE_IMAGES.astrolabeCatalog}
            alt="Klasik İslam pirinç usturlabı ve kamış kalem"
            figureNumber="KATALOG 04"
            caption="Pirinç gökbilim usturlabı ve hattat kamış kalemi — gözlem ile yazma geleneğinin birliği."
            aspectClass="aspect-[4/3]"
          />
        </div>
      </header>

      <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4 content-start">
          {filteredScholars.length > 0 ? (
            filteredScholars.map((scholar) => {
              const isSelected = activeScholar.id === scholar.id;
              return (
                <button
                  key={scholar.id}
                  type="button"
                  onClick={() => handleSelectScholar(scholar.id)}
                  className={`text-left p-5 border transition-colors cursor-pointer ${
                    isSelected
                      ? "bg-[#F3F5F9] border-[#1B3B6F]"
                      : "bg-white border-stone-200 hover:border-stone-400"
                  }`}
                >
                  <p className="font-mono text-[11px] text-stone-500 tabular-nums">
                    {scholar.accessionCode} · M. {scholar.lifespanMiladi}
                  </p>
                  <h2
                    className={`font-serif text-2xl font-semibold mt-1 ${
                      isSelected ? "text-[#1B3B6F]" : "text-[#1A1918]"
                    }`}
                  >
                    {scholar.name}
                  </h2>
                  <p className="text-xs text-stone-500 mt-1">
                    {scholar.discipline} <span aria-hidden="true">·</span> {scholar.originCity}
                  </p>
                  <p className="mt-3 font-serif italic text-sm text-stone-700 line-clamp-2">
                    {scholar.magnumOpus}
                  </p>
                  <div className="mt-3 pt-2.5 border-t border-stone-100 flex items-center justify-between text-[11px] font-mono text-stone-500 tabular-nums">
                    <span className="inline-flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5 text-[#9A6324]" aria-hidden="true" />
                      {scholar.majorWorks.length} temel eser bağlantısı
                    </span>
                    <span className="inline-flex items-center gap-1 text-[#1B3B6F] font-sans font-medium">
                      Profili Gör
                      <ArrowRight className="w-3 h-3" aria-hidden="true" />
                    </span>
                  </div>
                </button>
              );
            })
          ) : (
            <div className="sm:col-span-2 bg-[#F3F1EC] border border-stone-200 p-8 text-center">
              <p className="font-serif text-xl text-[#1A1918]">
                Aramanızla eşleşen eser veya yazar bulunamadı.
              </p>
              <p className="mt-2 text-xs text-stone-600">
                “{searchQuery.trim()}” için farklı bir eser adı, yazar ismi veya ilim dalı
                deneyebilirsiniz.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setDiscipline("Tümü");
                }}
                className="mt-4 px-4 py-2 text-xs font-medium text-white bg-[#1B3B6F] hover:bg-[#152E58] transition-colors cursor-pointer"
              >
                Tüm Kütüphaneyi Göster
              </button>
            </div>
          )}
        </div>

        <aside
          ref={detailPanelRef}
          className="lg:col-span-5 bg-white border border-stone-200 p-6 sm:p-7 h-fit lg:sticky lg:top-24 scroll-mt-20"
        >
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-stone-200">
            <span className="font-mono text-xs text-stone-500 tabular-nums">
              {activeScholar.accessionCode} · {activeScholar.lifespanHijri} / M.{" "}
              {activeScholar.lifespanMiladi}
            </span>
            <button
              type="button"
              onClick={() => onBookmarkScholar(activeScholar)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 hover:text-[#1B3B6F] transition-colors cursor-pointer"
            >
              {savedIds.has(activeScholar.id) ? (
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

          <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1A1918] mt-5">
            {activeScholar.name}
          </h2>
          <p className="text-xs text-stone-500 mt-1">{activeScholar.fullName}</p>
          <p className="text-xs text-stone-500 mt-0.5">
            {activeScholar.discipline} <span aria-hidden="true">·</span> {activeScholar.originCity}
          </p>

          <blockquote className="my-6 py-4 border-y border-stone-200 font-serif italic text-lg text-stone-800 leading-relaxed">
            “{activeScholar.quote}”
          </blockquote>

          <dl className="divide-y divide-stone-200/80 text-sm">
            <div className="py-3.5">
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <dt className="font-mono text-[11px] uppercase tracking-wider text-stone-500">
                  Başlıca Eserleri ve Web Kaynakları
                </dt>
                <span className="font-mono text-[10.5px] text-stone-400 tabular-nums">
                  {activeScholar.majorWorks.length} ESER
                </span>
              </div>
              <dd className="space-y-2.5">
                {activeScholar.majorWorks.map((work, idx) => {
                  const key = `${activeScholar.id}::${work.title}`;
                  const isExpanded = activeOverviewKey === key;
                  const isLoading = loadingOverviewKey === key;
                  const cachedOverview = overviewCache[key];
                  const overviewError = overviewErrors[key];

                  return (
                    <div
                      key={work.url + work.title}
                      className={`p-3 border transition-colors ${
                        isExpanded
                          ? "bg-white border-[#1B3B6F]"
                          : "bg-[#FAF9F6] border-stone-200/90 hover:border-stone-300"
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-baseline gap-2">
                          <span className="font-mono text-[10.5px] text-[#9A6324] tabular-nums shrink-0">
                            0{idx + 1}
                          </span>
                          <a
                            href={work.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-serif italic text-[15px] font-medium text-[#1A1918] hover:text-[#1B3B6F] transition-colors"
                          >
                            {work.title}
                          </a>
                        </div>
                        <p className="mt-1 pl-6 text-xs text-stone-600 leading-relaxed">
                          {work.note}
                        </p>
                      </div>

                      <div className="mt-2.5 pl-6 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-stone-500">
                        <span className="truncate max-w-[170px]">{work.sourceLabel}</span>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleQuickLook(activeScholar, work)}
                            aria-expanded={isExpanded}
                            className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-sans font-medium border transition-colors cursor-pointer ${
                              isExpanded
                                ? "bg-[#1B3B6F] text-white border-[#1B3B6F]"
                                : "bg-white text-[#1B3B6F] border-[#1B3B6F]/30 hover:border-[#1B3B6F] hover:bg-[#F3F5F9]"
                            }`}
                          >
                            {isLoading ? (
                              <Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" />
                            ) : (
                              <Sparkles className="w-3 h-3" aria-hidden="true" />
                            )}
                            <span>{isExpanded ? "Özeti Gizle" : "Hızlı Bakış"}</span>
                          </button>

                          <a
                            href={work.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[#1B3B6F] hover:underline underline-offset-2"
                          >
                            <span>Kaynağa Git</span>
                            <ExternalLink className="w-3 h-3" aria-hidden="true" />
                          </a>
                        </div>
                      </div>

                      {isExpanded && (
                        <div className="mt-3 ml-6 p-3 bg-[#F7F5F0] border border-stone-200/90 border-l-2 border-l-[#1B3B6F]">
                          <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-stone-200/80">
                            <span className="font-mono text-[10px] uppercase tracking-wider text-[#9A6324] font-semibold">
                              Hızlı Bakış · Eser Özeti
                            </span>
                            <div className="flex items-center gap-1.5">
                              {!isLoading && (
                                <button
                                  type="button"
                                  onClick={() => handleQuickLook(activeScholar, work, true)}
                                  title="Özeti yeniden oluştur"
                                  aria-label="Özeti yeniden oluştur"
                                  className="p-1 text-stone-400 hover:text-[#1B3B6F] transition-colors cursor-pointer"
                                >
                                  <RotateCw className="w-3 h-3" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => setActiveOverviewKey(null)}
                                aria-label="Hızlı bakışı kapat"
                                className="p-1 text-stone-400 hover:text-[#1A1918] transition-colors cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          {isLoading ? (
                            <div className="space-y-2 py-1">
                              <p className="text-[11px] font-mono text-stone-500">
                                TDV İslâm Ansiklopedisi ışığında kısa özet hazırlanıyor...
                              </p>
                              <div className="space-y-1.5 animate-pulse">
                                <div className="h-2.5 bg-stone-200/90 w-full" />
                                <div className="h-2.5 bg-stone-200/80 w-11/12" />
                                <div className="h-2.5 bg-stone-200/70 w-4/5" />
                              </div>
                            </div>
                          ) : overviewError ? (
                            <div className="space-y-2">
                              <p className="text-xs text-red-900 leading-relaxed">
                                {overviewError}
                              </p>
                              <button
                                type="button"
                                onClick={() => handleQuickLook(activeScholar, work, true)}
                                className="text-[11px] font-medium text-[#1B3B6F] hover:underline underline-offset-2 cursor-pointer"
                              >
                                Tekrar Dene
                              </button>
                            </div>
                          ) : cachedOverview ? (
                            <div>
                              <p className="text-[13px] text-[#292524] leading-relaxed">
                                {cachedOverview.summary}
                              </p>
                              <div className="mt-2.5 pt-2 border-t border-stone-200/70 flex items-center justify-between gap-2">
                                <span className="font-mono text-[10px] text-stone-500 truncate">
                                  Kaynak temeli: TDV İslâm Ansiklopedisi
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    onLaunchResearch(
                                      `${activeScholar.name}'in "${work.title}" adlı eserinin içeriğini, yöntemini ve İslam ilim tarihindeki etkisini kaynaklar ışığında incele.`,
                                      "all",
                                      "sources"
                                    )
                                  }
                                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[#1B3B6F] hover:underline underline-offset-2 shrink-0 cursor-pointer"
                                >
                                  <span>Detaylı Araştır</span>
                                  <ArrowRight className="w-3 h-3" />
                                </button>
                              </div>
                            </div>
                          ) : null}
                        </div>
                      )}
                    </div>
                  );
                })}
              </dd>
            </div>
            <div className="py-3">
              <dt className="font-mono text-[11px] uppercase tracking-wider text-stone-500 mb-1">
                Tarihsel Konumu
              </dt>
              <dd className="text-stone-700 leading-relaxed">{activeScholar.summary}</dd>
            </div>
            <div className="py-3">
              <dt className="font-mono text-[11px] uppercase tracking-wider text-stone-500 mb-1">
                Yöntem ve Katkısı
              </dt>
              <dd className="text-stone-700 leading-relaxed">{activeScholar.methodology}</dd>
            </div>
          </dl>

          <button
            type="button"
            onClick={() =>
              onLaunchResearch(
                `${activeScholar.name} (${activeScholar.lifespanMiladi}) kimdir? Başlıca eseri "${activeScholar.magnumOpus}" özelinde metodolojisini ve İslam ilim tarihindeki etkilerini analiz et.`,
                "all",
                "sources"
              )
            }
            className="mt-6 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium text-white bg-[#1B3B6F] hover:bg-[#152E58] transition-colors cursor-pointer"
          >
            <span>Eserlerini ve Yöntemini Araştır</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </aside>
      </div>
    </div>
  );
}
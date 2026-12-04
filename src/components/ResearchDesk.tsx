import React, { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  ExternalLink,
  Loader2,
  RotateCcw,
  Search,
} from "lucide-react";
import { ARCHIVE_IMAGES, CURATED_PROMPTS, ERAS, SCHOLARS } from "../data/islamicHistory";
import {
  READING_FONT_STYLES,
  READING_PAPER_THEMES,
  loadReadingTheme,
  saveReadingTheme,
  type ReadingThemeConfig,
} from "../data/readingThemes";
import type { ActiveSection, ResearchLens, ResearchReport } from "../types/research";
import {
  FocusedManuscriptReader,
  getStoredMarginNoteCount,
} from "./FocusedManuscriptReader";
import { HijriMiladiConverter } from "./HijriMiladiConverter";
import { MarkdownProse } from "./MarkdownProse";
import { ReadingThemeBar } from "./ReadingThemeBar";
import { ResilientImage } from "./ResilientImage";

interface ResearchDeskProps {
  pendingQuery: {
    query: string;
    era?: string;
    lens?: ResearchLens;
    nonce: number;
  } | null;
  focusTrigger: number;
  savedReportIds: Set<string>;
  onSaveReport: (report: ResearchReport) => void;
  onSaveReportWithNotes: (report: ResearchReport, formattedNotes: string) => void;
  onNavigateSection: (section: ActiveSection) => void;
}

const LENS_OPTIONS: Array<{ id: ResearchLens; label: string; hint: string }> = [
  { id: "general", label: "Genel İnceleme", hint: "Bütüncül tarihsel dosya" },
  { id: "sources", label: "Kaynak Analizi", hint: "Klasik rivayetler ve tarihçiler" },
  { id: "comparative", label: "Karşılaştırmalı", hint: "Dönem ve medeniyet mukayesesi" },
  { id: "chronology", label: "Kronolojik Özet", hint: "Aşama aşama Hicrî/Miladî akış" },
];

export function ResearchDesk({
  pendingQuery,
  focusTrigger,
  savedReportIds,
  onSaveReport,
  onSaveReportWithNotes,
  onNavigateSection,
}: ResearchDeskProps) {
  const [query, setQuery] = useState("");
  const [lens, setLens] = useState<ResearchLens>("general");
  const [era, setEra] = useState<string>("all");
  const [useWebGrounding, setUseWebGrounding] = useState<boolean>(false);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeReport, setActiveReport] = useState<ResearchReport | null>(null);
  const [history, setHistory] = useState<ResearchReport[]>([]);
  const [followUpInput, setFollowUpInput] = useState("");
  const [focusedReadingOpen, setFocusedReadingOpen] = useState(false);
  const [activeMarginNoteCount, setActiveMarginNoteCount] = useState(0);
  const [readingTheme, setReadingTheme] = useState<ReadingThemeConfig>(() => loadReadingTheme());

  const inputRef = useRef<HTMLTextAreaElement>(null);
  const reportTopRef = useRef<HTMLDivElement>(null);

  const handleThemeChange = (next: ReadingThemeConfig) => {
    setReadingTheme(next);
    saveReadingTheme(next);
  };

  const activePaper = READING_PAPER_THEMES[readingTheme.paper];
  const activeFont = READING_FONT_STYLES[readingTheme.font];

  useEffect(() => {
    if (activeReport) {
      setActiveMarginNoteCount(getStoredMarginNoteCount(activeReport.id));
    } else {
      setActiveMarginNoteCount(0);
      setFocusedReadingOpen(false);
    }
  }, [activeReport]);

  const runResearch = async (params: {
    q: string;
    selectedLens: ResearchLens;
    selectedEra: string;
    followUpContext?: string;
  }) => {
    const trimmed = params.q.trim();
    if (trimmed.length < 3) {
      setError("Lütfen en az 3 karakter uzunluğunda bir araştırma konusu yazın.");
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/research", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: trimmed,
          lens: params.selectedLens,
          era: params.selectedEra,
          followUpContext: params.followUpContext,
          useWebGrounding,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Araştırma isteği tamamlanamadı.");
      }

      const report: ResearchReport = {
        id: `rep-${Date.now()}`,
        query: data.query,
        lens: data.lens,
        era: data.era,
        markdown: data.markdown,
        meta: data.meta || { title: trimmed },
        webSources: Array.isArray(data.webSources) ? data.webSources : [],
        tdvSources: Array.isArray(data.tdvSources) ? data.tdvSources : [],
        tdvSearchUrl: typeof data.tdvSearchUrl === "string" ? data.tdvSearchUrl : undefined,
        generatedAt: data.generatedAt || new Date().toISOString(),
      };

      setActiveReport(report);
      setHistory((prev) => [report, ...prev.slice(0, 7)]);
      setFollowUpInput("");

      setTimeout(() => {
        reportTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 80);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Bağlantı sırasında beklenmeyen bir hata oluştu."
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (pendingQuery) {
      const nextEra = pendingQuery.era || "all";
      const nextLens = pendingQuery.lens || "general";
      setQuery(pendingQuery.query);
      setEra(nextEra);
      setLens(nextLens);
      runResearch({
        q: pendingQuery.query,
        selectedLens: nextLens,
        selectedEra: nextEra,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingQuery?.nonce]);

  useEffect(() => {
    if (focusTrigger > 0) {
      setActiveReport(null);
      setError(null);
      setQuery("");
      setTimeout(() => {
        inputRef.current?.focus();
        inputRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 60);
    }
  }, [focusTrigger]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runResearch({ q: query, selectedLens: lens, selectedEra: era });
  };

  const handleFollowUpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!followUpInput.trim() || !activeReport) return;
    setQuery(followUpInput.trim());
    runResearch({
      q: followUpInput.trim(),
      selectedLens: lens,
      selectedEra: era,
      followUpContext: `Başlık: ${activeReport.meta.title}. Önceki soru: ${activeReport.query}`,
    });
  };

  const isSaved = activeReport ? savedReportIds.has(activeReport.id) : false;

  return (
    <div className="w-full">
      {/* Institutional Editorial Hero + Inquiry Desk */}
      <section className="border-b border-stone-200/90 bg-[#FAF9F6]">
        <div className="max-w-[1320px] mx-auto px-5 sm:px-8 py-10 lg:py-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            {/* Left Column: Editorial Headline + Inquiry Form */}
            <div className="lg:col-span-7 flex flex-col justify-between">
              <div>
                <p className="font-mono text-xs tracking-wider text-stone-500 mb-3">
                  İSLAM TARİHİ ARAŞTIRMA MASASI · H. 1 – H. 1342 / M. 622 – 1924
                </p>
                <h1 className="font-serif text-4xl sm:text-5xl lg:text-[54px] font-semibold leading-[1.08] tracking-tight text-[#1A1918] max-w-2xl">
                  Kaynaklara dayalı derin İslam tarihi araştırmaları.
                </h1>
                <p className="mt-4 text-[15.5px] leading-relaxed text-stone-600 max-w-xl">
                  Klasik tarihçiler, dönem kronolojileri ve güncel akademik kaynaklar ışığında
                  sorularınızı inceleyin; Hicrî–Miladî tarih bağlamıyla düzenli araştırma dosyaları
                  oluşturun.
                </p>
              </div>

              {/* Research Inquiry Form */}
              <form
                onSubmit={handleSubmit}
                className="mt-8 bg-white border border-stone-200/90 p-5 sm:p-6"
              >
                <label
                  htmlFor="research-query"
                  className="block text-xs font-medium text-stone-600 mb-2"
                >
                  Araştırma Sorusu veya Konusu
                </label>
                <textarea
                  ref={inputRef}
                  id="research-query"
                  rows={3}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                      e.preventDefault();
                      runResearch({ q: query, selectedLens: lens, selectedEra: era });
                    }
                  }}
                  placeholder="Örn: Abbasi döneminde Beytü'l-Hikme'de tercüme hareketi nasıl örgütlendi ve hangi bilim dalları gelişti?"
                  className="w-full resize-none bg-[#FAF9F6] border border-stone-200 px-3.5 py-3 text-[15px] text-[#1A1918] placeholder:text-stone-400 focus:border-[#1B3B6F] focus:bg-white transition-colors"
                />

                {/* Lens Segmented Control */}
                <div className="mt-4">
                  <span className="block text-xs text-stone-500 mb-2">İnceleme Yaklaşımı</span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 bg-[#F3F1EC] border border-stone-200/80">
                    {LENS_OPTIONS.map((opt) => {
                      const active = lens === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setLens(opt.id)}
                          title={opt.hint}
                          className={`px-2.5 py-2 text-xs font-medium transition-colors whitespace-nowrap truncate cursor-pointer ${
                            active
                              ? "bg-white text-[#1B3B6F] shadow-xs border border-stone-200/80"
                              : "text-stone-600 hover:text-[#1A1918]"
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Era Select + Grounding Toggle + Submit */}
                <div className="mt-4 pt-4 border-t border-stone-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-4">
                    <div className="flex items-center gap-2">
                      <label htmlFor="era-select" className="text-xs text-stone-500 shrink-0">
                        Dönem:
                      </label>
                      <select
                        id="era-select"
                        value={era}
                        onChange={(e) => setEra(e.target.value)}
                        className="text-xs font-medium text-[#1A1918] bg-[#FAF9F6] border border-stone-200 px-2.5 py-1.5 focus:border-[#1B3B6F] cursor-pointer"
                      >
                        <option value="all">Tüm Dönemler</option>
                        {ERAS.map((item) => (
                          <option key={item.id} value={item.id}>
                            {item.name} ({item.spanMiladi})
                          </option>
                        ))}
                      </select>
                    </div>

                    <label className="inline-flex items-center gap-2 text-xs text-stone-600 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={useWebGrounding}
                        onChange={(e) => setUseWebGrounding(e.target.checked)}
                        className="accent-[#1B3B6F] w-3.5 h-3.5"
                      />
                      <span>Güncel web kaynaklarıyla doğrula</span>
                    </label>
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#1B3B6F] hover:bg-[#152E58] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>İnceleniyor...</span>
                      </>
                    ) : (
                      <>
                        <Search className="w-4 h-4" />
                        <span>Araştır</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Primary TDV İslâm Ansiklopedisi Attribution Strip */}
                <div className="mt-3 pt-3 border-t border-stone-200/60 flex flex-wrap items-center justify-between gap-2 text-[11px] text-stone-500">
                  <span>
                    Birincil başvuru kaynağı:{" "}
                    <a
                      href="https://islamansiklopedisi.org.tr/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#1B3B6F] hover:underline underline-offset-2 font-medium"
                    >
                      TDV İslâm Ansiklopedisi (islamansiklopedisi.org.tr)
                    </a>{" "}
                    her araştırmada otomatik olarak taranır.
                  </span>
                </div>

                {error && (
                  <div
                    role="alert"
                    className="mt-4 p-3.5 bg-red-50/70 border border-red-200 text-xs text-red-900 leading-relaxed"
                  >
                    {error}
                  </div>
                )}
              </form>
            </div>

            {/* Right Column: Museum-Grade Hero Archival Photograph */}
            <div className="lg:col-span-5 flex flex-col">
              <div className="relative flex-1 min-h-[280px] lg:min-h-0 overflow-hidden bg-[#ECE9E2] border border-stone-200/90">
                <img
                  src={ARCHIVE_IMAGES.heroManuscript}
                  alt="Lapis tezhipli klasik elyazması tarih nüshası ve pirinç usturlap"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <p className="mt-2.5 text-xs font-serif italic text-stone-500 flex items-center justify-between gap-4">
                <span>
                  <span className="not-italic font-mono text-[11px] text-stone-600 mr-1.5">
                    LEVHA 01
                  </span>
                  Klasik yazma tarih nüshası ve astronomik usturlap çalışma masası.
                </span>
              </p>
            </div>
          </div>

          {/* Operational Archival Ribbon — Full-width 4-column strip below the hero split */}
          <div className="mt-10 pt-6 border-t border-stone-200/90 grid grid-cols-2 lg:grid-cols-4 gap-6">
            <button
              type="button"
              onClick={() => onNavigateSection("chronology")}
              className="text-left group cursor-pointer"
            >
              <p className="font-mono text-xs text-stone-500 tabular-nums">610 – 1924 · 20 Kırılma</p>
              <p className="font-serif text-lg font-semibold text-[#1A1918] group-hover:text-[#1B3B6F] transition-colors mt-0.5">
                Hicrî & Miladî Kronoloji
              </p>
            </button>
            <button
              type="button"
              onClick={() => onNavigateSection("dynasties")}
              className="text-left group cursor-pointer"
            >
              <p className="font-mono text-xs text-stone-500 tabular-nums">10 Devlet · 10 Merkez</p>
              <p className="font-serif text-lg font-semibold text-[#1A1918] group-hover:text-[#1B3B6F] transition-colors mt-0.5">
                Hanedan ve Coğrafya Atlası
              </p>
            </button>
            <button
              type="button"
              onClick={() => onNavigateSection("scholars")}
              className="text-left group cursor-pointer"
            >
              <p className="font-mono text-xs text-stone-500 tabular-nums">
                {SCHOLARS.length} Kurucu İsim
              </p>
              <p className="font-serif text-lg font-semibold text-[#1A1918] group-hover:text-[#1B3B6F] transition-colors mt-0.5">
                Alimler ve Ana Kaynaklar
              </p>
            </button>
            <button
              type="button"
              onClick={() => onNavigateSection("notebook")}
              className="text-left group cursor-pointer"
            >
              <p className="font-mono text-xs text-stone-500">Yerel Arşiv · PDF & Markdown Dışa Aktarım</p>
              <p className="font-serif text-lg font-semibold text-[#1A1918] group-hover:text-[#1B3B6F] transition-colors mt-0.5">
                Kişisel Araştırma Defteri
              </p>
            </button>
          </div>

          {/* Compact Hijri ↔ Miladi Date Converter Utility */}
          <HijriMiladiConverter
            onResearchDate={(dateQuery) => {
              setQuery(dateQuery);
              setEra("all");
              setLens("chronology");
              runResearch({
                q: dateQuery,
                selectedLens: "chronology",
                selectedEra: "all",
              });
            }}
          />
        </div>
      </section>

      {/* Active Research Dossier — Pattern D: Asymmetric Reading Canvas (70% Main Essay / 30% Margin Rail) */}
      <div ref={reportTopRef} className="scroll-mt-20">
        {isLoading && (
          <section className="max-w-[1320px] mx-auto px-5 sm:px-8 py-14 border-b border-stone-200/80">
            <div className="max-w-2xl">
              <p className="font-mono text-xs text-[#1B3B6F] tracking-wider mb-3">
                DOSYA HAZIRLANIYOR
              </p>
              <h2 className="font-serif text-3xl text-[#1A1918] mb-3">
                TDV İslâm Ansiklopedisi ve klasik kaynaklar taranıyor...
              </h2>
              <p className="text-sm text-stone-600 leading-relaxed mb-6">
                islamansiklopedisi.org.tr maddeleri, Hicrî–Miladî kronoloji ve ilgili birincil tarih
                kaynakları derlenmektedir.
              </p>
              <div className="space-y-3 animate-pulse">
                <div className="h-3.5 bg-stone-200/90 w-full" />
                <div className="h-3.5 bg-stone-200/80 w-11/12" />
                <div className="h-3.5 bg-stone-200/70 w-4/5" />
                <div className="h-3.5 bg-stone-200/60 w-2/3" />
              </div>
            </div>
          </section>
        )}

        {!isLoading && activeReport && (
          <section
            className={`border-b ${activePaper.dividerClass} ${activePaper.surfaceClass} transition-colors duration-200`}
          >
            <article className="max-w-[1320px] mx-auto px-5 sm:px-8 py-10 lg:py-14">
              {/* Historical Paper Texture & Font Style Reading Theme Bar */}
              <div className="mb-8">
                <ReadingThemeBar
                  theme={readingTheme}
                  onChange={handleThemeChange}
                  reportEra={activeReport.era}
                  reportPeriodLabel={activeReport.meta.periodLabel}
                  reportTitle={activeReport.meta.title}
                />
              </div>

              {/* Editorial Dossier Header */}
              <header
                className={`pb-8 border-b ${activePaper.dividerClass} flex flex-col lg:flex-row lg:items-end justify-between gap-6`}
              >
                <div className="max-w-3xl">
                  <div
                    className={`flex flex-wrap items-center gap-2 text-xs font-mono mb-3 ${activePaper.mutedClass}`}
                  >
                    <span>ARAŞTIRMA DOSYASI</span>
                    <span aria-hidden="true">·</span>
                    <span>{activeReport.meta.periodLabel || "İslam Tarihi"}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {LENS_OPTIONS.find((l) => l.id === activeReport.lens)?.label ||
                        "Genel İnceleme"}
                    </span>
                  </div>
                  <h2
                    className={`${activeFont.headingFontClass} text-3xl sm:text-4xl lg:text-[42px] font-semibold leading-[1.14] ${activePaper.headingClass}`}
                  >
                    {activeReport.meta.title}
                  </h2>
                  {activeReport.meta.subtitle && (
                    <p
                      className={`mt-3 ${activeFont.bodyFontClass} text-base leading-relaxed ${activePaper.mutedClass}`}
                    >
                      {activeReport.meta.subtitle}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setFocusedReadingOpen(true)}
                    className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${activePaper.btnNeutralClass}`}
                  >
                    <BookOpen className={`w-4 h-4 ${activePaper.accentClass}`} />
                    <span>
                      Odaklanmış Okuma
                      {activeMarginNoteCount > 0 ? ` (${activeMarginNoteCount})` : ""}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onSaveReport(activeReport)}
                    className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isSaved ? activePaper.btnActiveClass : activePaper.btnNeutralClass
                    }`}
                  >
                    {isSaved ? (
                      <>
                        <BookmarkCheck className="w-4 h-4" />
                        <span>Deftere Kaydedildi</span>
                      </>
                    ) : (
                      <>
                        <Bookmark className="w-4 h-4" />
                        <span>Deftere Kaydet</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveReport(null);
                      inputRef.current?.focus();
                    }}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${activePaper.btnNeutralClass}`}
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Temizle</span>
                  </button>
                </div>
              </header>

              {/* Asymmetric 70/30 Reading Canvas */}
              <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-12">
                {/* 70% Main Scholarly Narrative */}
                <div className="lg:col-span-8">
                  {activeReport.meta.pullQuote && (
                    <blockquote
                      className={`mb-8 py-6 border-y ${activePaper.dividerClass} ${activeFont.quoteFontClass} italic text-2xl sm:text-[26px] leading-snug ${activePaper.quoteClass}`}
                    >
                      “{activeReport.meta.pullQuote}”
                    </blockquote>
                  )}

                  <MarkdownProse
                    content={activeReport.markdown}
                    dropCapFirstParagraph
                    readingTheme={readingTheme}
                  />

                  {/* Follow-Up Research Desk */}
                  <div className={`mt-12 pt-8 border-t ${activePaper.dividerClass}`}>
                    <h3
                      className={`${activeFont.headingFontClass} text-2xl font-semibold mb-2 ${activePaper.headingClass}`}
                    >
                      Bu Dosya Üzerinden Derinleştirin
                    </h3>
                    <p className={`text-sm mb-4 ${activePaper.mutedClass}`}>
                      Önerilen akademik takip sorularından birini seçebilir veya kendi sorunuzu
                      yöneltebilirsiniz.
                    </p>

                    {activeReport.meta.followUpQuestions &&
                      activeReport.meta.followUpQuestions.length > 0 && (
                        <div
                          className={`divide-y ${activePaper.dividerClass} border-y ${activePaper.dividerClass} mb-5`}
                        >
                          {activeReport.meta.followUpQuestions.map((fq, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => {
                                setQuery(fq);
                                runResearch({
                                  q: fq,
                                  selectedLens: lens,
                                  selectedEra: era,
                                  followUpContext: `Önceki başlık: ${activeReport.meta.title}`,
                                });
                              }}
                              className="w-full py-3.5 text-left flex items-center justify-between gap-4 group cursor-pointer"
                            >
                              <span
                                className={`text-sm transition-colors ${activePaper.bodyClass} group-hover:underline underline-offset-2`}
                              >
                                <span
                                  className={`font-mono text-xs mr-2.5 tabular-nums ${activePaper.mutedClass}`}
                                >
                                  0{idx + 1}.
                                </span>
                                {fq}
                              </span>
                              <ArrowRight
                                className={`w-4 h-4 shrink-0 transition-transform group-hover:translate-x-0.5 ${activePaper.accentClass}`}
                              />
                            </button>
                          ))}
                        </div>
                      )}

                    <form
                      onSubmit={handleFollowUpSubmit}
                      className="flex flex-col sm:flex-row gap-2.5"
                    >
                      <input
                        type="text"
                        value={followUpInput}
                        onChange={(e) => setFollowUpInput(e.target.value)}
                        placeholder="Bu konuyla ilgili ek bir soru sorun..."
                        className={`flex-1 border px-3.5 py-2.5 text-sm ${activePaper.inputClass}`}
                      />
                      <button
                        type="submit"
                        disabled={isLoading || !followUpInput.trim()}
                        className={`px-5 py-2.5 text-xs font-medium disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${activePaper.btnPrimaryClass}`}
                      >
                        Takip Sorusu Sor
                      </button>
                    </form>
                  </div>
                </div>

                {/* 30% Archival Margin Sidebar */}
                <aside
                  className={`lg:col-span-4 space-y-8 lg:pl-8 lg:border-l ${activePaper.dividerClass}`}
                >
                  {/* TDV İslâm Ansiklopedisi Direct Grounded Articles */}
                  {((activeReport.tdvSources && activeReport.tdvSources.length > 0) ||
                    activeReport.tdvSearchUrl) && (
                    <section>
                      <h3
                        className={`font-mono text-xs tracking-wider uppercase mb-3 ${activePaper.accentClass}`}
                      >
                        TDV İslâm Ansiklopedisi Maddeleri
                      </h3>
                      {activeReport.tdvSources && activeReport.tdvSources.length > 0 ? (
                        <ul
                          className={`divide-y ${activePaper.dividerClass} border-t ${activePaper.dividerClass}`}
                        >
                          {activeReport.tdvSources.map((src, idx) => (
                            <li key={`${src.uri}-${idx}`} className="py-3">
                              <a
                                href={src.uri}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={`group inline-flex items-start gap-2 text-sm font-semibold transition-colors ${activePaper.headingClass}`}
                              >
                                <ExternalLink
                                  className={`w-3.5 h-3.5 mt-1 shrink-0 ${activePaper.accentClass}`}
                                />
                                <span className="underline underline-offset-2 decoration-current/30 group-hover:decoration-current">
                                  {src.title}
                                </span>
                              </a>
                              {src.description && (
                                <p
                                  className={`text-xs mt-1 leading-relaxed ${activePaper.mutedClass}`}
                                >
                                  {src.description}
                                </p>
                              )}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p
                          className={`text-xs leading-relaxed border-t pt-3 ${activePaper.dividerClass} ${activePaper.mutedClass}`}
                        >
                          Bu konu TDV İslâm Ansiklopedisi terminolojisi esas alınarak incelenmiştir.
                        </p>
                      )}
                      {activeReport.tdvSearchUrl && (
                        <a
                          href={activeReport.tdvSearchUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`mt-3 inline-flex items-center gap-1.5 text-xs font-medium hover:underline underline-offset-2 ${activePaper.accentClass}`}
                        >
                          <span>islamansiklopedisi.org.tr üzerinde ara</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </section>
                  )}

                  {/* Key Dates */}
                  {activeReport.meta.keyDates && activeReport.meta.keyDates.length > 0 && (
                    <section>
                      <h3
                        className={`font-mono text-xs tracking-wider uppercase mb-4 ${activePaper.mutedClass}`}
                      >
                        Önemli Tarihler
                      </h3>
                      <dl
                        className={`divide-y ${activePaper.dividerClass} border-t ${activePaper.dividerClass}`}
                      >
                        {activeReport.meta.keyDates.map((d, i) => (
                          <div key={i} className="py-3">
                            <dt
                              className={`font-mono text-xs tabular-nums ${activePaper.accentClass}`}
                            >
                              {d.hijri} <span className="opacity-50">/</span> M. {d.miladi}
                            </dt>
                            <dd
                              className={`text-sm mt-1 leading-snug ${activePaper.bodyClass}`}
                            >
                              {d.label}
                            </dd>
                          </div>
                        ))}
                      </dl>
                    </section>
                  )}

                  {/* Classical Primary Sources */}
                  {activeReport.meta.classicalSources &&
                    activeReport.meta.classicalSources.length > 0 && (
                      <section>
                        <h3
                          className={`font-mono text-xs tracking-wider uppercase mb-4 ${activePaper.mutedClass}`}
                        >
                          Klasik ve Akademik Kaynaklar
                        </h3>
                        <ul
                          className={`divide-y ${activePaper.dividerClass} border-t ${activePaper.dividerClass}`}
                        >
                          {activeReport.meta.classicalSources.map((src, i) => (
                            <li key={i} className="py-3">
                              <p className={`text-sm font-semibold ${activePaper.headingClass}`}>
                                {src.author}
                              </p>
                              <p
                                className={`${activeFont.quoteFontClass} italic text-[15px] mt-0.5 ${activePaper.bodyClass}`}
                              >
                                {src.work}
                              </p>
                              {src.note && (
                                <p
                                  className={`text-xs mt-1 leading-relaxed ${activePaper.mutedClass}`}
                                >
                                  {src.note}
                                </p>
                              )}
                            </li>
                          ))}
                        </ul>
                      </section>
                    )}

                  {/* Key Historical Figures */}
                  {activeReport.meta.keyFigures && activeReport.meta.keyFigures.length > 0 && (
                    <section>
                      <h3
                        className={`font-mono text-xs tracking-wider uppercase mb-3 ${activePaper.mutedClass}`}
                      >
                        Öne Çıkan Şahsiyetler
                      </h3>
                      <p className={`text-sm leading-relaxed ${activePaper.bodyClass}`}>
                        {activeReport.meta.keyFigures.join(" · ")}
                      </p>
                    </section>
                  )}

                  {/* Grounding Web Citations */}
                  {activeReport.webSources.length > 0 && (
                    <section>
                      <h3
                        className={`font-mono text-xs tracking-wider uppercase mb-4 ${activePaper.mutedClass}`}
                      >
                        Doğrulanan Web Kaynakları
                      </h3>
                      <ul className="space-y-2.5">
                        {activeReport.webSources.map((ws, i) => (
                          <li key={i}>
                            <a
                              href={ws.uri}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={`group inline-flex items-start gap-2 text-xs transition-colors leading-relaxed ${activePaper.mutedClass}`}
                            >
                              <ExternalLink
                                className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${activePaper.accentClass}`}
                              />
                              <span className="underline underline-offset-2 decoration-current/30 group-hover:decoration-current">
                                {ws.title}
                              </span>
                            </a>
                          </li>
                        ))}
                      </ul>
                    </section>
                  )}
                </aside>
              </div>
            </article>
          </section>
        )}
      </div>

      {/* Curated Starter Inquiries & Archival Exhibition Section */}
      <section className="max-w-[1320px] mx-auto px-5 sm:px-8 py-14 lg:py-16">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-stone-200">
          <div>
            <p className="font-mono text-xs text-stone-500 tracking-wider mb-1.5">
              SEÇKİN ARAŞTIRMA BAŞLIKLARI
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1A1918]">
              Örnek İnceleme Dosyaları
            </h2>
          </div>
          <p className="text-sm text-stone-600 max-w-md">
            Doğrudan bir başlık seçerek Hicrî–Miladî kronoloji ve klasik kaynak analizini anında
            oluşturabilirsiniz.
          </p>
        </div>

        {/* 3-Tier Editorial Front-Page Layout */}
        <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Curated Prompts Index */}
          <div className="lg:col-span-7 divide-y divide-stone-200 border-b border-stone-200">
            {CURATED_PROMPTS.map((item, idx) => (
              <button
                key={item.title}
                type="button"
                onClick={() => {
                  setQuery(item.query);
                  setEra(item.era);
                  setLens(item.lens);
                  runResearch({
                    q: item.query,
                    selectedLens: item.lens,
                    selectedEra: item.era,
                  });
                }}
                className="w-full py-5 text-left group flex items-start justify-between gap-6 cursor-pointer"
              >
                <div>
                  <p className="text-xs text-stone-500 font-mono mb-1.5 tabular-nums">
                    0{idx + 1} · {item.tag}
                  </p>
                  <h3 className="font-serif text-2xl font-semibold text-[#1A1918] group-hover:text-[#1B3B6F] transition-colors">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-sm text-stone-600 leading-relaxed max-w-xl">
                    {item.query}
                  </p>
                </div>
                <ArrowRight className="w-5 h-5 text-stone-400 group-hover:text-[#1B3B6F] shrink-0 mt-6 transition-transform group-hover:translate-x-1" />
              </button>
            ))}
          </div>

          {/* Curated Visual Plates & Recent Session History */}
          <div className="lg:col-span-5 space-y-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-7">
              <ResilientImage
                src={ARCHIVE_IMAGES.baghdadCourtyard}
                alt="Klasik medrese avlusu ve elyazması kütüphanesi"
                figureNumber="LEVHA 02"
                caption="Klasik İslam medrese mimarisinde avlu, revak ve kütüphane ilişkisi — Bağdat'tan Nişabur'a uzanan eğitim vakfı geleneği."
                aspectClass="aspect-[4/3]"
              />
              <ResilientImage
                src={ARCHIVE_IMAGES.andalusArches}
                alt="Endülüs taş kemerleri ve avlu sütunları"
                figureNumber="LEVHA 03"
                caption="Endülüs mimarisinde kemer ritmi ve ışık kullanımı — 10. yüzyıl Kurtuba ve Mağrib medeniyet mirası."
                aspectClass="aspect-[4/3]"
              />
            </div>

            {history.length > 0 && (
              <div className="pt-6 border-t border-stone-200">
                <h3 className="font-mono text-xs tracking-wider text-stone-500 uppercase mb-3">
                  Bu Oturumdaki Araştırmalarınız
                </h3>
                <ul className="divide-y divide-stone-200/80">
                  {history.map((rep) => (
                    <li key={rep.id} className="py-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveReport(rep);
                          reportTopRef.current?.scrollIntoView({ behavior: "smooth" });
                        }}
                        className="text-left text-sm font-medium text-stone-700 hover:text-[#1B3B6F] transition-colors cursor-pointer"
                      >
                        {rep.meta.title}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </section>
      {/* Focused Classical Manuscript Reading & Margin Notes Overlay */}
      {focusedReadingOpen && activeReport && (
        <FocusedManuscriptReader
          report={activeReport}
          isSaved={isSaved}
          readingTheme={readingTheme}
          onChangeTheme={handleThemeChange}
          onClose={() => setFocusedReadingOpen(false)}
          onSaveWithNotes={onSaveReportWithNotes}
          onNotesCountChange={setActiveMarginNoteCount}
        />
      )}
    </div>
  );
}

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  ChevronDown,
  Copy,
  Download,
  FileCode2,
  FileText,
  Loader2,
  Plus,
  Trash2,
} from "lucide-react";
import type { NotebookEntry, ResearchLens } from "../types/research";
import {
  exportEntriesToMarkdown,
  exportEntriesToPdf,
  NOTEBOOK_KIND_LABELS,
} from "../utils/notebookExport";

interface NotebookViewProps {
  entries: NotebookEntry[];
  onAddCustomNote: (note: {
    title: string;
    periodLabel: string;
    content: string;
    source: string;
  }) => void;
  onUpdateAnnotation: (id: string, annotation: string) => void;
  onDeleteEntry: (id: string) => void;
  onLaunchResearch: (query: string, era?: string, lens?: ResearchLens) => void;
}

const KIND_LABELS = NOTEBOOK_KIND_LABELS;

export function NotebookView({
  entries,
  onAddCustomNote,
  onUpdateAnnotation,
  onDeleteEntry,
  onLaunchResearch,
}: NotebookViewProps) {
  const [filterKind, setFilterKind] = useState<"all" | NotebookEntry["kind"]>("all");
  const [showNewForm, setShowNewForm] = useState(false);
  const [title, setTitle] = useState("");
  const [periodLabel, setPeriodLabel] = useState("");
  const [content, setContent] = useState("");
  const [source, setSource] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [exportScope, setExportScope] = useState<"all" | "filtered">("all");
  const [entryMenuId, setEntryMenuId] = useState<string | null>(null);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [exportingEntryId, setExportingEntryId] = useState<string | null>(null);
  const [exportFeedback, setExportFeedback] = useState<{
    kind: "success" | "error";
    message: string;
  } | null>(null);

  const headerExportRef = useRef<HTMLDivElement>(null);

  const filteredEntries = useMemo(() => {
    if (filterKind === "all") return entries;
    return entries.filter((e) => e.kind === filterKind);
  }, [entries, filterKind]);

  const hasDistinctFilter =
    filterKind !== "all" && filteredEntries.length !== entries.length;

  const targetEntries =
    hasDistinctFilter && exportScope === "filtered" ? filteredEntries : entries;

  useEffect(() => {
    if (!hasDistinctFilter) {
      setExportScope("all");
    }
  }, [hasDistinctFilter]);

  useEffect(() => {
    if (!exportMenuOpen && !entryMenuId) return;

    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        exportMenuOpen &&
        headerExportRef.current &&
        target &&
        !headerExportRef.current.contains(target)
      ) {
        setExportMenuOpen(false);
      }
      if (entryMenuId && target && !target.closest("[data-entry-export-menu]")) {
        setEntryMenuId(null);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setExportMenuOpen(false);
        setEntryMenuId(null);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [exportMenuOpen, entryMenuId]);

  const showFeedback = (kind: "success" | "error", message: string) => {
    setExportFeedback({ kind, message });
    window.setTimeout(() => {
      setExportFeedback((prev) => (prev?.message === message ? null : prev));
    }, 3200);
  };

  const handleCreateNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    onAddCustomNote({
      title: title.trim(),
      periodLabel: periodLabel.trim() || "Genel İslam Tarihi",
      content: content.trim(),
      source: source.trim(),
    });
    setTitle("");
    setPeriodLabel("");
    setContent("");
    setSource("");
    setShowNewForm(false);
  };

  const handleCopyCitation = async (entry: NotebookEntry) => {
    const sourceLine =
      entry.sources.length > 0 ? ` Kaynaklar: ${entry.sources.join("; ")}.` : "";
    const citation = `${entry.title} (${entry.periodLabel}). Mizanü't-Tarih Araştırma Arşivi.${sourceLine}`;
    try {
      await navigator.clipboard.writeText(citation);
      setCopiedId(entry.id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  const handleExportMarkdownBulk = () => {
    if (targetEntries.length === 0) return;
    const scopeLabel =
      hasDistinctFilter && exportScope === "filtered"
        ? KIND_LABELS[filterKind]
        : undefined;
    exportEntriesToMarkdown(targetEntries, { scopeLabel });
    setExportMenuOpen(false);
    showFeedback(
      "success",
      `${targetEntries.length} kayıt Markdown (.md) dosyası olarak indirildi.`
    );
  };

  const handleExportPdfBulk = async () => {
    if (targetEntries.length === 0 || isExportingPdf) return;
    setIsExportingPdf(true);
    try {
      const scopeLabel =
        hasDistinctFilter && exportScope === "filtered"
          ? KIND_LABELS[filterKind]
          : undefined;
      await exportEntriesToPdf(targetEntries, { scopeLabel });
      setExportMenuOpen(false);
      showFeedback(
        "success",
        `${targetEntries.length} kayıt PDF (.pdf) belgesi olarak indirildi.`
      );
    } catch {
      showFeedback(
        "error",
        "PDF oluşturulurken bir sorun oluştu. Lütfen tekrar deneyin."
      );
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleExportSingleEntry = async (
    entry: NotebookEntry,
    format: "pdf" | "md"
  ) => {
    if (format === "md") {
      exportEntriesToMarkdown([entry]);
      setEntryMenuId(null);
      showFeedback("success", `"${entry.title}" Markdown (.md) olarak indirildi.`);
      return;
    }
    if (exportingEntryId) return;
    setExportingEntryId(entry.id);
    try {
      await exportEntriesToPdf([entry]);
      setEntryMenuId(null);
      showFeedback("success", `"${entry.title}" PDF (.pdf) olarak indirildi.`);
    } catch {
      showFeedback(
        "error",
        "PDF oluşturulurken bir sorun oluştu. Lütfen tekrar deneyin."
      );
    } finally {
      setExportingEntryId(null);
    }
  };

  return (
    <div className="max-w-[1320px] mx-auto px-5 sm:px-8 py-10 lg:py-14">
      <header className="pb-8 border-b border-stone-200 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div>
          <p className="font-mono text-xs text-stone-500 tracking-wider mb-2">
            KİŞİSEL ARAŞTIRMA ARŞİVİ · TARAYICIDA SAKLANIR
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl font-semibold text-[#1A1918]">
            Araştırma Defterim
          </h1>
          <p className="mt-3 text-[15.5px] text-stone-600 max-w-2xl leading-relaxed">
            Kaydettiğiniz araştırma dosyalarını, kronoloji kayıtlarını ve alim profillerini
            derleyin; kendi dipnotlarınızı ekleyin ve PDF veya Markdown dosyası olarak cihazınıza
            indirin.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setShowNewForm((v) => !v)}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#1B3B6F] hover:bg-[#152E58] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{showNewForm ? "Formu Kapat" : "Yeni Not Ekle"}</span>
          </button>

          {/* Export Dropdown Menu */}
          <div ref={headerExportRef} className="relative">
            <button
              type="button"
              onClick={() => setExportMenuOpen((v) => !v)}
              disabled={entries.length === 0 || isExportingPdf}
              aria-expanded={exportMenuOpen}
              aria-haspopup="menu"
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#1A1918] bg-white border border-stone-300 hover:border-[#1B3B6F] hover:text-[#1B3B6F] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isExportingPdf ? (
                <Loader2 className="w-4 h-4 animate-spin text-[#1B3B6F]" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              <span>{isExportingPdf ? "PDF Hazırlanıyor..." : "Dışa Aktar"}</span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-stone-500 transition-transform ${
                  exportMenuOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {exportMenuOpen && entries.length > 0 && (
              <div
                role="menu"
                className="absolute right-0 mt-2 w-72 bg-white border border-stone-200 shadow-lg z-30 p-3 space-y-2.5"
              >
                <div className="pb-2 border-b border-stone-200/80">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-stone-500">
                    Dışa Aktarım Biçimi
                  </p>
                  {hasDistinctFilter ? (
                    <div className="mt-2 grid grid-cols-2 gap-1 p-0.5 bg-[#F3F1EC] border border-stone-200/80">
                      <button
                        type="button"
                        onClick={() => setExportScope("all")}
                        className={`px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer truncate ${
                          exportScope === "all"
                            ? "bg-white text-[#1B3B6F] border border-stone-200/80"
                            : "text-stone-600 hover:text-[#1A1918]"
                        }`}
                      >
                        Tümü ({entries.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setExportScope("filtered")}
                        disabled={filteredEntries.length === 0}
                        className={`px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer disabled:opacity-40 truncate ${
                          exportScope === "filtered"
                            ? "bg-white text-[#1B3B6F] border border-stone-200/80"
                            : "text-stone-600 hover:text-[#1A1918]"
                        }`}
                      >
                        Filtreli ({filteredEntries.length})
                      </button>
                    </div>
                  ) : (
                    <p className="mt-1 text-xs text-stone-600 tabular-nums">
                      Defterdeki {entries.length} kayıt indirilecek
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  role="menuitem"
                  onClick={handleExportPdfBulk}
                  disabled={targetEntries.length === 0 || isExportingPdf}
                  className="w-full text-left flex items-start gap-3 p-2.5 bg-[#FAF9F6] hover:bg-[#F3F5F9] border border-stone-200/80 hover:border-[#1B3B6F]/40 disabled:opacity-40 transition-colors cursor-pointer"
                >
                  {isExportingPdf ? (
                    <Loader2 className="w-4 h-4 text-[#1B3B6F] animate-spin shrink-0 mt-0.5" />
                  ) : (
                    <FileText className="w-4 h-4 text-[#9A6324] shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#1A1918]">
                      PDF Belgesi (.pdf)
                    </p>
                    <p className="text-[11px] text-stone-500 leading-snug mt-0.5">
                      Sayfa numaralı, dipnotlu ve arşiv düzeninde PDF indir
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={handleExportMarkdownBulk}
                  disabled={targetEntries.length === 0}
                  className="w-full text-left flex items-start gap-3 p-2.5 bg-[#FAF9F6] hover:bg-[#F3F5F9] border border-stone-200/80 hover:border-[#1B3B6F]/40 disabled:opacity-40 transition-colors cursor-pointer"
                >
                  <FileCode2 className="w-4 h-4 text-[#1B3B6F] shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#1A1918]">
                      Markdown Dosyası (.md)
                    </p>
                    <p className="text-[11px] text-stone-500 leading-snug mt-0.5">
                      Düz metin, Obsidian ve not uygulamalarıyla uyumlu
                    </p>
                  </div>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {exportFeedback && (
        <div
          role="status"
          className={`mt-5 px-4 py-2.5 border text-xs flex items-center justify-between gap-3 ${
            exportFeedback.kind === "success"
              ? "bg-[#F3F5F9] border-[#1B3B6F]/25 text-[#1B3B6F]"
              : "bg-red-50/80 border-red-200 text-red-900"
          }`}
        >
          <span>{exportFeedback.message}</span>
        </div>
      )}

      {/* New Custom Note Form */}
      {showNewForm && (
        <form
          onSubmit={handleCreateNote}
          className="mt-8 bg-white border border-stone-200 p-6 max-w-3xl space-y-4"
        >
          <h2 className="font-serif text-2xl font-semibold text-[#1A1918]">
            Yeni Arşiv Notu Oluştur
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="note-title" className="block text-xs text-stone-600 mb-1">
                Not Başlığı
              </label>
              <input
                id="note-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Örn: Semerkand Kâğıt Üretimi Üzerine"
                className="w-full bg-[#FAF9F6] border border-stone-300 px-3 py-2 text-sm text-[#1A1918] focus:border-[#1B3B6F]"
              />
            </div>
            <div>
              <label htmlFor="note-period" className="block text-xs text-stone-600 mb-1">
                Dönem / Tarih
              </label>
              <input
                id="note-period"
                type="text"
                value={periodLabel}
                onChange={(e) => setPeriodLabel(e.target.value)}
                placeholder="Örn: Abbasi Dönemi · 8. Yüzyıl"
                className="w-full bg-[#FAF9F6] border border-stone-300 px-3 py-2 text-sm text-[#1A1918] focus:border-[#1B3B6F]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="note-body" className="block text-xs text-stone-600 mb-1">
              Araştırma Notu
            </label>
            <textarea
              id="note-body"
              rows={4}
              required
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Okuma notlarınızı, alıntılarınızı veya karşılaştırma tespitlerinizi yazın..."
              className="w-full bg-[#FAF9F6] border border-stone-300 px-3 py-2 text-sm text-[#1A1918] focus:border-[#1B3B6F]"
            />
          </div>

          <div>
            <label htmlFor="note-source" className="block text-xs text-stone-600 mb-1">
              Kaynak / Künye (İsteğe Bağlı)
            </label>
            <input
              id="note-source"
              type="text"
              value={source}
              onChange={(e) => setSource(e.target.value)}
              placeholder="Örn: TDV İslam Ansiklopedisi, 'Kâğıt' maddesi"
              className="w-full bg-[#FAF9F6] border border-stone-300 px-3 py-2 text-sm text-[#1A1918] focus:border-[#1B3B6F]"
            />
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="submit"
              className="px-5 py-2 text-xs font-medium text-white bg-[#1B3B6F] hover:bg-[#152E58] transition-colors cursor-pointer"
            >
              Deftere Kaydet
            </button>
            <button
              type="button"
              onClick={() => setShowNewForm(false)}
              className="px-4 py-2 text-xs font-medium text-stone-600 hover:text-[#1A1918] border border-stone-200 cursor-pointer"
            >
              Vazgeç
            </button>
          </div>
        </form>
      )}

      {/* Filter Tabs */}
      <div className="mt-8 flex flex-wrap gap-1.5 p-1 bg-[#F3F1EC] border border-stone-200/80 w-fit">
        {(["all", "report", "event", "scholar", "custom"] as const).map((k) => {
          const active = filterKind === k;
          const label = k === "all" ? `Tümü (${entries.length})` : KIND_LABELS[k];
          return (
            <button
              key={k}
              type="button"
              onClick={() => setFilterKind(k)}
              className={`px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? "bg-white text-[#1B3B6F] border border-stone-200/80"
                  : "text-stone-600 hover:text-[#1A1918]"
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      {/* Entries List */}
      <div className="mt-8">
        {filteredEntries.length === 0 ? (
          <div className="bg-white border border-stone-200 p-10 text-center max-w-2xl">
            <h2 className="font-serif text-2xl font-semibold text-[#1A1918]">
              Henüz kayıtlı not bulunmuyor
            </h2>
            <p className="mt-2 text-sm text-stone-600 leading-relaxed">
              Araştırma Masası'nda oluşturduğunuz dosyaları, Kronoloji kayıtlarını veya Alim
              profillerini defterinize ekleyerek kendi akademik çalışma arşivinizi kurabilirsiniz.
            </p>
            <button
              type="button"
              onClick={() => setShowNewForm(true)}
              className="mt-5 px-4 py-2 text-xs font-medium text-white bg-[#1B3B6F] hover:bg-[#152E58] transition-colors cursor-pointer"
            >
              İlk Notunuzu Oluşturun
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {filteredEntries.map((entry) => (
              <article key={entry.id} className="bg-white border border-stone-200 p-6 sm:p-7">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-stone-200/80">
                  <div>
                    <p className="font-mono text-xs text-stone-500">
                      {KIND_LABELS[entry.kind]} · {entry.periodLabel} ·{" "}
                      {new Date(entry.savedAt).toLocaleDateString("tr-TR")}
                    </p>
                    <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1A1918] mt-1">
                      {entry.title}
                    </h2>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <div className="relative" data-entry-export-menu>
                      <button
                        type="button"
                        onClick={() =>
                          setEntryMenuId((prev) => (prev === entry.id ? null : entry.id))
                        }
                        disabled={exportingEntryId === entry.id}
                        aria-expanded={entryMenuId === entry.id}
                        aria-haspopup="menu"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs text-stone-600 hover:text-[#1B3B6F] border border-stone-200 bg-[#FAF9F6] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {exportingEntryId === entry.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-[#1B3B6F]" />
                        ) : (
                          <Download className="w-3.5 h-3.5" />
                        )}
                        <span>Dışa Aktar</span>
                        <ChevronDown className="w-3 h-3 text-stone-400" />
                      </button>

                      {entryMenuId === entry.id && (
                        <div
                          role="menu"
                          className="absolute right-0 mt-1.5 w-48 bg-white border border-stone-200 shadow-md z-20 py-1"
                        >
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => handleExportSingleEntry(entry, "pdf")}
                            disabled={exportingEntryId === entry.id}
                            className="w-full text-left flex items-center gap-2.5 px-3 py-2 text-xs text-[#1A1918] hover:bg-[#FAF9F6] hover:text-[#1B3B6F] transition-colors cursor-pointer"
                          >
                            <FileText className="w-3.5 h-3.5 text-[#9A6324] shrink-0" />
                            <span>PDF Olarak İndir (.pdf)</span>
                          </button>
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => handleExportSingleEntry(entry, "md")}
                            className="w-full text-left flex items-center gap-2.5 px-3 py-2 text-xs text-[#1A1918] hover:bg-[#FAF9F6] hover:text-[#1B3B6F] transition-colors cursor-pointer"
                          >
                            <FileCode2 className="w-3.5 h-3.5 text-[#1B3B6F] shrink-0" />
                            <span>Markdown İndir (.md)</span>
                          </button>
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleCopyCitation(entry)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs text-stone-600 hover:text-[#1B3B6F] border border-stone-200 bg-[#FAF9F6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {copiedId === entry.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#1B3B6F]" />
                          <span className="text-[#1B3B6F]">Kopyalandı</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Künye Kopyala</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteEntry(entry.id)}
                      aria-label="Kaydı sil"
                      className="p-1.5 text-stone-400 hover:text-red-700 border border-stone-200 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="mt-4 text-sm text-stone-700 leading-relaxed whitespace-pre-line max-w-3xl">
                  {entry.content.length > 900 ? `${entry.content.slice(0, 900)}...` : entry.content}
                </div>

                {entry.sources.length > 0 && (
                  <p className="mt-4 text-xs text-stone-500 font-serif italic">
                    Kaynaklar: {entry.sources.join(" · ")}
                  </p>
                )}

                <div className="mt-5 pt-4 border-t border-stone-200/70">
                  <label
                    htmlFor={`annotation-${entry.id}`}
                    className="block font-mono text-[11px] uppercase tracking-wider text-stone-500 mb-1.5"
                  >
                    Kişisel Dipnotunuz
                  </label>
                  <textarea
                    id={`annotation-${entry.id}`}
                    rows={2}
                    value={entry.userAnnotation}
                    onChange={(e) => onUpdateAnnotation(entry.id, e.target.value)}
                    placeholder="Bu kayıt hakkında kendi yorumunuzu veya sayfa referansınızı ekleyin..."
                    className="w-full bg-[#FAF9F6] border border-stone-200 px-3 py-2 text-xs text-[#1A1918] placeholder:text-stone-400 focus:border-[#1B3B6F]"
                  />

                  {entry.queryRef && (
                    <button
                      type="button"
                      onClick={() => onLaunchResearch(entry.queryRef!, "all", "general")}
                      className="mt-3 text-xs font-medium text-[#1B3B6F] hover:underline underline-offset-4 cursor-pointer"
                    >
                      Araştırma Masasında Yeniden İncele →
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

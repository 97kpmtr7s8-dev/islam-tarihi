import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  BookmarkCheck,
  BookmarkPlus,
  Check,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Feather,
  PanelRightClose,
  PanelRightOpen,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import {
  DEFAULT_READING_THEME,
  READING_FONT_LIST,
  READING_FONT_STYLES,
  READING_PAPER_LIST,
  READING_PAPER_THEMES,
  type ReadingFontSizeId,
  type ReadingThemeConfig,
} from "../data/readingThemes";
import type {
  ManuscriptMarginNote,
  MarginNoteCategory,
  ResearchReport,
} from "../types/research";

const MARGIN_NOTES_STORAGE_KEY = "mizan_ut_tarih_margin_notes_v1";

interface ParsedBlock {
  id: string;
  kind: "h2" | "h3" | "paragraph" | "ul" | "ol" | "blockquote";
  text: string;
  items?: string[];
  annotatableIndex: number | null;
  isDropCap?: boolean;
}

const CATEGORY_META: Array<{ id: MarginNoteCategory; label: string }> = [
  { id: "derkenar", label: "Derkenar" },
  { id: "kaynak", label: "Kaynak Notu" },
  { id: "mukayese", label: "Karşılaştırma" },
  { id: "soru", label: "Araştırma Sorusu" },
];

const LENS_LABELS: Record<string, string> = {
  general: "Genel İnceleme",
  sources: "Kaynak Analizi",
  comparative: "Karşılaştırmalı İnceleme",
  chronology: "Kronolojik Özet",
};

function readAllStoredMarginNotes(): Record<string, ManuscriptMarginNote[]> {
  try {
    const raw = localStorage.getItem(MARGIN_NOTES_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function getStoredMarginNoteCount(reportId: string): number {
  const map = readAllStoredMarginNotes();
  const list = map[reportId];
  return Array.isArray(list) ? list.length : 0;
}

function saveReportMarginNotes(reportId: string, notes: ManuscriptMarginNote[]) {
  try {
    const all = readAllStoredMarginNotes();
    all[reportId] = notes;
    localStorage.setItem(MARGIN_NOTES_STORAGE_KEY, JSON.stringify(all));
  } catch {
    // Gracefully ignore storage quota errors
  }
}

function stripMarkdownSyntax(text: string): string {
  return text.replace(/\*\*([^*]+)\*\*/g, "$1").replace(/\*([^*]+)\*/g, "$1").trim();
}

function makeExcerpt(text: string, maxLen = 96): string {
  const clean = stripMarkdownSyntax(text).replace(/\s+/g, " ");
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen).trimEnd()}…`;
}

function parseMarkdownToBlocks(markdown: string): ParsedBlock[] {
  const lines = markdown.split(/\r?\n/);
  const blocks: ParsedBlock[] = [];
  let paragraphBuffer: string[] = [];
  let listItems: string[] = [];
  let orderedItems: string[] = [];
  let hasDropCap = false;
  let seq = 0;
  let annotatableSeq = 0;

  const flushParagraph = () => {
    if (paragraphBuffer.length === 0) return;
    const text = paragraphBuffer.join(" ").trim();
    paragraphBuffer = [];
    if (!text) return;
    annotatableSeq += 1;
    const applyDropCap = !hasDropCap && text.length > 60;
    if (applyDropCap) hasDropCap = true;
    blocks.push({
      id: `blk-${seq++}`,
      kind: "paragraph",
      text,
      annotatableIndex: annotatableSeq,
      isDropCap: applyDropCap,
    });
  };

  const flushUnorderedList = () => {
    if (listItems.length === 0) return;
    const items = [...listItems];
    listItems = [];
    annotatableSeq += 1;
    blocks.push({
      id: `blk-${seq++}`,
      kind: "ul",
      text: items.join(" · "),
      items,
      annotatableIndex: annotatableSeq,
    });
  };

  const flushOrderedList = () => {
    if (orderedItems.length === 0) return;
    const items = [...orderedItems];
    orderedItems = [];
    annotatableSeq += 1;
    blocks.push({
      id: `blk-${seq++}`,
      kind: "ol",
      text: items.join(" · "),
      items,
      annotatableIndex: annotatableSeq,
    });
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();

    if (!line) {
      flushParagraph();
      flushUnorderedList();
      flushOrderedList();
      continue;
    }

    if (line.startsWith("### ")) {
      flushParagraph();
      flushUnorderedList();
      flushOrderedList();
      blocks.push({
        id: `blk-${seq++}`,
        kind: "h3",
        text: line.slice(4).trim(),
        annotatableIndex: null,
      });
      continue;
    }

    if (line.startsWith("## ") || line.startsWith("# ")) {
      flushParagraph();
      flushUnorderedList();
      flushOrderedList();
      blocks.push({
        id: `blk-${seq++}`,
        kind: "h2",
        text: line.replace(/^#{1,2}\s+/, "").trim(),
        annotatableIndex: null,
      });
      continue;
    }

    if (/^[-*•]\s+/.test(line)) {
      flushParagraph();
      flushOrderedList();
      listItems.push(line.replace(/^[-*•]\s+/, ""));
      continue;
    }

    if (/^\d+\.\s+/.test(line)) {
      flushParagraph();
      flushUnorderedList();
      orderedItems.push(line.replace(/^\d+\.\s+/, ""));
      continue;
    }

    if (line.startsWith("> ")) {
      flushParagraph();
      flushUnorderedList();
      flushOrderedList();
      annotatableSeq += 1;
      blocks.push({
        id: `blk-${seq++}`,
        kind: "blockquote",
        text: line.slice(2).trim(),
        annotatableIndex: annotatableSeq,
      });
      continue;
    }

    flushUnorderedList();
    flushOrderedList();
    paragraphBuffer.push(line);
  }

  flushParagraph();
  flushUnorderedList();
  flushOrderedList();

  return blocks;
}

function renderInlineManuscript(text: string, strongClass: string, emClass: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const regex = /(\*\*[^*]+\*\*|\*[^*]+\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith("**") && token.endsWith("**")) {
      nodes.push(
        <strong key={`b-${keyIdx++}`} className={strongClass}>
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith("*") && token.endsWith("*")) {
      nodes.push(
        <em key={`i-${keyIdx++}`} className={emClass}>
          {token.slice(1, -1)}
        </em>
      );
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }
  return nodes;
}

function formatNotesForNotebook(notes: ManuscriptMarginNote[]): string {
  if (notes.length === 0) return "";
  const categoryLabels: Record<MarginNoteCategory, string> = {
    derkenar: "Derkenar",
    kaynak: "Kaynak Notu",
    mukayese: "Karşılaştırma",
    soru: "Araştırma Sorusu",
  };
  return notes
    .map((n, idx) => {
      const loc =
        n.blockNumber !== null
          ? `Paragraf ${String(n.blockNumber).padStart(2, "0")}`
          : "Genel Sayfa Notu";
      const quote = n.blockExcerpt ? ` ("${n.blockExcerpt}")` : "";
      return `${idx + 1}. [${loc} · ${categoryLabels[n.category]}]${quote}\n${n.text}`;
    })
    .join("\n\n");
}

function SerlevhaOrnament({ strokeClass }: { strokeClass: string }) {
  return (
    <div className="flex items-center justify-center gap-3 my-2 select-none" aria-hidden="true">
      <div className={`h-px flex-1 max-w-[140px] ${strokeClass} opacity-45`} />
      <svg
        width="52"
        height="22"
        viewBox="0 0 52 22"
        fill="none"
        className="shrink-0"
      >
        <path
          d="M2 11H16M36 11H50"
          stroke="currentColor"
          strokeWidth="0.9"
          strokeOpacity="0.65"
        />
        <polygon
          points="26,2 33,11 26,20 19,11"
          stroke="currentColor"
          strokeWidth="1"
          fill="none"
        />
        <polygon
          points="26,5.5 30,11 26,16.5 22,11"
          stroke="currentColor"
          strokeWidth="0.8"
          strokeOpacity="0.7"
          fill="none"
        />
        <circle cx="26" cy="11" r="1.5" fill="currentColor" />
        <circle cx="15" cy="11" r="1.2" fill="currentColor" fillOpacity="0.65" />
        <circle cx="37" cy="11" r="1.2" fill="currentColor" fillOpacity="0.65" />
      </svg>
      <div className={`h-px flex-1 max-w-[140px] ${strokeClass} opacity-45`} />
    </div>
  );
}

interface FocusedManuscriptReaderProps {
  report: ResearchReport;
  isSaved: boolean;
  readingTheme?: ReadingThemeConfig;
  onChangeTheme?: (next: ReadingThemeConfig) => void;
  onClose: () => void;
  onSaveWithNotes: (report: ResearchReport, formattedNotes: string) => void;
  onNotesCountChange?: (count: number) => void;
}

export function FocusedManuscriptReader({
  report,
  isSaved,
  readingTheme: externalTheme,
  onChangeTheme,
  onClose,
  onSaveWithNotes,
  onNotesCountChange,
}: FocusedManuscriptReaderProps) {
  const [internalTheme, setInternalTheme] = useState<ReadingThemeConfig>(() => ({
    ...DEFAULT_READING_THEME,
    paper: "aharli",
    font: "divan",
  }));
  const activeTheme = externalTheme ?? internalTheme;
  const updateTheme = (next: ReadingThemeConfig) => {
    if (onChangeTheme) {
      onChangeTheme(next);
    } else {
      setInternalTheme(next);
    }
  };

  const [showMargins, setShowMargins] = useState(true);
  const [showReferences, setShowReferences] = useState(false);

  const [notes, setNotes] = useState<ManuscriptMarginNote[]>(() => {
    const all = readAllStoredMarginNotes();
    return Array.isArray(all[report.id]) ? all[report.id] : [];
  });
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null);
  const [filterBySelected, setFilterBySelected] = useState(false);
  const [draftCategory, setDraftCategory] = useState<MarginNoteCategory>("derkenar");
  const [draftText, setDraftText] = useState("");
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState("");
  const [justSynced, setJustSynced] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const composerRef = useRef<HTMLTextAreaElement>(null);
  const blockRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const blocks = useMemo(() => parseMarkdownToBlocks(report.markdown), [report.markdown]);

  const selectedBlock = useMemo(
    () => blocks.find((b) => b.id === selectedBlockId) || null,
    [blocks, selectedBlockId]
  );

  // Sync notes from storage if report changes
  useEffect(() => {
    const all = readAllStoredMarginNotes();
    const loaded = Array.isArray(all[report.id]) ? all[report.id] : [];
    setNotes(loaded);
    setSelectedBlockId(null);
    setFilterBySelected(false);
    setEditingNoteId(null);
  }, [report.id]);

  // Persist notes and inform parent
  useEffect(() => {
    saveReportMarginNotes(report.id, notes);
    onNotesCountChange?.(notes.length);
  }, [notes, report.id, onNotesCountChange]);

  // Lock background page scroll while overlay is active
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  // Keyboard Escape closes editing first, then closes Focused Reading
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (editingNoteId) {
          setEditingNoteId(null);
          return;
        }
        if (document.activeElement === composerRef.current && draftText.trim()) {
          composerRef.current?.blur();
          return;
        }
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [editingNoteId, draftText, onClose]);

  const handleScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const maxScroll = el.scrollHeight - el.clientHeight;
    if (maxScroll <= 0) {
      setScrollProgress(0);
      return;
    }
    setScrollProgress(Math.min(100, Math.max(0, (el.scrollTop / maxScroll) * 100)));
  };

  const notesByBlock = useMemo(() => {
    const map: Record<string, ManuscriptMarginNote[]> = {};
    for (const n of notes) {
      if (n.blockId) {
        if (!map[n.blockId]) map[n.blockId] = [];
        map[n.blockId].push(n);
      }
    }
    return map;
  }, [notes]);

  const visibleNotes = useMemo(() => {
    if (filterBySelected && selectedBlockId) {
      return notes.filter((n) => n.blockId === selectedBlockId);
    }
    return notes;
  }, [notes, filterBySelected, selectedBlockId]);

  const handleSelectBlockForNote = (block: ParsedBlock) => {
    setSelectedBlockId(block.id);
    if (!showMargins) {
      setShowMargins(true);
    }
    setTimeout(() => {
      composerRef.current?.focus();
    }, 60);
  };

  const handleJumpToBlock = (blockId: string | null) => {
    if (!blockId) return;
    setSelectedBlockId(blockId);
    const target = blockRefs.current[blockId];
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  };

  const handleAddNote = (e?: React.FormEvent) => {
    e?.preventDefault();
    const cleaned = draftText.trim();
    if (!cleaned) return;

    const newNote: ManuscriptMarginNote = {
      id: `hn-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      blockId: selectedBlock ? selectedBlock.id : null,
      blockNumber: selectedBlock ? selectedBlock.annotatableIndex : null,
      blockExcerpt: selectedBlock ? makeExcerpt(selectedBlock.text, 88) : "",
      category: draftCategory,
      text: cleaned,
      createdAt: new Date().toISOString(),
    };

    setNotes((prev) => [newNote, ...prev]);
    setDraftText("");
  };

  const handleStartEdit = (note: ManuscriptMarginNote) => {
    setEditingNoteId(note.id);
    setEditingText(note.text);
  };

  const handleCommitEdit = (noteId: string) => {
    const cleaned = editingText.trim();
    if (!cleaned) return;
    setNotes((prev) =>
      prev.map((item) => (item.id === noteId ? { ...item, text: cleaned } : item))
    );
    setEditingNoteId(null);
    setEditingText("");
  };

  const handleDeleteNote = (noteId: string) => {
    setNotes((prev) => prev.filter((item) => item.id !== noteId));
    if (editingNoteId === noteId) {
      setEditingNoteId(null);
    }
  };

  const handleSyncToNotebook = () => {
    const formatted = formatNotesForNotebook(notes);
    onSaveWithNotes(report, formatted);
    setJustSynced(true);
    setTimeout(() => setJustSynced(false), 2600);
  };

  // Theme tokens from unified historical paper + font theme system
  const paperTokens = READING_PAPER_THEMES[activeTheme.paper];
  const fontTokens = READING_FONT_STYLES[activeTheme.font];

  const theme = useMemo(
    () => ({
      outerBg: paperTokens.outerBackdropClass,
      barBg: paperTokens.toolbarBgClass,
      folioBg: paperTokens.surfaceClass,
      cedvelOuter: paperTokens.cedvelOuterClass,
      cedvelInner: paperTokens.cedvelInnerClass,
      ornamentColor: paperTokens.accentClass,
      ornamentRule: paperTokens.accentBgClass,
      accentText: paperTokens.accentClass,
      headingText: paperTokens.headingClass,
      bodyText: paperTokens.bodyClass,
      mutedText: paperTokens.mutedClass,
      strongText: paperTokens.strongClass,
      emText: paperTokens.emClass,
      divider: paperTokens.dividerClass,
      blockHover: paperTokens.hoverSurfaceClass,
      blockSelected: paperTokens.selectedSurfaceClass,
      marginCardBg: paperTokens.cardBgClass,
      inputBg: paperTokens.inputClass,
      btnNeutral: paperTokens.btnNeutralClass,
      btnActive: paperTokens.btnActiveClass,
      btnPrimary: paperTokens.btnPrimaryClass,
      dropCapColor: paperTokens.dropCapClass,
    }),
    [paperTokens]
  );

  const proseSizeClass = fontTokens.manuscriptScale[activeTheme.size];

  const formatNoteTime = (iso: string) => {
    try {
      return new Intl.DateTimeFormat("tr-TR", {
        hour: "2-digit",
        minute: "2-digit",
      }).format(new Date(iso));
    } catch {
      return "";
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Odaklanmış Okuma: ${report.meta.title}`}
      className={`fixed inset-0 z-50 flex flex-col ${theme.outerBg} transition-colors duration-200`}
    >
      {/* Reading Progress Hairline */}
      <div className="h-[2px] w-full bg-transparent shrink-0" aria-hidden="true">
        <svg
          className={`block w-full h-full ${theme.accentText}`}
          viewBox="0 0 100 2"
          preserveAspectRatio="none"
        >
          <rect
            x={0}
            y={0}
            width={scrollProgress}
            height={2}
            className="fill-current transition-[width] duration-150"
          />
        </svg>
      </div>

      {/* Quiet Single-Row Archival Reading Toolbar */}
      <header
        className={`sticky top-0 z-20 shrink-0 border-b ${theme.barBg} backdrop-blur-xs`}
      >
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          {/* Left: Exit + Folio Title */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onClose}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${theme.btnNeutral}`}
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Okuma Modundan Çık</span>
            </button>
            <span
              className={`hidden lg:inline-block font-serif text-base font-semibold truncate ${theme.headingText}`}
            >
              {report.meta.title}
            </span>
          </div>

          {/* Right: Paper Tone, Type Scale, Margin Toggle, Notebook Sync */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {/* Historical Paper Texture Selector */}
            <div
              className={`hidden md:inline-flex items-center border ${theme.divider} overflow-hidden`}
              role="group"
              aria-label="Kâğıt dokusu"
            >
              {READING_PAPER_LIST.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  title={`${opt.label} (${opt.eraTag})`}
                  onClick={() => updateTheme({ ...activeTheme, paper: opt.id })}
                  className={`inline-flex items-center gap-1.5 px-2 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    activeTheme.paper === opt.id
                      ? theme.btnActive
                      : `${theme.mutedText} hover:opacity-100`
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`w-2.5 h-2.5 border shrink-0 ${opt.swatchClass}`}
                  />
                  <span>{opt.shortLabel}</span>
                </button>
              ))}
            </div>

            {/* Historical Font Style Selector */}
            <div className="hidden lg:inline-flex items-center">
              <select
                aria-label="Font stili"
                value={activeTheme.font}
                onChange={(e) =>
                  updateTheme({
                    ...activeTheme,
                    font: e.target.value as ReadingThemeConfig["font"],
                  })
                }
                className={`px-2 py-1.5 text-[11px] font-medium border cursor-pointer ${theme.btnNeutral}`}
              >
                {READING_FONT_LIST.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Font Scale Selector */}
            <div
              className={`inline-flex items-center border ${theme.divider} overflow-hidden`}
              role="group"
              aria-label="Yazı boyutu"
            >
              {(
                [
                  { id: "sm", label: "A-" },
                  { id: "md", label: "A" },
                  { id: "lg", label: "A+" },
                ] as Array<{ id: ReadingFontSizeId; label: string }>
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => updateTheme({ ...activeTheme, size: opt.id })}
                  className={`px-2 py-1.5 font-mono text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    activeTheme.size === opt.id ? theme.btnActive : theme.mutedText
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {/* Toggle Margin Rail */}
            <button
              type="button"
              onClick={() => setShowMargins((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer ${theme.btnNeutral}`}
              title={showMargins ? "Kenar notlarını gizle" : "Kenar notlarını göster"}
            >
              {showMargins ? (
                <PanelRightClose className="w-3.5 h-3.5" />
              ) : (
                <PanelRightOpen className="w-3.5 h-3.5" />
              )}
              <span className="hidden md:inline">
                Hâşiye{notes.length > 0 ? ` (${notes.length})` : ""}
              </span>
            </button>

            {/* Save with Margin Notes to Notebook */}
            <button
              type="button"
              onClick={handleSyncToNotebook}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${theme.btnPrimary}`}
            >
              {justSynced ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Deftere Aktarıldı</span>
                </>
              ) : isSaved ? (
                <>
                  <BookmarkCheck className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Notları Defterde Güncelle</span>
                  <span className="sm:hidden">Güncelle</span>
                </>
              ) : (
                <>
                  <BookmarkPlus className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Notlarla Deftere Kaydet</span>
                  <span className="sm:hidden">Kaydet</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Scrollable Manuscript Workspace */}
      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto"
      >
        <div
          className={`mx-auto px-4 sm:px-8 py-7 sm:py-10 ${
            showMargins ? "max-w-[1280px]" : "max-w-[840px]"
          }`}
        >
          {/* Compact Paper & Font Strip on Smaller Screens */}
          <div className="flex lg:hidden flex-wrap items-center justify-between gap-2.5 mb-5">
            <div className={`inline-flex flex-wrap items-center border ${theme.divider}`}>
              {READING_PAPER_LIST.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => updateTheme({ ...activeTheme, paper: opt.id })}
                  className={`px-2 py-1 text-[11px] font-medium cursor-pointer ${
                    activeTheme.paper === opt.id ? theme.btnActive : theme.mutedText
                  }`}
                >
                  {opt.shortLabel}
                </button>
              ))}
            </div>
            <select
              aria-label="Font stili"
              value={activeTheme.font}
              onChange={(e) =>
                updateTheme({
                  ...activeTheme,
                  font: e.target.value as ReadingThemeConfig["font"],
                })
              }
              className={`px-2 py-1 text-[11px] font-medium border cursor-pointer ${theme.btnNeutral}`}
            >
              {READING_FONT_LIST.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label}
                </option>
              ))}
            </select>
          </div>

          <div
            className={
              showMargins
                ? "grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start"
                : "block"
            }
          >
            {/* LEFT / CENTER: CLASSICAL ILLUMINATED MANUSCRIPT FOLIO (METİN & CEDVEL) */}
            <article className={showMargins ? "lg:col-span-8" : "w-full"}>
              {/* Outer Cedvel Frame */}
              <div className={`p-1.5 sm:p-2 border ${theme.cedvelOuter} ${theme.folioBg}`}>
                {/* Inner Cedvel Hairline Frame */}
                <div
                  className={`border ${theme.cedvelInner} px-5 sm:px-10 lg:px-12 py-8 sm:py-12`}
                >
                  {/* Serlevha (Illuminated Manuscript Headpiece) */}
                  <header className={`pb-8 mb-8 border-b ${theme.divider} text-center`}>
                    <div className={theme.ornamentColor}>
                      <SerlevhaOrnament strokeClass={theme.ornamentRule} />
                    </div>

                    <p
                      className={`mt-4 font-mono text-[11px] tracking-[0.14em] uppercase ${theme.mutedText}`}
                    >
                      VARAK 01 · {report.meta.periodLabel || "İSLAM TARİHİ"} ·{" "}
                      {LENS_LABELS[report.lens] || "GENEL İNCELEME"}
                    </p>

                    <h1
                      className={`mt-4 ${fontTokens.headingFontClass} text-3xl sm:text-4xl lg:text-[44px] font-semibold leading-[1.15] tracking-tight ${theme.headingText}`}
                    >
                      {report.meta.title}
                    </h1>

                    {report.meta.subtitle && (
                      <p
                        className={`mt-3.5 ${fontTokens.quoteFontClass} italic text-lg sm:text-xl leading-relaxed max-w-2xl mx-auto ${theme.mutedText}`}
                      >
                        {report.meta.subtitle}
                      </p>
                    )}

                    <p className={`mt-5 font-mono text-[11px] ${theme.mutedText}`}>
                      {paperTokens.label} ({paperTokens.eraTag}) · {fontTokens.label} · Kenar notu
                      eklemek için bir paragrafa tıklayın
                    </p>
                  </header>

                  {/* Pull Quote (if present) */}
                  {report.meta.pullQuote && (
                    <blockquote
                      className={`mb-9 py-5 px-2 border-y ${theme.divider} text-center ${fontTokens.quoteFontClass} italic text-xl sm:text-2xl leading-relaxed ${theme.headingText}`}
                    >
                      “{report.meta.pullQuote}”
                    </blockquote>
                  )}

                  {/* Manuscript Body Blocks with Folio Numbering & Marginalia Anchors */}
                  <div className="space-y-4">
                    {blocks.map((block) => {
                      const blockNotes = notesByBlock[block.id] || [];
                      const isSelected = selectedBlockId === block.id;

                      if (block.kind === "h2") {
                        return (
                          <h2
                            key={block.id}
                            className={`${fontTokens.headingFontClass} text-2xl sm:text-[28px] font-semibold pt-7 mt-7 mb-2 border-t ${theme.divider} ${theme.headingText} tracking-tight`}
                          >
                            {renderInlineManuscript(block.text, theme.strongText, theme.emText)}
                          </h2>
                        );
                      }

                      if (block.kind === "h3") {
                        return (
                          <h3
                            key={block.id}
                            className={`${fontTokens.headingFontClass} text-xl sm:text-[22px] font-semibold mt-6 mb-1.5 ${theme.accentText}`}
                          >
                            {renderInlineManuscript(block.text, theme.strongText, theme.emText)}
                          </h3>
                        );
                      }

                      const numLabel =
                        block.annotatableIndex !== null
                          ? String(block.annotatableIndex).padStart(2, "0")
                          : "";

                      return (
                        <div
                          key={block.id}
                          ref={(el) => {
                            blockRefs.current[block.id] = el;
                          }}
                          onClick={() => handleSelectBlockForNote(block)}
                          className={`group relative -mx-3 px-3 py-2.5 border border-transparent transition-colors cursor-pointer ${
                            isSelected ? theme.blockSelected : theme.blockHover
                          }`}
                        >
                          <div className="flex items-start gap-3 sm:gap-4">
                            {/* Folio Line / Paragraph Number */}
                            <span
                              className={`font-mono text-[11px] tabular-nums pt-2 select-none shrink-0 w-6 text-right ${
                                isSelected || blockNotes.length > 0
                                  ? theme.accentText
                                  : `${theme.mutedText} opacity-65`
                              }`}
                            >
                              {numLabel}
                            </span>

                            {/* Manuscript Prose Content */}
                            <div className="flex-1 min-w-0">
                              {block.kind === "paragraph" && (
                                <p
                                  className={`${fontTokens.bodyFontClass} ${proseSizeClass} ${theme.bodyText} ${
                                    block.isDropCap
                                      ? `reading-dropcap ${theme.dropCapColor}`
                                      : ""
                                  }`}
                                >
                                  {renderInlineManuscript(
                                    block.text,
                                    theme.strongText,
                                    theme.emText
                                  )}
                                </p>
                              )}

                              {block.kind === "ul" && block.items && (
                                <ul
                                  className={`${fontTokens.bodyFontClass} ${proseSizeClass} ${theme.bodyText} space-y-2 pl-5 list-disc`}
                                >
                                  {block.items.map((item, idx) => (
                                    <li key={idx} className="pl-1">
                                      {renderInlineManuscript(item, theme.strongText, theme.emText)}
                                    </li>
                                  ))}
                                </ul>
                              )}

                              {block.kind === "ol" && block.items && (
                                <ol
                                  className={`${fontTokens.bodyFontClass} ${proseSizeClass} ${theme.bodyText} space-y-2 pl-5 list-decimal`}
                                >
                                  {block.items.map((item, idx) => (
                                    <li key={idx} className="pl-1">
                                      {renderInlineManuscript(item, theme.strongText, theme.emText)}
                                    </li>
                                  ))}
                                </ol>
                              )}

                              {block.kind === "blockquote" && (
                                <blockquote
                                  className={`py-3 border-y ${theme.divider} font-serif italic ${proseSizeClass} ${theme.headingText}`}
                                >
                                  {renderInlineManuscript(
                                    block.text,
                                    theme.strongText,
                                    theme.emText
                                  )}
                                </blockquote>
                              )}

                              {/* Inline Hâşiye Footer Affordance */}
                              <div className="mt-1.5 flex items-center justify-between gap-3">
                                {blockNotes.length > 0 ? (
                                  <span
                                    className={`inline-flex items-center gap-1.5 font-mono text-[11px] ${theme.accentText}`}
                                  >
                                    <Feather className="w-3 h-3" />
                                    <span>
                                      {blockNotes.length} kenar notu bu paragrafa bağlı
                                    </span>
                                  </span>
                                ) : (
                                  <span />
                                )}

                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleSelectBlockForNote(block);
                                  }}
                                  className={`inline-flex items-center gap-1 font-mono text-[11px] transition-opacity cursor-pointer ${
                                    isSelected
                                      ? `${theme.accentText} opacity-100`
                                      : `${theme.mutedText} opacity-0 group-hover:opacity-100 focus:opacity-100`
                                  }`}
                                >
                                  <Plus className="w-3 h-3" />
                                  <span>Hâşiye Ekle</span>
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Classical Manuscript Colophon (Hâtime) */}
                  <footer className={`mt-12 pt-8 border-t ${theme.divider} text-center`}>
                    <div className={theme.ornamentColor}>
                      <SerlevhaOrnament strokeClass={theme.ornamentRule} />
                    </div>
                    <p
                      className={`mt-3 font-serif italic text-sm ${theme.mutedText}`}
                    >
                      Mizanü't-Tarih Araştırma Nüshası · Hâtime
                    </p>
                    <p className={`mt-1 font-mono text-[11px] tabular-nums ${theme.mutedText}`}>
                      {blocks.filter((b) => b.annotatableIndex !== null).length} paragraf ·{" "}
                      {notes.length} hâşiye kaydı
                    </p>
                  </footer>
                </div>
              </div>
            </article>

            {/* RIGHT RAIL: HÂŞİYE / KENAR NOTLARI MARGIN COLUMN */}
            {showMargins && (
              <aside className="lg:col-span-4 lg:sticky lg:top-6 space-y-6">
                {/* Margin Notes Header + Composer */}
                <section className={`border p-5 ${theme.marginCardBg}`}>
                  <div className={`pb-3.5 mb-4 border-b ${theme.divider} flex items-center justify-between gap-2`}>
                    <div>
                      <p className={`font-mono text-[11px] tracking-wider uppercase ${theme.accentText}`}>
                        HÂŞİYE · KENAR NOTLARI
                      </p>
                      <p className={`text-xs mt-0.5 ${theme.mutedText}`}>
                        {notes.length === 0
                          ? "Henüz kenar notu eklenmedi"
                          : `${notes.length} not yerel olarak kaydedildi`}
                      </p>
                    </div>
                    <Feather className={`w-4 h-4 shrink-0 ${theme.accentText}`} />
                  </div>

                  {/* Selected Anchor Indicator */}
                  <div className={`mb-3 pb-3 border-b ${theme.divider}`}>
                    <div className="flex items-center justify-between gap-2">
                      <span className={`font-mono text-[11px] uppercase tracking-wider ${theme.mutedText}`}>
                        {selectedBlock && selectedBlock.annotatableIndex !== null
                          ? `Bağlı Konum: Paragraf ${String(selectedBlock.annotatableIndex).padStart(2, "0")}`
                          : "Bağlı Konum: Genel Sayfa Notu"}
                      </span>
                      {selectedBlock && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedBlockId(null);
                            setFilterBySelected(false);
                          }}
                          className={`inline-flex items-center gap-1 text-[11px] ${theme.mutedText} hover:underline cursor-pointer`}
                        >
                          <X className="w-3 h-3" />
                          <span>Genel Not</span>
                        </button>
                      )}
                    </div>
                    {selectedBlock && (
                      <p className={`mt-1.5 font-serif italic text-xs leading-relaxed ${theme.mutedText}`}>
                        “{makeExcerpt(selectedBlock.text, 110)}”
                      </p>
                    )}
                  </div>

                  {/* Note Form */}
                  <form onSubmit={handleAddNote} className="space-y-3">
                    {/* Category Selector */}
                    <div className="grid grid-cols-2 gap-1.5">
                      {CATEGORY_META.map((cat) => (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setDraftCategory(cat.id)}
                          className={`px-2 py-1.5 text-[11px] font-medium border transition-colors text-center cursor-pointer ${
                            draftCategory === cat.id ? theme.btnActive : theme.btnNeutral
                          }`}
                        >
                          {cat.label}
                        </button>
                      ))}
                    </div>

                    <textarea
                      ref={composerRef}
                      rows={4}
                      value={draftText}
                      onChange={(e) => setDraftText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                          e.preventDefault();
                          handleAddNote();
                        }
                      }}
                      placeholder={
                        selectedBlock && selectedBlock.annotatableIndex !== null
                          ? `Paragraf ${String(selectedBlock.annotatableIndex).padStart(2, "0")} için derkenar notunuzu yazın...`
                          : "Bu araştırma nüshası hakkında kenar notunuzu yazın..."
                      }
                      className={`w-full resize-none border px-3 py-2.5 text-sm leading-relaxed transition-colors ${theme.inputBg}`}
                    />

                    <div className="flex items-center justify-between gap-2">
                      <span className={`font-mono text-[10px] ${theme.mutedText}`}>
                        Ctrl + Enter ile ekle
                      </span>
                      <button
                        type="submit"
                        disabled={!draftText.trim()}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium disabled:opacity-45 transition-colors cursor-pointer ${theme.btnPrimary}`}
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Hâşiye Ekle</span>
                      </button>
                    </div>
                  </form>
                </section>

                {/* Existing Margin Notes List */}
                <section className={`border p-5 ${theme.marginCardBg}`}>
                  <div className={`pb-3 mb-3 border-b ${theme.divider} flex items-center justify-between gap-2`}>
                    <h2 className={`font-mono text-[11px] tracking-wider uppercase ${theme.mutedText}`}>
                      Kayıtlı Hâşiyeler ({visibleNotes.length})
                    </h2>
                    {selectedBlockId && (
                      <button
                        type="button"
                        onClick={() => setFilterBySelected((prev) => !prev)}
                        className={`font-mono text-[11px] underline underline-offset-2 cursor-pointer ${theme.accentText}`}
                      >
                        {filterBySelected ? "Tümünü Göster" : "Yalnızca Seçili Paragraf"}
                      </button>
                    )}
                  </div>

                  {visibleNotes.length === 0 ? (
                    <p className={`text-xs leading-relaxed py-2 ${theme.mutedText}`}>
                      {filterBySelected
                        ? "Seçili paragrafa bağlı kenar notu bulunmuyor. Yukarıdaki alandan hemen ekleyebilirsiniz."
                        : "Metin üzerinde önemli gördüğünüz bir paragrafı seçip kaynak karşılaştırmaları, sorular veya derkenar notları alabilirsiniz."}
                    </p>
                  ) : (
                    <ul className={`divide-y ${theme.divider}`}>
                      {visibleNotes.map((note) => {
                        const catLabel =
                          CATEGORY_META.find((c) => c.id === note.category)?.label || "Derkenar";
                        const isEditing = editingNoteId === note.id;

                        return (
                          <li key={note.id} className="py-3.5 first:pt-1 last:pb-1">
                            {/* Unboxed Metadata Line */}
                            <div className="flex items-center justify-between gap-2 mb-1.5">
                              <button
                                type="button"
                                onClick={() => handleJumpToBlock(note.blockId)}
                                disabled={!note.blockId}
                                className={`font-mono text-[11px] text-left tabular-nums ${
                                  note.blockId
                                    ? `${theme.accentText} hover:underline underline-offset-2 cursor-pointer`
                                    : theme.mutedText
                                }`}
                              >
                                {note.blockNumber !== null
                                  ? `PARAGRAF ${String(note.blockNumber).padStart(2, "0")}`
                                  : "GENEL NOT"}{" "}
                                · {catLabel.toUpperCase()}
                                {formatNoteTime(note.createdAt)
                                  ? ` · ${formatNoteTime(note.createdAt)}`
                                  : ""}
                              </button>

                              <div className="flex items-center gap-1.5 shrink-0">
                                {!isEditing && (
                                  <button
                                    type="button"
                                    onClick={() => handleStartEdit(note)}
                                    title="Notu düzenle"
                                    className={`p-1 ${theme.mutedText} hover:opacity-100 cursor-pointer`}
                                  >
                                    <Pencil className="w-3 h-3" />
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => handleDeleteNote(note.id)}
                                  title="Notu sil"
                                  className={`p-1 ${theme.mutedText} hover:text-red-700 cursor-pointer`}
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            </div>

                            {note.blockExcerpt && (
                              <p
                                onClick={() => handleJumpToBlock(note.blockId)}
                                className={`mb-2 font-serif italic text-xs leading-snug cursor-pointer ${theme.mutedText}`}
                              >
                                “{note.blockExcerpt}”
                              </p>
                            )}

                            {isEditing ? (
                              <div className="space-y-2 mt-2">
                                <textarea
                                  rows={3}
                                  value={editingText}
                                  onChange={(e) => setEditingText(e.target.value)}
                                  className={`w-full resize-none border px-2.5 py-2 text-sm leading-relaxed ${theme.inputBg}`}
                                />
                                <div className="flex items-center justify-end gap-2">
                                  <button
                                    type="button"
                                    onClick={() => setEditingNoteId(null)}
                                    className={`px-2.5 py-1 text-[11px] border cursor-pointer ${theme.btnNeutral}`}
                                  >
                                    Vazgeç
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleCommitEdit(note.id)}
                                    className={`px-2.5 py-1 text-[11px] font-medium cursor-pointer ${theme.btnPrimary}`}
                                  >
                                    Güncelle
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <p className={`text-sm leading-relaxed whitespace-pre-wrap ${theme.bodyText}`}>
                                {note.text}
                              </p>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </section>

                {/* Collapsible Quick Reference: Key Dates & TDV/Classical Sources */}
                {((report.meta.keyDates && report.meta.keyDates.length > 0) ||
                  (report.meta.classicalSources && report.meta.classicalSources.length > 0) ||
                  (report.tdvSources && report.tdvSources.length > 0)) && (
                  <section className={`border ${theme.marginCardBg}`}>
                    <button
                      type="button"
                      onClick={() => setShowReferences((prev) => !prev)}
                      className={`w-full px-5 py-3.5 flex items-center justify-between gap-2 text-left cursor-pointer`}
                    >
                      <span className={`font-mono text-[11px] tracking-wider uppercase ${theme.mutedText}`}>
                        Tarihler ve Kaynaklar
                      </span>
                      {showReferences ? (
                        <ChevronUp className={`w-4 h-4 ${theme.mutedText}`} />
                      ) : (
                        <ChevronDown className={`w-4 h-4 ${theme.mutedText}`} />
                      )}
                    </button>

                    {showReferences && (
                      <div className={`px-5 pb-5 pt-2 border-t ${theme.divider} space-y-5`}>
                        {report.meta.keyDates && report.meta.keyDates.length > 0 && (
                          <div>
                            <p className={`font-mono text-[10px] uppercase tracking-wider mb-2 ${theme.accentText}`}>
                              Önemli Tarihler
                            </p>
                            <dl className={`divide-y ${theme.divider}`}>
                              {report.meta.keyDates.map((d, i) => (
                                <div key={i} className="py-2 first:pt-0">
                                  <dt className={`font-mono text-[11px] tabular-nums ${theme.accentText}`}>
                                    {d.hijri} / M. {d.miladi}
                                  </dt>
                                  <dd className={`text-xs mt-0.5 leading-snug ${theme.bodyText}`}>
                                    {d.label}
                                  </dd>
                                </div>
                              ))}
                            </dl>
                          </div>
                        )}

                        {report.tdvSources && report.tdvSources.length > 0 && (
                          <div>
                            <p className={`font-mono text-[10px] uppercase tracking-wider mb-2 ${theme.accentText}`}>
                              TDV İslâm Ansiklopedisi
                            </p>
                            <ul className="space-y-2">
                              {report.tdvSources.map((src, i) => (
                                <li key={`${src.uri}-${i}`}>
                                  <a
                                    href={src.uri}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className={`inline-flex items-start gap-1.5 text-xs font-medium hover:underline underline-offset-2 ${theme.headingText}`}
                                  >
                                    <ExternalLink className={`w-3 h-3 mt-0.5 shrink-0 ${theme.accentText}`} />
                                    <span>{src.title}</span>
                                  </a>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {report.meta.classicalSources &&
                          report.meta.classicalSources.length > 0 && (
                            <div>
                              <p className={`font-mono text-[10px] uppercase tracking-wider mb-2 ${theme.accentText}`}>
                                Klasik Kaynaklar
                              </p>
                              <ul className="space-y-2">
                                {report.meta.classicalSources.map((src, i) => (
                                  <li key={i} className="text-xs leading-snug">
                                    <span className={`font-semibold ${theme.headingText}`}>
                                      {src.author}
                                    </span>
                                    <span className={theme.mutedText}> — </span>
                                    <span className={`font-serif italic text-[13px] ${theme.bodyText}`}>
                                      {src.work}
                                    </span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                      </div>
                    )}
                  </section>
                )}
              </aside>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

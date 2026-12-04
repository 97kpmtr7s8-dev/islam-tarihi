import React, { useEffect } from "react";
import {
  AlertCircle,
  BookOpen,
  Bookmark,
  BookmarkCheck,
  ExternalLink,
  Loader2,
  Sparkles,
  X,
} from "lucide-react";
import type { OttomanDictionaryEntry } from "../types/research";

interface InteractiveOttomanTextProps {
  text: string;
  onWordClick: (word: string, contextSentence: string) => void;
  contextSentence?: string;
  className?: string;
  dir?: "rtl" | "ltr";
  disabled?: boolean;
}

const WORD_CHAR_REGEX = /[\p{L}\u0600-\u06FF\u200C'’âîûÂÎÛ]/u;

export function InteractiveOttomanText({
  text,
  onWordClick,
  contextSentence,
  className = "",
  dir,
  disabled = false,
}: InteractiveOttomanTextProps) {
  if (!text) return null;

  // Split preserving spaces and newlines so layout and RTL shaping remain exact
  const tokens = text.split(/(\s+)/);

  const handleTokenClick = (e: React.MouseEvent<HTMLSpanElement>, rawToken: string) => {
    if (disabled) return;
    // If user actually dragged a multi-word text selection, let the selection handler own it
    const sel = window.getSelection()?.toString().trim() || "";
    if (sel.length > 0 && sel !== rawToken.trim()) {
      return;
    }
    const cleaned = rawToken
      .replace(/^[.,;:!?«»"'()[\]{}،؛؟\-–—/]+|[.,;:!?«»"'()[\]{}،؛؟\-–—/]+$/g, "")
      .trim();
    if (!cleaned || cleaned.length < 2 || !WORD_CHAR_REGEX.test(cleaned)) return;
    e.stopPropagation();
    onWordClick(cleaned, contextSentence || text);
  };

  return (
    <span dir={dir} className={className}>
      {tokens.map((token, idx) => {
        if (!token || /^\s+$/.test(token)) {
          return <React.Fragment key={idx}>{token}</React.Fragment>;
        }
        const cleaned = token
          .replace(/^[.,;:!?«»"'()[\]{}،؛؟\-–—/]+|[.,;:!?«»"'()[\]{}،؛؟\-–—/]+$/g, "")
          .trim();
        const isClickable = !disabled && cleaned.length >= 2 && WORD_CHAR_REGEX.test(cleaned);
        if (!isClickable) {
          return <React.Fragment key={idx}>{token}</React.Fragment>;
        }
        return (
          <span
            key={idx}
            role="button"
            tabIndex={0}
            title="Sözlük karşılığı için tıklayın"
            onClick={(e) => handleTokenClick(e, token)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onWordClick(cleaned, contextSentence || text);
              }
            }}
            className="cursor-pointer rounded-xs transition-colors hover:bg-[#9A6324]/15 hover:text-[#1B3B6F] underline decoration-dotted decoration-stone-400/60 hover:decoration-[#9A6324] underline-offset-4"
          >
            {token}
          </span>
        );
      })}
    </span>
  );
}

interface OttomanContextualDictionaryProps {
  isOpen: boolean;
  queryWord: string;
  contextSentence: string;
  entry: OttomanDictionaryEntry | null;
  isLoading: boolean;
  error: string | null;
  history: OttomanDictionaryEntry[];
  isSaved: boolean;
  onClose: () => void;
  onLookupWord: (word: string, context?: string, forceContextual?: boolean) => void;
  onSaveEntry: (entry: OttomanDictionaryEntry) => void;
}

export function OttomanContextualDictionary({
  isOpen,
  queryWord,
  contextSentence,
  entry,
  isLoading,
  error,
  history,
  isSaved,
  onClose,
  onLookupWord,
  onSaveEntry,
}: OttomanContextualDictionaryProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <aside
      data-contextual-dict-panel="true"
      aria-label="Bağlamsal Osmanlı Türkçesi Sözlüğü"
      className="fixed bottom-4 right-4 left-4 sm:left-auto z-40 sm:w-[440px] max-h-[82vh] flex flex-col bg-[#FAF8F2] border border-[#C8B99E] shadow-xl"
    >
      {/* Top Archival Header */}
      <div className="px-4 py-3 bg-[#F3EDE0] border-b border-[#D8CBB2] flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <BookOpen className="w-4 h-4 text-[#8B5E2B] shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <p className="font-mono text-[10.5px] uppercase tracking-wider text-[#8B5E2B] font-semibold truncate">
              Bağlamsal Osmanlı Türkçesi Sözlüğü
            </p>
            {entry && (
              <p className="font-mono text-[10px] text-stone-500 truncate">
                {entry.sourceKind === "instant"
                  ? "Anlık Temel Lûgat Eşleşmesi"
                  : "Kâmûs-ı Türkî · Bağlamsal Çözümleme"}
              </p>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Sözlük penceresini kapat"
          className="p-1 text-stone-500 hover:text-[#1A1918] transition-colors cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Scrollable Dictionary Entry Content */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 space-y-4">
        {isLoading ? (
          <div className="py-8 text-center space-y-2.5">
            <Loader2 className="w-5 h-5 animate-spin text-[#1B3B6F] mx-auto" />
            <p className="font-serif text-xl font-semibold text-[#1A1918]">
              “{queryWord}” aranıyor...
            </p>
            <p className="text-xs text-stone-500">
              Osmanlı Türkçesi imlası, kökeni ve bağlamsal karşılığı hazırlanıyor.
            </p>
          </div>
        ) : error ? (
          <div className="p-3.5 bg-[#FDF4F2] border border-[#E7C6BF] text-xs text-[#7D2B1E] flex items-start gap-2.5 leading-relaxed">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div className="space-y-2">
              <p>{error}</p>
              <button
                type="button"
                onClick={() => onLookupWord(queryWord, contextSentence, true)}
                className="font-medium underline underline-offset-2 hover:text-[#1A1918] cursor-pointer"
              >
                Tekrar Dene
              </button>
            </div>
          </div>
        ) : entry ? (
          <>
            {/* Headword Presentation */}
            <div className="bg-[#F4EFE3] border border-[#DDD1BA] p-4">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="font-serif text-2xl font-semibold text-[#1A1918] leading-snug">
                    {entry.latinReading}
                  </p>
                  <p className="mt-1 font-mono text-[10.5px] uppercase tracking-wider text-stone-600">
                    {entry.origin}
                    {entry.partOfSpeech ? ` · ${entry.partOfSpeech}` : ""}
                    {entry.root ? ` · KÖK: ${entry.root}` : ""}
                  </p>
                </div>
                {entry.ottomanScript && (
                  <span
                    dir="rtl"
                    className="font-ottoman text-3xl sm:text-4xl text-[#1B3B6F] leading-none shrink-0"
                  >
                    {entry.ottomanScript}
                  </span>
                )}
              </div>

              {entry.sourceKind === "instant" && contextSentence && (
                <div className="mt-3 pt-2.5 border-t border-[#DDD1BA] flex items-center justify-between gap-2">
                  <span className="text-[11px] text-stone-600">
                    Seçili cümle bağlamına göre ayrıntılandırabilirsiniz.
                  </span>
                  <button
                    type="button"
                    onClick={() => onLookupWord(entry.query, contextSentence, true)}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[#1B3B6F] hover:underline underline-offset-2 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>Bağlamla Çözümle</span>
                  </button>
                </div>
              )}
            </div>

            {/* Contextual Meaning in Sentence */}
            {entry.contextualMeaning && (
              <div className="bg-white border border-stone-200 p-3.5">
                <p className="font-mono text-[10px] uppercase tracking-wider text-[#1B3B6F] font-semibold mb-1">
                  Metin Bağlamındaki Anlamı
                </p>
                <p className="text-xs sm:text-[13px] text-[#1A1918] leading-relaxed">
                  {entry.contextualMeaning}
                </p>
              </div>
            )}

            {/* Numbered Dictionary Definitions */}
            {entry.definitions.length > 0 && (
              <div>
                <p className="font-mono text-[10.5px] uppercase tracking-wider text-stone-500 mb-2">
                  Sözlük Karşılıkları
                </p>
                <ol className="space-y-2 text-[13px] text-[#1A1918] leading-relaxed">
                  {entry.definitions.map((def, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="font-mono text-[11px] text-[#8B5E2B] tabular-nums shrink-0 mt-0.5">
                        {idx + 1}.
                      </span>
                      <span>{def}</span>
                    </li>
                  ))}
                </ol>
              </div>
            )}

            {/* Usage Example */}
            {entry.usageExample && (
              <div className="pt-3 border-t border-stone-200/80">
                <p className="font-mono text-[10px] uppercase tracking-wider text-stone-500 mb-1">
                  Örnek İbare / Kullanım
                </p>
                <p className="font-serif italic text-[14.5px] text-stone-700 leading-relaxed">
                  “{entry.usageExample}”
                </p>
              </div>
            )}

            {/* Historical / Archival Note */}
            {entry.historicalNote && (
              <div className="pt-3 border-t border-stone-200/80">
                <p className="font-mono text-[10px] uppercase tracking-wider text-stone-500 mb-1">
                  Tarihsel ve Kültürel Not
                </p>
                <p className="text-xs text-stone-600 leading-relaxed">{entry.historicalNote}</p>
              </div>
            )}

            {/* Related Ottoman Terms (Clickable Cross-References) */}
            {entry.relatedTerms.length > 0 && (
              <div className="pt-3 border-t border-stone-200/80">
                <p className="font-mono text-[10px] uppercase tracking-wider text-stone-500 mb-2">
                  İlgili Terimler ve Terkipler
                </p>
                <div className="space-y-1.5">
                  {entry.relatedTerms.map((rel, idx) => (
                    <button
                      key={`${rel.latin}-${idx}`}
                      type="button"
                      onClick={() => onLookupWord(rel.ottoman || rel.latin, "", false)}
                      className="w-full text-left px-3 py-2 bg-white border border-stone-200 hover:border-[#8B5E2B] transition-colors flex items-center justify-between gap-3 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#1A1918] truncate">
                          {rel.latin}
                        </p>
                        <p className="text-[11px] text-stone-500 truncate">{rel.gloss}</p>
                      </div>
                      <span
                        dir="rtl"
                        className="font-ottoman text-xl text-[#1B3B6F] shrink-0 leading-none"
                      >
                        {rel.ottoman}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Action Row: Save to Notebook + TDV Link */}
            <div className="pt-3 border-t border-stone-200/80 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => onSaveEntry(entry)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border transition-colors cursor-pointer ${
                  isSaved
                    ? "bg-[#1B3B6F] text-white border-[#1B3B6F]"
                    : "bg-white text-[#1A1918] border-stone-300 hover:border-[#1B3B6F] hover:text-[#1B3B6F]"
                }`}
              >
                {isSaved ? (
                  <>
                    <BookmarkCheck className="w-3.5 h-3.5" />
                    <span>Deftere Eklendi</span>
                  </>
                ) : (
                  <>
                    <Bookmark className="w-3.5 h-3.5" />
                    <span>Deftere Kaydet</span>
                  </>
                )}
              </button>

              <a
                href={entry.tdvSearchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1B3B6F] hover:underline underline-offset-2"
              >
                <span>TDV İslâm Ansiklopedisi</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </>
        ) : null}

        {/* Recent Lookups Strip */}
        {history.length > 1 && (
          <div className="pt-3 border-t border-stone-200">
            <p className="font-mono text-[10px] uppercase tracking-wider text-stone-500 mb-2">
              Son Bakılan Kelimeler
            </p>
            <div className="flex flex-wrap gap-1.5">
              {history.slice(0, 6).map((item) => {
                const isCurrent =
                  entry &&
                  item.latinReading === entry.latinReading &&
                  item.ottomanScript === entry.ottomanScript;
                return (
                  <button
                    key={`${item.latinReading}-${item.ottomanScript}`}
                    type="button"
                    onClick={() => onLookupWord(item.query || item.latinReading, "", false)}
                    className={`px-2 py-1 text-[11px] border transition-colors cursor-pointer ${
                      isCurrent
                        ? "bg-[#8B5E2B] text-white border-[#8B5E2B]"
                        : "bg-white text-stone-700 border-stone-200 hover:border-[#8B5E2B]"
                    }`}
                  >
                    {item.latinReading}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Bookmark,
  BookmarkCheck,
  Check,
  Copy,
  Delete,
  Eye,
  Loader2,
  RotateCcw,
  Search,
} from "lucide-react";
import { lookupInstantOttomanLexicon } from "../data/ottomanLexicon";
import {
  OTTOMAN_ALPHABET,
  OTTOMAN_EXERCISES,
  OTTOMAN_RULES,
  SAMPLE_WRITING_PHRASES,
  normalizeTurkishAnswer,
  transliterateLatinToOttoman,
  type ExerciseLevel,
  type OttomanLetter,
} from "../data/ottomanTurkish";
import type { OttomanAnalysisResult, OttomanDictionaryEntry } from "../types/research";
import {
  InteractiveOttomanText,
  OttomanContextualDictionary,
} from "./OttomanContextualDictionary";
import { OttomanTranscriberPanel } from "./OttomanTranscriberPanel";

type StudioTab = "writer" | "transcribe" | "alphabet" | "practice" | "rules";
type WriterMode = "ottoman" | "latin";
type AlphabetFilter = "all" | "okutucu" | "nonJoining" | "turkishPersian";
type PracticeMode = "reading" | "writing";

interface OttomanStudioViewProps {
  onSaveToNotebook: (note: {
    title: string;
    periodLabel: string;
    content: string;
    source: string;
  }) => void;
}

const EXTRA_KEYS: Array<{ char: string; label: string }> = [
  { char: "آ", label: "â" },
  { char: "لا", label: "lâ" },
  { char: "ء", label: "hemze" },
  { char: "،", label: "virgül" },
];

function normalizeOttomanForCheck(value: string): string {
  return value
    .replace(/ي/g, "ی")
    .replace(/ک/g, "ك")
    .replace(/ة/g, "ه")
    .replace(/أ|إ|آ/g, "ا")
    .replace(/\s+/g, " ")
    .trim();
}

export function OttomanStudioView({ onSaveToNotebook }: OttomanStudioViewProps) {
  const [activeTab, setActiveTab] = useState<StudioTab>("writer");

  // Writer desk state
  const [writerMode, setWriterMode] = useState<WriterMode>("ottoman");
  const [ottomanText, setOttomanText] = useState<string>("دولت عليه عثمانيه");
  const [latinText, setLatinText] = useState<string>("Adalet mülkün temelidir");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<OttomanAnalysisResult | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [savedSignature, setSavedSignature] = useState<string | null>(null);
  const ottomanInputRef = useRef<HTMLTextAreaElement>(null);

  // Alphabet guide state
  const [alphabetFilter, setAlphabetFilter] = useState<AlphabetFilter>("all");
  const [selectedLetterId, setSelectedLetterId] = useState<string>(OTTOMAN_ALPHABET[0].id);

  // Practice state
  const [practiceMode, setPracticeMode] = useState<PracticeMode>("reading");
  const [exerciseLevel, setExerciseLevel] = useState<"Tümü" | ExerciseLevel>("Tümü");
  const [exerciseIndex, setExerciseIndex] = useState<number>(0);
  const [readingAnswer, setReadingAnswer] = useState<string>("");
  const [writingAnswer, setWritingAnswer] = useState<string>("");
  const [showHint, setShowHint] = useState<boolean>(false);
  const [checkState, setCheckState] = useState<"idle" | "correct" | "incorrect">("idle");
  const [completedIds, setCompletedIds] = useState<Set<string>>(() => new Set());

  // Contextual Ottoman Dictionary ("Bağlamsal Sözlük") state
  const [dictEnabled, setDictEnabled] = useState<boolean>(true);
  const [dictOpen, setDictOpen] = useState<boolean>(false);
  const [dictQueryWord, setDictQueryWord] = useState<string>("");
  const [dictContext, setDictContext] = useState<string>("");
  const [dictEntry, setDictEntry] = useState<OttomanDictionaryEntry | null>(null);
  const [dictLoading, setDictLoading] = useState<boolean>(false);
  const [dictError, setDictError] = useState<string | null>(null);
  const [dictHistory, setDictHistory] = useState<OttomanDictionaryEntry[]>([]);
  const [dictSavedKeys, setDictSavedKeys] = useState<Set<string>>(() => new Set());
  const [quickDictInput, setQuickDictInput] = useState<string>("");

  const studioContainerRef = useRef<HTMLDivElement>(null);
  const dictCacheRef = useRef<Map<string, OttomanDictionaryEntry>>(new Map());
  const dictAbortRef = useRef<AbortController | null>(null);
  const lastSelectionSigRef = useRef<string>("");

  const handleLookupWord = useCallback(
    async (rawWord: string, contextSentence = "", forceContextual = false) => {
      const cleanedWord = rawWord
        .trim()
        .replace(/^[.,;:!?«»"'()[\]{}،؛؟\-–—/]+|[.,;:!?«»"'()[\]{}،؛؟\-–—/]+$/g, "")
        .replace(/\s+/g, " ")
        .trim();

      if (!cleanedWord || cleanedWord.length < 2 || cleanedWord.length > 85) {
        return;
      }

      const cleanedContext = contextSentence.trim().replace(/\s+/g, " ").slice(0, 320);
      const cacheKey = `${cleanedWord.toLocaleLowerCase("tr-TR")}::${forceContextual ? cleanedContext : ""}`;

      setDictOpen(true);
      setDictQueryWord(cleanedWord);
      setDictContext(cleanedContext);
      setDictError(null);

      // Check session cache first
      const cached = dictCacheRef.current.get(cacheKey);
      if (cached) {
        setDictLoading(false);
        setDictEntry(cached);
        setDictHistory((prev) => [
          cached,
          ...prev.filter(
            (item) =>
              !(
                item.latinReading === cached.latinReading &&
                item.ottomanScript === cached.ottomanScript
              )
          ),
        ].slice(0, 8));
        return;
      }

      // Check instant local lexicon if not forcing contextual AI deep-dive
      if (!forceContextual) {
        const instantHit = lookupInstantOttomanLexicon(cleanedWord);
        if (instantHit) {
          dictCacheRef.current.set(cacheKey, instantHit);
          setDictLoading(false);
          setDictEntry(instantHit);
          setDictHistory((prev) => [
            instantHit,
            ...prev.filter(
              (item) =>
                !(
                  item.latinReading === instantHit.latinReading &&
                  item.ottomanScript === instantHit.ottomanScript
                )
            ),
          ].slice(0, 8));
          return;
        }
      }

      // Query server-side contextual Ottoman Turkish dictionary endpoint
      dictAbortRef.current?.abort();
      const controller = new AbortController();
      dictAbortRef.current = controller;
      setDictLoading(true);

      try {
        const res = await fetch("/api/ottoman/dictionary", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            word: cleanedWord,
            context: cleanedContext || undefined,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Sözlük maddesi alınırken bir sorun oluştu.");
        }
        const entry = data as OttomanDictionaryEntry;
        dictCacheRef.current.set(cacheKey, entry);
        setDictEntry(entry);
        setDictHistory((prev) => [
          entry,
          ...prev.filter(
            (item) =>
              !(
                item.latinReading === entry.latinReading &&
                item.ottomanScript === entry.ottomanScript
              )
          ),
        ].slice(0, 8));
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }
        setDictError(
          err instanceof Error ? err.message : "Bağlamsal sözlük servisine ulaşılamadı."
        );
      } finally {
        if (dictAbortRef.current === controller) {
          setDictLoading(false);
        }
      }
    },
    []
  );

  useEffect(() => {
    return () => {
      dictAbortRef.current?.abort();
    };
  }, []);

  const handleStudioSelectionCapture = useCallback(
    (e: React.SyntheticEvent<HTMLDivElement>) => {
      if (!dictEnabled) return;
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (
        target.closest('[data-contextual-dict-panel="true"]') ||
        target.closest('[data-dict-ignore="true"]')
      ) {
        return;
      }

      let selected = "";
      let surroundingContext = "";

      if (
        target instanceof HTMLTextAreaElement ||
        (target instanceof HTMLInputElement && target.type === "text")
      ) {
        const start = target.selectionStart ?? 0;
        const end = target.selectionEnd ?? 0;
        if (end > start) {
          selected = target.value.slice(start, end).trim();
          const ctxStart = Math.max(0, start - 90);
          const ctxEnd = Math.min(target.value.length, end + 90);
          surroundingContext = target.value.slice(ctxStart, ctxEnd).trim();
        }
      } else {
        const sel = window.getSelection();
        if (!sel || sel.isCollapsed) return;
        const anchorNode = sel.anchorNode;
        if (
          anchorNode &&
          studioContainerRef.current &&
          !studioContainerRef.current.contains(anchorNode)
        ) {
          return;
        }
        selected = sel.toString().trim();
        const blockEl =
          anchorNode?.nodeType === Node.ELEMENT_NODE
            ? (anchorNode as HTMLElement)
            : anchorNode?.parentElement;
        surroundingContext = (blockEl?.textContent || "").trim().slice(0, 280);
      }

      const cleaned = selected
        .replace(/^[.,;:!?«»"'()[\]{}،؛؟\-–—/]+|[.,;:!?«»"'()[\]{}،؛؟\-–—/]+$/g, "")
        .replace(/\s+/g, " ")
        .trim();

      if (!cleaned || cleaned.length < 2 || cleaned.length > 70) return;
      if (cleaned.split(" ").length > 5) return;
      if (!/[\p{L}\u0600-\u06FF]/u.test(cleaned)) return;

      const sig = `${cleaned}::${surroundingContext.slice(0, 80)}`;
      if (sig === lastSelectionSigRef.current && dictOpen) return;
      lastSelectionSigRef.current = sig;

      void handleLookupWord(cleaned, surroundingContext, false);
    },
    [dictEnabled, dictOpen, handleLookupWord]
  );

  const handleSaveDictionaryEntry = (entry: OttomanDictionaryEntry) => {
    const key = `${entry.latinReading}|${entry.ottomanScript}`;
    if (dictSavedKeys.has(key)) return;

    const defsText = entry.definitions.map((d, i) => `${i + 1}. ${d}`).join("\n");
    const relatedText =
      entry.relatedTerms.length > 0
        ? `\n\nİlgili Terimler:\n${entry.relatedTerms
            .map((r) => `- ${r.latin} (${r.ottoman}): ${r.gloss}`)
            .join("\n")}`
        : "";

    onSaveToNotebook({
      title: `Sözlük: ${entry.latinReading}${entry.ottomanScript ? ` (${entry.ottomanScript})` : ""}`,
      periodLabel: `Osmanlı Türkçesi Sözlüğü · ${entry.origin}`,
      content: `${entry.ottomanScript ? `Osmanlıca İmla: ${entry.ottomanScript}\n` : ""}Okunuş: ${entry.latinReading}\nKöken / Tür: ${entry.origin} · ${entry.partOfSpeech}${
        entry.root ? ` · Kök: ${entry.root}` : ""
      }${entry.contextualMeaning ? `\n\nBağlamdaki Anlamı:\n${entry.contextualMeaning}` : ""}${
        defsText ? `\n\nSözlük Karşılıkları:\n${defsText}` : ""
      }${entry.usageExample ? `\n\nÖrnek Kullanım: ${entry.usageExample}` : ""}${
        entry.historicalNote ? `\n\nTarihsel Not: ${entry.historicalNote}` : ""
      }${relatedText}`,
      source: "Osmanlıca Atölyesi — Bağlamsal Sözlük",
    });

    setDictSavedKeys((prev) => new Set(prev).add(key));
  };

  const instantOttomanPreview = useMemo(
    () => transliterateLatinToOttoman(latinText),
    [latinText]
  );

  const filteredAlphabet = useMemo(() => {
    if (alphabetFilter === "okutucu") {
      return OTTOMAN_ALPHABET.filter((l) => l.isOkutucu);
    }
    if (alphabetFilter === "nonJoining") {
      return OTTOMAN_ALPHABET.filter((l) => !l.joinsLeft);
    }
    if (alphabetFilter === "turkishPersian") {
      return OTTOMAN_ALPHABET.filter((l) => l.isTurkishPersian);
    }
    return OTTOMAN_ALPHABET;
  }, [alphabetFilter]);

  const selectedLetter: OttomanLetter =
    filteredAlphabet.find((l) => l.id === selectedLetterId) ||
    OTTOMAN_ALPHABET.find((l) => l.id === selectedLetterId) ||
    filteredAlphabet[0] ||
    OTTOMAN_ALPHABET[0];

  const filteredExercises = useMemo(() => {
    if (exerciseLevel === "Tümü") return OTTOMAN_EXERCISES;
    return OTTOMAN_EXERCISES.filter((ex) => ex.level === exerciseLevel);
  }, [exerciseLevel]);

  const currentExercise =
    filteredExercises[exerciseIndex % Math.max(filteredExercises.length, 1)] ||
    OTTOMAN_EXERCISES[0];

  const handleCopy = async (text: string, key: string) => {
    if (!text.trim()) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1600);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  };

  const insertOttomanChar = (char: string) => {
    const el = ottomanInputRef.current;
    if (!el) {
      setOttomanText((prev) => prev + char);
      return;
    }
    const start = el.selectionStart ?? ottomanText.length;
    const end = el.selectionEnd ?? ottomanText.length;
    const nextValue = ottomanText.slice(0, start) + char + ottomanText.slice(end);
    setOttomanText(nextValue);
    requestAnimationFrame(() => {
      el.focus();
      const caret = start + char.length;
      el.setSelectionRange(caret, caret);
    });
  };

  const handleOttomanBackspace = () => {
    const el = ottomanInputRef.current;
    if (!el) {
      setOttomanText((prev) => prev.slice(0, -1));
      return;
    }
    const start = el.selectionStart ?? ottomanText.length;
    const end = el.selectionEnd ?? ottomanText.length;
    if (start !== end) {
      const nextValue = ottomanText.slice(0, start) + ottomanText.slice(end);
      setOttomanText(nextValue);
      requestAnimationFrame(() => {
        el.focus();
        el.setSelectionRange(start, start);
      });
    } else if (start > 0) {
      const nextValue = ottomanText.slice(0, start - 1) + ottomanText.slice(end);
      setOttomanText(nextValue);
      requestAnimationFrame(() => {
        el.focus();
        el.setSelectionRange(start - 1, start - 1);
      });
    }
  };

  const handleAnalyze = async (
    overrideText?: string,
    overrideDirection?: "to-ottoman" | "to-latin"
  ) => {
    const direction =
      overrideDirection ?? (writerMode === "latin" ? "to-ottoman" : "to-latin");
    const payloadText = (
      overrideText ?? (direction === "to-ottoman" ? latinText : ottomanText)
    ).trim();

    if (!payloadText) {
      setAnalysisError("Çözümleme yapmak için önce bir kelime veya ifade yazın.");
      return;
    }

    setAnalyzing(true);
    setAnalysisError(null);

    try {
      const res = await fetch("/api/ottoman", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: payloadText, direction }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Osmanlıca çözümleme yapılırken bir hata oluştu.");
      }
      setAnalysis(data as OttomanAnalysisResult);
      setSavedSignature(null);
    } catch (err) {
      setAnalysisError(
        err instanceof Error ? err.message : "Çözümleme servisiyle bağlantı kurulamadı."
      );
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSaveAnalysis = () => {
    if (!analysis) return;
    const sig = `${analysis.ottomanScript}|${analysis.latinReading}`;
    if (savedSignature === sig) return;

    const breakdownLines = analysis.letterBreakdown
      .map((item) => `${item.letter} (${item.name}): ${item.role}`)
      .join("\n");
    const ruleLines = analysis.orthographyNotes.map((r) => `- ${r}`).join("\n");

    onSaveToNotebook({
      title: `${analysis.latinReading} (${analysis.ottomanScript})`,
      periodLabel: "Osmanlı Türkçesi · İmla ve Okuma Notu",
      content: `Osmanlıca Yazım: ${analysis.ottomanScript}\nOkunuş: ${analysis.latinReading}\nAnlam: ${analysis.modernMeaning}\nKöken: ${analysis.etymologyNote}${
        breakdownLines ? `\n\nHarf Çözümlemesi:\n${breakdownLines}` : ""
      }${ruleLines ? `\n\nİmla Kuralları:\n${ruleLines}` : ""}`,
      source: "Osmanlıca Yazı ve Öğrenme Atölyesi",
    });
    setSavedSignature(sig);
  };

  const handleTryInWriter = (ottomanWord: string) => {
    setActiveTab("writer");
    setWriterMode("ottoman");
    setOttomanText(ottomanWord);
    setAnalysisError(null);
  };

  const resetExerciseInteraction = () => {
    setReadingAnswer("");
    setWritingAnswer("");
    setShowHint(false);
    setCheckState("idle");
  };

  const handleCheckPractice = () => {
    if (practiceMode === "reading") {
      const normalized = normalizeTurkishAnswer(readingAnswer);
      if (!normalized) return;
      const isMatch = currentExercise.acceptedAnswers.some(
        (ans) => normalizeTurkishAnswer(ans) === normalized
      );
      setCheckState(isMatch ? "correct" : "incorrect");
      if (isMatch) {
        setCompletedIds((prev) => new Set(prev).add(currentExercise.id));
      }
    } else {
      const normalizedInput = normalizeOttomanForCheck(writingAnswer);
      const normalizedTarget = normalizeOttomanForCheck(currentExercise.ottoman);
      if (!normalizedInput) return;
      const isMatch = normalizedInput === normalizedTarget;
      setCheckState(isMatch ? "correct" : "incorrect");
      if (isMatch) {
        setCompletedIds((prev) => new Set(prev).add(currentExercise.id));
      }
    }
  };

  const handleNextExercise = () => {
    setExerciseIndex((prev) => (prev + 1) % filteredExercises.length);
    resetExerciseInteraction();
  };

  return (
    <div
      ref={studioContainerRef}
      onMouseUp={handleStudioSelectionCapture}
      onKeyUp={handleStudioSelectionCapture}
      className="max-w-[1320px] mx-auto px-5 sm:px-8 py-10 lg:py-14"
    >
      {/* Archival Section Header */}
      <header className="pb-8 border-b border-stone-200 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="max-w-2xl">
          <p className="font-mono text-xs text-stone-500 tracking-wider mb-2">
            OSMANLI TÜRKÇESİ YAZI VE ÖĞRENME ATÖLYESİ · 33 HARF VE İMLA REHBERİ
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl font-semibold text-[#1A1918] leading-[1.1]">
            Osmanlıca Yaz, Oku ve Çözümle
          </h1>
          <p className="mt-3 text-[15.5px] text-stone-600 leading-relaxed">
            33 harfli sanal Osmanlıca klavyeyle doğrudan yazın, el yazması belgeleri modern Türkçeye
            transkribe edin, harflerin başta-ortada-sonda şekillerini inceleyin ve arşiv metinleriyle
            okuma-yazma pratiği yapın.
          </p>
        </div>

        {/* Studio Workspace Navigation Tabs */}
        <div
          role="tablist"
          aria-label="Osmanlıca atölye bölümleri"
          className="flex flex-wrap gap-1 p-1 bg-[#F3F1EC] border border-stone-200/80 shrink-0"
        >
          {(
            [
              { id: "writer", label: "Yazı Masası" },
              { id: "transcribe", label: "Transkripsiyon Yardımcısı" },
              { id: "alphabet", label: "Elifbâ (33 Harf)" },
              { id: "practice", label: "Okuma & Yazma" },
              { id: "rules", label: "İmla Kuralları" },
            ] as Array<{ id: StudioTab; label: string }>
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? "bg-[#1B3B6F] text-white"
                    : "text-stone-700 hover:bg-white hover:text-[#1A1918]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Contextual Ottoman Turkish Dictionary Utility Strip */}
      <div
        data-dict-ignore="true"
        className="mt-6 bg-[#F6F2E8] border border-[#DDD2BE] px-4 py-3 flex flex-col md:flex-row md:items-center justify-between gap-3"
      >
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 min-w-0">
          <div className="inline-flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[#8B5E2B] shrink-0" aria-hidden="true" />
            <span className="font-mono text-[11px] uppercase tracking-wider font-semibold text-[#6E481D]">
              Bağlamsal Sözlük
            </span>
          </div>
          <span className="text-stone-400 hidden sm:inline" aria-hidden="true">
            ·
          </span>
          <p className="text-xs text-stone-700 leading-snug">
            {dictEnabled
              ? "Atölyedeki herhangi bir metinde kelime seçin veya üzerine tıklayın; Osmanlı Türkçesi karşılığı anında açılsın."
              : "Metin seçimiyle otomatik sözlük şu an kapalı; aşağıdan arama yapabilir veya tekrar açabilirsiniz."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (quickDictInput.trim()) {
                void handleLookupWord(quickDictInput.trim(), "", false);
              }
            }}
            className="flex items-center"
          >
            <input
              type="text"
              value={quickDictInput}
              onChange={(e) => setQuickDictInput(e.target.value)}
              placeholder="Kelime ara (örn. vakfiye, دولت)..."
              aria-label="Osmanlı Türkçesi sözlükte kelime ara"
              className="w-48 sm:w-56 bg-white border border-[#CFC2AA] px-2.5 py-1.5 text-xs text-[#1A1918] placeholder:text-stone-400 focus:border-[#1B3B6F] focus:outline-none"
            />
            <button
              type="submit"
              disabled={!quickDictInput.trim()}
              aria-label="Sözlükte ara"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium bg-[#1B3B6F] text-white hover:bg-[#152E58] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Search className="w-3.5 h-3.5" />
              <span>Ara</span>
            </button>
          </form>

          <button
            type="button"
            onClick={() => setDictEnabled((prev) => !prev)}
            className={`px-2.5 py-1.5 text-[11px] font-medium border transition-colors whitespace-nowrap cursor-pointer ${
              dictEnabled
                ? "bg-[#7C5223] text-white border-[#7C5223]"
                : "bg-white text-stone-600 border-stone-300 hover:border-[#7C5223]"
            }`}
          >
            {dictEnabled ? "Seçimle Aç: Açık" : "Seçimle Aç: Kapalı"}
          </button>

          {dictEntry && !dictOpen && (
            <button
              type="button"
              onClick={() => setDictOpen(true)}
              className="px-2.5 py-1.5 text-[11px] font-medium bg-white text-[#1B3B6F] border border-[#1B3B6F]/35 hover:border-[#1B3B6F] transition-colors whitespace-nowrap cursor-pointer"
            >
              Son Madde ({dictEntry.latinReading})
            </button>
          )}
        </div>
      </div>

      {/* TAB 1: YAZI MASASI (Interactive Keyboard + Transliterator + Academic Analyzer) */}
      {activeTab === "writer" && (
        <section className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left 7 cols: Writing Canvas + Keyboard */}
          <div className="lg:col-span-7 space-y-6">
            {/* Mode Switch */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1 p-1 bg-[#F3F1EC] border border-stone-200/80">
                <button
                  type="button"
                  onClick={() => {
                    setWriterMode("ottoman");
                    setAnalysisError(null);
                  }}
                  className={`px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    writerMode === "ottoman"
                      ? "bg-white text-[#1B3B6F] border border-stone-200/80"
                      : "text-stone-600 hover:text-[#1A1918]"
                  }`}
                >
                  Osmanlıca Yaz / Oku
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setWriterMode("latin");
                    setAnalysisError(null);
                  }}
                  className={`px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    writerMode === "latin"
                      ? "bg-white text-[#1B3B6F] border border-stone-200/80"
                      : "text-stone-600 hover:text-[#1A1918]"
                  }`}
                >
                  Türkçeden Osmanlıcaya
                </button>
              </div>

              <div className="text-xs text-stone-500">
                {writerMode === "ottoman"
                  ? "Sağdan sola (RTL) sanal klavye ile yazım"
                  : "Anlık önizleme + klasik imla çözümlemesi"}
              </div>
            </div>

            {writerMode === "ottoman" ? (
              <div className="bg-white border border-stone-200 p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-4 border-b border-stone-200/80">
                  <span className="font-mono text-[11px] uppercase tracking-wider text-stone-500">
                    Osmanlıca Yazı Tahtası
                  </span>
                  <div className="flex items-center gap-3 text-xs">
                    <button
                      type="button"
                      onClick={() => handleCopy(ottomanText, "ottoman-box")}
                      className="inline-flex items-center gap-1.5 text-stone-600 hover:text-[#1B3B6F] transition-colors cursor-pointer"
                    >
                      {copiedKey === "ottoman-box" ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#1B3B6F]" />
                          <span className="text-[#1B3B6F]">Kopyalandı</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Kopyala</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setOttomanText("")}
                      className="text-stone-500 hover:text-[#1A1918] transition-colors cursor-pointer"
                    >
                      Temizle
                    </button>
                  </div>
                </div>

                <textarea
                  ref={ottomanInputRef}
                  dir="rtl"
                  rows={3}
                  value={ottomanText}
                  onChange={(e) => setOttomanText(e.target.value)}
                  placeholder="Aşağıdaki harflere tıklayarak Osmanlıca yazın..."
                  aria-label="Osmanlıca yazı alanı"
                  className="w-full font-ottoman text-3xl sm:text-4xl leading-relaxed bg-[#FAF9F6] border border-stone-200 p-4 text-[#1A1918] placeholder:text-stone-400 placeholder:font-sans placeholder:text-sm focus:border-[#1B3B6F] focus:outline-none resize-y"
                />

                {/* Quick Classic Phrase Presets */}
                <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-stone-500">
                  <span>Hazır ibareler:</span>
                  {SAMPLE_WRITING_PHRASES.map((phrase) => (
                    <button
                      key={phrase.label}
                      type="button"
                      onClick={() => setOttomanText(phrase.ottoman)}
                      className="text-stone-700 hover:text-[#1B3B6F] underline decoration-stone-300 hover:decoration-[#1B3B6F] underline-offset-2 cursor-pointer transition-colors"
                    >
                      {phrase.label}
                    </button>
                  ))}
                </div>

                {/* 33-Letter Ottoman Virtual Keyboard */}
                <div className="mt-6 pt-5 border-t border-stone-200">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <p className="font-mono text-[11px] uppercase tracking-wider text-stone-500">
                      33 Harfli Osmanlıca Klavye
                    </p>
                    <span className="text-[11px] text-stone-500">
                      Bronz çizgi: kendinden sonra birleşmeyen harfler
                    </span>
                  </div>

                  <div className="grid grid-cols-6 sm:grid-cols-9 md:grid-cols-11 gap-1.5" dir="rtl">
                    {OTTOMAN_ALPHABET.map((letter) => (
                      <button
                        key={letter.id}
                        type="button"
                        onClick={() => insertOttomanChar(letter.char)}
                        title={`${letter.name} (${letter.translit})`}
                        className={`flex flex-col items-center justify-center py-2 px-1 border transition-colors cursor-pointer bg-[#FAF9F6] hover:bg-[#F3F5F9] hover:border-[#1B3B6F] ${
                          letter.joinsLeft
                            ? "border-stone-200"
                            : "border-stone-200 border-t-2 border-t-[#9A6324]"
                        }`}
                      >
                        <span className="font-ottoman text-2xl leading-none text-[#1A1918]">
                          {letter.char}
                        </span>
                        <span
                          dir="ltr"
                          className="mt-1 font-mono text-[9.5px] text-stone-500 truncate max-w-full"
                        >
                          {letter.translit.split(",")[0]}
                        </span>
                      </button>
                    ))}
                  </div>

                  {/* Special Ligatures & Control Row */}
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                    {EXTRA_KEYS.map((item) => (
                      <button
                        key={item.char}
                        type="button"
                        onClick={() => insertOttomanChar(item.char)}
                        className="px-3 py-2 bg-[#F3F1EC] border border-stone-200 hover:border-[#1B3B6F] text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <span className="font-ottoman text-lg leading-none text-[#1A1918]">
                          {item.char}
                        </span>
                        <span className="font-mono text-[10px] text-stone-500">{item.label}</span>
                      </button>
                    ))}

                    <button
                      type="button"
                      onClick={() => insertOttomanChar(" ")}
                      className="flex-1 min-w-[110px] py-2 px-4 bg-[#F3F1EC] border border-stone-200 hover:border-[#1B3B6F] text-xs font-medium text-stone-700 transition-colors cursor-pointer"
                    >
                      Boşluk
                    </button>

                    <button
                      type="button"
                      onClick={handleOttomanBackspace}
                      className="inline-flex items-center gap-1.5 py-2 px-3.5 bg-[#F3F1EC] border border-stone-200 hover:border-stone-400 text-xs font-medium text-stone-700 transition-colors cursor-pointer"
                    >
                      <Delete className="w-3.5 h-3.5" />
                      <span>Sil</span>
                    </button>
                  </div>
                </div>

                {/* Analyze CTA */}
                <div className="mt-6 pt-5 border-t border-stone-200 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs text-stone-500">
                    Yazdığınız metnin doğru okunuşunu, anlamını ve harf çözümlemesini alın.
                  </p>
                  <button
                    type="button"
                    disabled={analyzing || !ottomanText.trim()}
                    onClick={() => handleAnalyze(ottomanText, "to-latin")}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-medium text-white bg-[#1B3B6F] hover:bg-[#152E58] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {analyzing ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Çözümleniyor...</span>
                      </>
                    ) : (
                      <>
                        <span>Metni Oku ve Çözümle</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </div>
              </div>
            ) : (
              /* Latin -> Ottoman Mode */
              <div className="bg-white border border-stone-200 p-5 sm:p-6 space-y-5">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <label
                      htmlFor="latin-to-ottoman-input"
                      className="font-mono text-[11px] uppercase tracking-wider text-stone-500"
                    >
                      Türkçe / Latin Harfli Metin
                    </label>
                    {latinText && (
                      <button
                        type="button"
                        onClick={() => setLatinText("")}
                        className="text-xs text-stone-500 hover:text-[#1A1918] cursor-pointer"
                      >
                        Temizle
                      </button>
                    )}
                  </div>
                  <textarea
                    id="latin-to-ottoman-input"
                    rows={3}
                    value={latinText}
                    onChange={(e) => setLatinText(e.target.value)}
                    placeholder="Örn: Adalet mülkün temelidir, İstanbul, Tarih ve Medeniyet..."
                    className="w-full text-base bg-[#FAF9F6] border border-stone-200 p-3.5 text-[#1A1918] placeholder:text-stone-400 focus:border-[#1B3B6F] focus:outline-none resize-y"
                  />
                  <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-500">
                    <span>Örnekler:</span>
                    {[
                      "Adalet mülkün temelidir",
                      "İlim ve hikmet",
                      "İstanbul Medreseleri",
                      "Osmanlı Devleti ve Hukuk",
                    ].map((sample) => (
                      <button
                        key={sample}
                        type="button"
                        onClick={() => setLatinText(sample)}
                        className="text-stone-700 hover:text-[#1B3B6F] underline decoration-stone-300 hover:decoration-[#1B3B6F] underline-offset-2 cursor-pointer"
                      >
                        {sample}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Live Approximate Ottoman Preview */}
                <div className="bg-[#F4F1EA] border border-stone-200 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 mb-3 border-b border-stone-300/70">
                    <span className="font-mono text-[11px] uppercase tracking-wider text-stone-600">
                      Anlık Osmanlıca Önizleme
                    </span>
                    <div className="flex items-center gap-3 text-xs">
                      <button
                        type="button"
                        onClick={() => handleCopy(instantOttomanPreview, "preview-box")}
                        className="inline-flex items-center gap-1 text-stone-600 hover:text-[#1B3B6F] cursor-pointer"
                      >
                        {copiedKey === "preview-box" ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-[#1B3B6F]" />
                            <span className="text-[#1B3B6F]">Kopyalandı</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Kopyala</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setOttomanText(instantOttomanPreview);
                          setWriterMode("ottoman");
                        }}
                        className="text-[#1B3B6F] hover:underline underline-offset-2 cursor-pointer"
                      >
                        Klavyede Düzenle
                      </button>
                    </div>
                  </div>
                  <p className="font-ottoman text-3xl sm:text-4xl leading-loose text-[#1A1918] min-h-[56px]">
                    {instantOttomanPreview ? (
                      <InteractiveOttomanText
                        text={instantOttomanPreview}
                        contextSentence={`${instantOttomanPreview} (${latinText})`}
                        onWordClick={(w, ctx) => void handleLookupWord(w, ctx, false)}
                      />
                    ) : (
                      "—"
                    )}
                  </p>
                  <p className="mt-2 text-[11px] text-stone-500">
                    Arapça ve Farsça asıllı kelimelerin (ع، ح، ص، ض، ط، ظ، ق gibi) kesin klasik
                    imlası için aşağıdaki akademik çeviri düğmesini kullanın.
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-3">
                  <button
                    type="button"
                    disabled={analyzing || !latinText.trim()}
                    onClick={() => handleAnalyze(latinText, "to-ottoman")}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-medium text-white bg-[#1B3B6F] hover:bg-[#152E58] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {analyzing ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Klasik İmla Hazırlanıyor...</span>
                      </>
                    ) : (
                      <>
                        <span>Akademik Osmanlıca İmlasını Getir</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Right 5 cols: Academic Orthography & Transliteration Dossier */}
          <aside className="lg:col-span-5 bg-white border border-stone-200 p-6 sm:p-7">
            <div className="flex items-center justify-between gap-3 pb-4 border-b border-stone-200">
              <span className="font-mono text-[11px] uppercase tracking-wider text-stone-500">
                İmla ve Paleografya Çözümlemesi
              </span>
              {analysis && (
                <button
                  type="button"
                  onClick={handleSaveAnalysis}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 hover:text-[#1B3B6F] transition-colors cursor-pointer"
                >
                  {savedSignature === `${analysis.ottomanScript}|${analysis.latinReading}` ? (
                    <>
                      <BookmarkCheck className="w-4 h-4 text-[#1B3B6F]" />
                      <span className="text-[#1B3B6F]">Defterde</span>
                    </>
                  ) : (
                    <>
                      <Bookmark className="w-4 h-4" />
                      <span>Deftere Kaydet</span>
                    </>
                  )}
                </button>
              )}
            </div>

            {analysisError && (
              <div className="mt-5 p-4 bg-[#FDF4F2] border border-[#E7C6BF] text-xs text-[#7D2B1E] flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{analysisError}</span>
              </div>
            )}

            {analyzing ? (
              <div className="py-16 text-center space-y-3">
                <Loader2 className="w-6 h-6 animate-spin text-[#1B3B6F] mx-auto" />
                <p className="font-serif text-xl text-[#1A1918]">
                  Klasik imla ve harf yapısı inceleniyor...
                </p>
                <p className="text-xs text-stone-500">
                  Kâmûs-ı Türkî ve matbu Osmanlıca kuralları uygulanıyor.
                </p>
              </div>
            ) : analysis ? (
              <div className="mt-5 space-y-5">
                <div className="bg-[#F4F1EA] border border-stone-200 p-5 text-center">
                  <p className="font-ottoman text-4xl sm:text-5xl leading-relaxed text-[#1A1918]">
                    <InteractiveOttomanText
                      text={analysis.ottomanScript}
                      contextSentence={`${analysis.ottomanScript} (${analysis.latinReading})`}
                      onWordClick={(w, ctx) => void handleLookupWord(w, ctx, false)}
                    />
                  </p>
                  <p className="mt-3 font-serif text-xl font-semibold text-[#1B3B6F]">
                    <InteractiveOttomanText
                      text={analysis.latinReading}
                      contextSentence={`${analysis.latinReading} — ${analysis.modernMeaning}`}
                      onWordClick={(w, ctx) => void handleLookupWord(w, ctx, false)}
                    />
                  </p>
                  <div className="mt-3 flex items-center justify-center gap-4 text-xs">
                    <button
                      type="button"
                      onClick={() => handleCopy(analysis.ottomanScript, "result-ottoman")}
                      className="inline-flex items-center gap-1 text-stone-600 hover:text-[#1B3B6F] cursor-pointer"
                    >
                      {copiedKey === "result-ottoman" ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#1B3B6F]" />
                          <span className="text-[#1B3B6F]">Kopyalandı</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Osmanlıcayı Kopyala</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setOttomanText(analysis.ottomanScript);
                        setWriterMode("ottoman");
                      }}
                      className="text-stone-600 hover:text-[#1B3B6F] cursor-pointer"
                    >
                      Yazı Tahtasına Al
                    </button>
                  </div>
                </div>

                <dl className="divide-y divide-stone-200/80 text-sm">
                  <div className="py-3">
                    <dt className="font-mono text-[11px] uppercase tracking-wider text-stone-500 mb-1">
                      Günümüz Türkçesi ve Anlamı
                    </dt>
                    <dd className="text-[#1A1918] leading-relaxed">{analysis.modernMeaning}</dd>
                  </div>
                  <div className="py-3">
                    <dt className="font-mono text-[11px] uppercase tracking-wider text-stone-500 mb-1">
                      Köken ve Yapı Notu
                    </dt>
                    <dd className="text-stone-700 leading-relaxed">{analysis.etymologyNote}</dd>
                  </div>
                </dl>

                {analysis.letterBreakdown.length > 0 && (
                  <div className="pt-2 border-t border-stone-200">
                    <p className="font-mono text-[11px] uppercase tracking-wider text-stone-500 mb-3">
                      Harf Harf Çözümleme (Sağdan Sola)
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {analysis.letterBreakdown.map((item, idx) => (
                        <div
                          key={`${item.letter}-${idx}`}
                          className="p-2.5 bg-[#FAF9F6] border border-stone-200/90"
                        >
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="font-ottoman text-2xl text-[#1B3B6F] leading-none">
                              {item.letter}
                            </span>
                            <span className="font-medium text-xs text-[#1A1918]">{item.name}</span>
                          </div>
                          <p className="mt-1 text-[11px] text-stone-600 leading-snug">
                            {item.role}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {analysis.orthographyNotes.length > 0 && (
                  <div className="pt-3 border-t border-stone-200">
                    <p className="font-mono text-[11px] uppercase tracking-wider text-stone-500 mb-2">
                      Bu Metinden İmla Kuralları
                    </p>
                    <ul className="space-y-1.5 text-xs text-stone-700 leading-relaxed">
                      {analysis.orthographyNotes.map((note, idx) => (
                        <li key={idx} className="flex gap-2">
                          <span className="font-mono text-[#7C5329] shrink-0">
                            0{idx + 1}.
                          </span>
                          <span>{note}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ) : (
              <div className="mt-6 space-y-5">
                <p className="font-serif text-2xl font-semibold text-[#1A1918] leading-snug">
                  Yazdığınız her kelimeyi harf harf çözümleyin.
                </p>
                <p className="text-sm text-stone-600 leading-relaxed">
                  Soldaki yazı tahtasından Osmanlıca bir kelime yazıp{" "}
                  <strong className="text-[#1A1918]">Metni Oku ve Çözümle</strong> düğmesine basın
                  veya Türkçeden Osmanlıcaya sekmesinde herhangi bir sözcüğün klasik matbu imlasını
                  sorgulayın.
                </p>
                <div className="pt-4 border-t border-stone-200">
                  <p className="font-mono text-[11px] uppercase tracking-wider text-stone-500 mb-2.5">
                    Hızlı Çözümleme Örnekleri
                  </p>
                  <div className="space-y-2">
                    {[
                      {
                        label: "دولت عليه عثمانيه",
                        desc: "Osmanlıca arşiv unvanını oku ve çözümle",
                        dir: "to-latin" as const,
                      },
                      {
                        label: "İlim Çin'de dahi olsa alınız",
                        desc: "Klasik Osmanlıca imlasına çevir",
                        dir: "to-ottoman" as const,
                      },
                      {
                        label: "كتبخانه",
                        desc: "Harf ve köken yapısını incele",
                        dir: "to-latin" as const,
                      },
                    ].map((item) => (
                      <button
                        key={item.label}
                        type="button"
                        onClick={() => {
                          if (item.dir === "to-latin") {
                            setWriterMode("ottoman");
                            setOttomanText(item.label);
                          } else {
                            setWriterMode("latin");
                            setLatinText(item.label);
                          }
                          handleAnalyze(item.label, item.dir);
                        }}
                        className="w-full text-left p-3 bg-[#FAF9F6] border border-stone-200 hover:border-[#1B3B6F] transition-colors flex items-center justify-between gap-3 cursor-pointer"
                      >
                        <div>
                          <p
                            className={
                              item.dir === "to-latin"
                                ? "font-ottoman text-xl text-[#1A1918] text-right"
                                : "text-sm font-medium text-[#1A1918]"
                            }
                          >
                            {item.label}
                          </p>
                          <p className="text-[11px] text-stone-500 mt-0.5">{item.desc}</p>
                        </div>
                        <ArrowRight className="w-4 h-4 text-stone-400 shrink-0" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </aside>
        </section>
      )}

      {/* TAB 2: ELİFBÂ VE HARF ŞEKİLLERİ (33 Letters Interactive Reference) */}
      {activeTab === "alphabet" && (
        <section className="mt-10">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div className="flex flex-wrap gap-1.5 p-1 bg-[#F3F1EC] border border-stone-200/80">
              {(
                [
                  { id: "all", label: "Tümü (33)" },
                  { id: "okutucu", label: "Okutucu Harfler (4)" },
                  { id: "nonJoining", label: "Sola Birleşmeyenler (7)" },
                  { id: "turkishPersian", label: "Farsça / Türkçe Ek Harfler (5)" },
                ] as Array<{ id: AlphabetFilter; label: string }>
              ).map((filter) => {
                const active = alphabetFilter === filter.id;
                return (
                  <button
                    key={filter.id}
                    type="button"
                    onClick={() => setAlphabetFilter(filter.id)}
                    className={`px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? "bg-white text-[#1B3B6F] border border-stone-200/80"
                        : "text-stone-600 hover:text-[#1A1918]"
                    }`}
                  >
                    {filter.label}
                  </button>
                );
              })}
            </div>
            <p className="font-mono text-xs text-stone-500 tabular-nums">
              {filteredAlphabet.length} harf listeleniyor
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left 7 cols: 33-letter Grid */}
            <div
              dir="rtl"
              className="lg:col-span-7 grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 gap-2.5"
            >
              {filteredAlphabet.map((letter) => {
                const isSelected = selectedLetter.id === letter.id;
                return (
                  <button
                    key={letter.id}
                    type="button"
                    onClick={() => setSelectedLetterId(letter.id)}
                    className={`p-3.5 border text-center transition-colors cursor-pointer ${
                      isSelected
                        ? "bg-[#F3F5F9] border-[#1B3B6F]"
                        : "bg-white border-stone-200 hover:border-stone-400"
                    }`}
                  >
                    <div
                      className={`font-ottoman text-4xl leading-snug ${
                        isSelected ? "text-[#1B3B6F]" : "text-[#1A1918]"
                      }`}
                    >
                      {letter.char}
                    </div>
                    <p dir="ltr" className="mt-1.5 text-xs font-medium text-[#1A1918] truncate">
                      {letter.name.split(" ")[0]}
                    </p>
                    <p dir="ltr" className="font-mono text-[10px] text-stone-500 truncate">
                      {letter.translit}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Right 5 cols: Contextual Forms Dossier */}
            <aside className="lg:col-span-5 bg-white border border-stone-200 p-6 sm:p-7 lg:sticky lg:top-24">
              <div className="flex items-baseline justify-between gap-4 pb-4 border-b border-stone-200">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-wider text-stone-500">
                    Harf İnceleme Kartı
                  </p>
                  <h2 className="font-serif text-3xl font-semibold text-[#1A1918] mt-1">
                    {selectedLetter.name}
                  </h2>
                </div>
                <span className="font-ottoman text-6xl text-[#1B3B6F] leading-none">
                  {selectedLetter.char}
                </span>
              </div>

              {/* 4 Contextual Positions (RTL order: Isolated -> Initial -> Medial -> Final) */}
              <div className="mt-5">
                <p className="font-mono text-[11px] uppercase tracking-wider text-stone-500 mb-2.5">
                  Kelimedeki Yazılış Şekilleri
                </p>
                <div className="grid grid-cols-4 gap-2 text-center">
                  {[
                    { label: "Yalın", glyph: selectedLetter.isolated },
                    { label: "Başta", glyph: selectedLetter.initial },
                    { label: "Ortada", glyph: selectedLetter.medial },
                    { label: "Sonda", glyph: selectedLetter.final },
                  ].map((form) => (
                    <div
                      key={form.label}
                      className="p-3 bg-[#F4F1EA] border border-stone-200/90"
                    >
                      <div className="font-ottoman text-3xl sm:text-4xl text-[#1A1918] leading-relaxed">
                        {form.glyph}
                      </div>
                      <p className="font-mono text-[10px] text-stone-500 mt-1">{form.label}</p>
                    </div>
                  ))}
                </div>
              </div>

              <dl className="mt-5 divide-y divide-stone-200/80 border-t border-stone-200/80 text-sm">
                <div className="py-3">
                  <dt className="font-mono text-[11px] uppercase tracking-wider text-stone-500 mb-1">
                    Ses Karşılığı · Birleşme Özelliği
                  </dt>
                  <dd className="text-[#1A1918]">
                    <span className="font-semibold">{selectedLetter.translit}</span>
                    <span className="text-stone-400 mx-2">·</span>
                    <span className="text-stone-600">
                      {selectedLetter.joinsLeft
                        ? "Sağdan ve soldan birleşir"
                        : "Yalnızca sağdan birleşir (kendinden sonra birleşmez)"}
                    </span>
                  </dd>
                </div>
                <div className="py-3">
                  <dt className="font-mono text-[11px] uppercase tracking-wider text-stone-500 mb-1">
                    İmla ve Okuma Kuralı
                  </dt>
                  <dd className="text-stone-700 leading-relaxed">{selectedLetter.rule}</dd>
                </div>
                <div className="py-3">
                  <dt className="font-mono text-[11px] uppercase tracking-wider text-stone-500 mb-1.5">
                    Örnek Kelime
                  </dt>
                  <dd className="flex items-center justify-between gap-4 bg-[#FAF9F6] border border-stone-200 p-3">
                    <div>
                      <p className="font-serif text-lg font-semibold text-[#1A1918]">
                        {selectedLetter.exampleLatin}
                      </p>
                      <p className="text-xs text-stone-500">{selectedLetter.exampleMeaning}</p>
                    </div>
                    <span className="font-ottoman text-3xl text-[#1B3B6F]">
                      {selectedLetter.exampleOttoman}
                    </span>
                  </dd>
                </div>
              </dl>

              <button
                type="button"
                onClick={() => handleTryInWriter(selectedLetter.exampleOttoman)}
                className="mt-5 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium text-white bg-[#1B3B6F] hover:bg-[#152E58] transition-colors cursor-pointer"
              >
                <span>Örnek Kelimeyi Yazı Masasında Dene</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </aside>
          </div>
        </section>
      )}

      {/* TAB 3: OKUMA VE YAZMA ALIŞTIRMALARI */}
      {activeTab === "practice" && (
        <section className="mt-10">
          {/* Controls Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1 p-1 bg-[#F3F1EC] border border-stone-200/80">
                <button
                  type="button"
                  onClick={() => {
                    setPracticeMode("reading");
                    resetExerciseInteraction();
                  }}
                  className={`px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    practiceMode === "reading"
                      ? "bg-white text-[#1B3B6F] border border-stone-200/80"
                      : "text-stone-600 hover:text-[#1A1918]"
                  }`}
                >
                  Okuma Alıştırması
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPracticeMode("writing");
                    resetExerciseInteraction();
                  }}
                  className={`px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    practiceMode === "writing"
                      ? "bg-white text-[#1B3B6F] border border-stone-200/80"
                      : "text-stone-600 hover:text-[#1A1918]"
                  }`}
                >
                  Yazma Alıştırması
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F3F1EC] border border-stone-200/80">
                {(["Tümü", "Başlangıç", "Orta", "Arşiv Metni"] as const).map((lvl) => {
                  const active = exerciseLevel === lvl;
                  return (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => {
                        setExerciseLevel(lvl);
                        setExerciseIndex(0);
                        resetExerciseInteraction();
                      }}
                      className={`px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? "bg-white text-[#1B3B6F] border border-stone-200/80"
                          : "text-stone-600 hover:text-[#1A1918]"
                      }`}
                    >
                      {lvl}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="font-mono text-xs text-stone-600 tabular-nums">
              İlerleme: {completedIds.size} / {OTTOMAN_EXERCISES.length} tamamlandı
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Main Interactive Drill Stage */}
            <div className="lg:col-span-8 bg-white border border-stone-200 p-6 sm:p-8">
              <div className="flex items-center justify-between gap-3 pb-4 border-b border-stone-200 text-xs">
                <span className="font-mono text-stone-500 tabular-nums">
                  ALIŞTIRMA {(exerciseIndex % filteredExercises.length) + 1} /{" "}
                  {filteredExercises.length} · {currentExercise.level}
                </span>
                <button
                  type="button"
                  onClick={() => setShowHint((v) => !v)}
                  className="inline-flex items-center gap-1.5 text-stone-600 hover:text-[#1B3B6F] transition-colors cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>{showHint ? "İpucunu Gizle" : "Harf İpucu Göster"}</span>
                </button>
              </div>

              {practiceMode === "reading" ? (
                /* Reading Drill */
                <div className="mt-6">
                  <div className="bg-[#F4F1EA] border border-stone-200 py-10 px-6 text-center">
                    <p className="font-ottoman text-5xl sm:text-6xl leading-relaxed text-[#1A1918]">
                      {currentExercise.ottoman}
                    </p>
                    {showHint && (
                      <div className="mt-5 pt-4 border-t border-stone-300/70 space-y-1.5">
                        <p className="font-ottoman text-2xl text-[#1B3B6F] tracking-widest">
                          {currentExercise.letters.join("  ·  ")}
                        </p>
                        <p className="text-xs text-stone-600">Anlamı: {currentExercise.meaning}</p>
                      </div>
                    )}
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleCheckPractice();
                    }}
                    className="mt-6 flex flex-col sm:flex-row gap-3"
                  >
                    <input
                      type="text"
                      value={readingAnswer}
                      onChange={(e) => {
                        setReadingAnswer(e.target.value);
                        if (checkState !== "idle") setCheckState("idle");
                      }}
                      placeholder="Bu Osmanlıca kelimenin Latin harfli okunuşunu yazın..."
                      aria-label="Okunuş cevabınız"
                      className="flex-1 px-4 py-2.5 text-sm bg-[#FAF9F6] border border-stone-300 focus:border-[#1B3B6F] focus:outline-none text-[#1A1918]"
                    />
                    <button
                      type="submit"
                      disabled={!readingAnswer.trim()}
                      className="px-5 py-2.5 text-xs font-medium text-white bg-[#1B3B6F] hover:bg-[#152E58] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Cevabı Kontrol Et
                    </button>
                  </form>
                </div>
              ) : (
                /* Writing Drill */
                <div className="mt-6">
                  <div className="bg-[#F4F1EA] border border-stone-200 py-7 px-6 text-center">
                    <p className="font-mono text-[11px] uppercase tracking-wider text-stone-500">
                      Aşağıdaki İfadeyi Osmanlıca Yazın
                    </p>
                    <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1A1918] mt-1">
                      {currentExercise.latin}
                    </h2>
                    <p className="text-xs text-stone-600 mt-1.5">{currentExercise.meaning}</p>

                    {showHint && (
                      <p className="mt-4 pt-3 border-t border-stone-300/70 font-ottoman text-2xl text-[#1B3B6F]">
                        {currentExercise.letters.join("  ·  ")}
                      </p>
                    )}
                  </div>

                  {/* Writing Input Preview */}
                  <div className="mt-5 flex items-center gap-2">
                    <input
                      type="text"
                      dir="rtl"
                      value={writingAnswer}
                      onChange={(e) => {
                        setWritingAnswer(e.target.value);
                        if (checkState !== "idle") setCheckState("idle");
                      }}
                      placeholder="Alttaki klavyeden harflere tıklayarak yazın..."
                      aria-label="Osmanlıca yazım cevabınız"
                      className="flex-1 font-ottoman text-3xl px-4 py-2.5 bg-[#FAF9F6] border border-stone-300 focus:border-[#1B3B6F] focus:outline-none text-[#1A1918] placeholder:font-sans placeholder:text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setWritingAnswer((prev) => prev.slice(0, -1))}
                      aria-label="Son harfi sil"
                      className="px-3.5 py-3 bg-[#F3F1EC] border border-stone-300 hover:border-stone-400 text-stone-700 cursor-pointer"
                    >
                      <Delete className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setWritingAnswer("");
                        setCheckState("idle");
                      }}
                      aria-label="Temizle"
                      className="px-3.5 py-3 bg-[#F3F1EC] border border-stone-300 hover:border-stone-400 text-stone-700 cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Mini Ottoman Keyboard for Writing Drill */}
                  <div
                    dir="rtl"
                    className="mt-3 grid grid-cols-7 sm:grid-cols-11 gap-1.5"
                  >
                    {OTTOMAN_ALPHABET.map((letter) => (
                      <button
                        key={letter.id}
                        type="button"
                        onClick={() => {
                          setWritingAnswer((prev) => prev + letter.char);
                          if (checkState !== "idle") setCheckState("idle");
                        }}
                        title={`${letter.name} (${letter.translit})`}
                        className="py-1.5 px-1 bg-[#FAF9F6] border border-stone-200 hover:border-[#1B3B6F] hover:bg-[#F3F5F9] text-center cursor-pointer transition-colors"
                      >
                        <span className="font-ottoman text-xl text-[#1A1918] block leading-tight">
                          {letter.char}
                        </span>
                        <span dir="ltr" className="font-mono text-[9px] text-stone-500">
                          {letter.translit.split(",")[0]}
                        </span>
                      </button>
                    ))}
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => setWritingAnswer((prev) => prev + " ")}
                      className="px-4 py-2 text-xs bg-[#F3F1EC] border border-stone-200 hover:border-[#1B3B6F] text-stone-700 cursor-pointer"
                    >
                      Boşluk Ekle
                    </button>
                    <button
                      type="button"
                      disabled={!writingAnswer.trim()}
                      onClick={handleCheckPractice}
                      className="px-5 py-2.5 text-xs font-medium text-white bg-[#1B3B6F] hover:bg-[#152E58] disabled:opacity-50 transition-colors cursor-pointer"
                    >
                      Yazımı Kontrol Et
                    </button>
                  </div>
                </div>
              )}

              {/* Feedback Banner */}
              {checkState !== "idle" && (
                <div
                  className={`mt-6 p-4 border text-sm ${
                    checkState === "correct"
                      ? "bg-[#F3F7F4] border-[#BBD3C2] text-[#1D4B2C]"
                      : "bg-[#FDF4F2] border-[#E7C6BF] text-[#7D2B1E]"
                  }`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="font-semibold flex items-center gap-1.5">
                        {checkState === "correct" ? (
                          <>
                            <Check className="w-4 h-4" />
                            <span>Doğru! {currentExercise.latin}</span>
                          </>
                        ) : (
                          <>
                            <AlertCircle className="w-4 h-4" />
                            <span>
                              Doğru yazım / okunuş: {currentExercise.latin} ({currentExercise.ottoman})
                            </span>
                          </>
                        )}
                      </p>
                      <p className="mt-1.5 text-xs opacity-90 leading-relaxed">
                        {currentExercise.grammarNote}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleNextExercise}
                      className="px-3.5 py-2 text-xs font-medium bg-white border border-stone-300 text-[#1A1918] hover:border-[#1B3B6F] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Sonraki Alıştırma
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Right 4 cols: Exercise Index List */}
            <aside className="lg:col-span-4 bg-white border border-stone-200 p-5">
              <p className="font-mono text-[11px] uppercase tracking-wider text-stone-500 pb-3 border-b border-stone-200">
                Alıştırma Listesi ({filteredExercises.length})
              </p>
              <div className="mt-3 divide-y divide-stone-200/70 max-h-[460px] overflow-y-auto">
                {filteredExercises.map((ex, idx) => {
                  const isCurrent = ex.id === currentExercise.id;
                  const isDone = completedIds.has(ex.id);
                  return (
                    <button
                      key={ex.id}
                      type="button"
                      onClick={() => {
                        setExerciseIndex(idx);
                        resetExerciseInteraction();
                      }}
                      className={`w-full py-2.5 px-2 text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                        isCurrent ? "bg-[#F3F5F9]" : "hover:bg-[#FAF9F6]"
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="font-mono text-[10px] text-stone-500">
                          {ex.level} {isDone ? "· Tamamlandı" : ""}
                        </p>
                        <p className="text-xs font-medium text-[#1A1918] truncate mt-0.5">
                          {practiceMode === "reading" && !isDone
                            ? `Alıştırma #${idx + 1}`
                            : ex.latin}
                        </p>
                      </div>
                      <span className="font-ottoman text-2xl text-[#1B3B6F] shrink-0">
                        {practiceMode === "writing" && !isDone ? "؟" : ex.ottoman}
                      </span>
                    </button>
                  );
                })}
              </div>
            </aside>
          </div>
        </section>
      )}

      {/* TAB 4: İMLA KURALLARI (Structured Orthography Reference) */}
      {activeTab === "rules" && (
        <section className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-6">
          {OTTOMAN_RULES.map((rule) => (
            <article key={rule.id} className="bg-white border border-stone-200 p-6 sm:p-7">
              <p className="font-mono text-xs text-stone-500 tracking-wider mb-1">
                KURAL {rule.index}
              </p>
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1A1918]">
                {rule.title}
              </h2>
              <p className="mt-3 text-sm text-stone-600 leading-relaxed">{rule.summary}</p>

              <div className="mt-5 pt-4 border-t border-stone-200 divide-y divide-stone-200/70">
                {rule.examples.map((ex) => (
                  <div
                    key={ex.latin}
                    className="py-3 flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#1A1918]">{ex.latin}</p>
                      <p className="text-xs text-stone-500 mt-0.5">{ex.explanation}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleTryInWriter(ex.ottoman.split("/")[0].trim())}
                      title="Yazı masasında aç"
                      className="font-ottoman text-2xl sm:text-3xl text-[#1B3B6F] hover:text-[#152E58] shrink-0 cursor-pointer"
                    >
                      {ex.ottoman}
                    </button>
                  </div>
                ))}
              </div>
            </article>
          ))}
        </section>
      )}
      {/* TAB: TRANSKRİPSİYON YARDIMCISI (Uploaded or AI-Generated Manuscripts -> Modern Turkish) */}
      {activeTab === "transcribe" && (
        <OttomanTranscriberPanel
          onSaveToNotebook={onSaveToNotebook}
          onLookupWord={(w, ctx) => void handleLookupWord(w, ctx || "", false)}
        />
      )}

      {/* Floating Contextual Ottoman Turkish Dictionary Card */}
      <OttomanContextualDictionary
        isOpen={dictOpen}
        queryWord={dictQueryWord}
        contextSentence={dictContext}
        entry={dictEntry}
        isLoading={dictLoading}
        error={dictError}
        history={dictHistory}
        isSaved={
          dictEntry
            ? dictSavedKeys.has(`${dictEntry.latinReading}|${dictEntry.ottomanScript}`)
            : false
        }
        onClose={() => setDictOpen(false)}
        onLookupWord={(word, ctx, force) => void handleLookupWord(word, ctx || "", !!force)}
        onSaveEntry={handleSaveDictionaryEntry}
      />
    </div>
  );
}

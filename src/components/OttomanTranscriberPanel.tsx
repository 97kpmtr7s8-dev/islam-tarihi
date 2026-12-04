import React, { useRef, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Check,
  Copy,
  FileText,
  Image as ImageIcon,
  Loader2,
  ScrollText,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import type {
  OttomanManuscriptSample,
  OttomanTranscriptionResult,
} from "../types/research";
import { InteractiveOttomanText } from "./OttomanContextualDictionary";

type InputMode = "upload" | "generate";

interface OttomanTranscriberPanelProps {
  onSaveToNotebook: (note: {
    title: string;
    periodLabel: string;
    content: string;
    source: string;
  }) => void;
  onLookupWord?: (word: string, context?: string) => void;
}

const SCRIPT_HINTS = [
  "Otomatik Algıla",
  "Matbu / Nesih",
  "Rik'a",
  "Ta'lik",
  "Dîvânî",
  "Sülüs",
] as const;

const DOCUMENT_TYPES = [
  "Ferman / Berat",
  "Vakfiye Kaydı",
  "Tarih Vakayinâmesi",
  "Arzuhal / Mektup",
  "Kitabe / Kütüphane Kaydı",
] as const;

const SAMPLE_TOPICS = [
  "Süleymaniye Medresesi'ne müderris tayini",
  "Bursa'da kervansaray ve kütüphane vakfı",
  "İstanbul kadısına şehir imarı ve su yolları emri",
] as const;

const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

interface UploadedImageState {
  fileName: string;
  fileSizeLabel: string;
  mimeType: "image/jpeg" | "image/png" | "image/webp";
  base64: string;
  previewUrl: string;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function prepareImageForUpload(file: File): Promise<UploadedImageState> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Görsel dosyası okunamadı."));
    reader.onload = () => {
      const dataUrl = typeof reader.result === "string" ? reader.result : "";
      if (!dataUrl) {
        reject(new Error("Görsel içeriği boş."));
        return;
      }

      const img = new window.Image();
      img.onerror = () => reject(new Error("Geçerli bir görsel dosyası yükleyin."));
      img.onload = () => {
        const maxDim = 1600;
        let width = img.naturalWidth;
        let height = img.naturalHeight;

        // If already reasonable size and <= 3.5MB, send original directly
        if (width <= maxDim && height <= maxDim && file.size <= 3.5 * 1024 * 1024) {
          const commaIdx = dataUrl.indexOf(",");
          const base64 = commaIdx !== -1 ? dataUrl.slice(commaIdx + 1) : dataUrl;
          resolve({
            fileName: file.name,
            fileSizeLabel: formatFileSize(file.size),
            mimeType: file.type as "image/jpeg" | "image/png" | "image/webp",
            base64,
            previewUrl: dataUrl,
          });
          return;
        }

        const scale = Math.min(1, maxDim / Math.max(width, height));
        width = Math.max(1, Math.round(width * scale));
        height = Math.max(1, Math.round(height * scale));

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Görsel işlenemedi."));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const compressedUrl = canvas.toDataURL("image/jpeg", 0.88);
        const commaIdx = compressedUrl.indexOf(",");
        const base64 = commaIdx !== -1 ? compressedUrl.slice(commaIdx + 1) : compressedUrl;

        resolve({
          fileName: file.name,
          fileSizeLabel: formatFileSize(file.size),
          mimeType: "image/jpeg",
          base64,
          previewUrl: compressedUrl,
        });
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export function OttomanTranscriberPanel({
  onSaveToNotebook,
  onLookupWord,
}: OttomanTranscriberPanelProps) {
  const [inputMode, setInputMode] = useState<InputMode>("upload");

  // Upload / direct text mode state
  const [uploadedImage, setUploadedImage] = useState<UploadedImageState | null>(null);
  const [manualManuscriptText, setManualManuscriptText] = useState<string>(
    "باعث تحرير حروف اولدركه\nاستانبولده كائن مدرسهٔ همايونده علم و معرفت ايله مشغول اولان طلبهٔ علومك وظيفه‌لرى وقتيله ادا اولنه."
  );
  const [scriptHint, setScriptHint] = useState<string>("Otomatik Algıla");
  const [isDragging, setIsDragging] = useState(false);

  // AI manuscript generator mode state
  const [documentType, setDocumentType] = useState<string>(DOCUMENT_TYPES[0]);
  const [topicPrompt, setTopicPrompt] = useState<string>("");
  const [generatedManuscript, setGeneratedManuscript] =
    useState<OttomanManuscriptSample | null>(null);
  const [isGeneratingManuscript, setIsGeneratingManuscript] = useState(false);

  // Transcription output state
  const [result, setResult] = useState<OttomanTranscriptionResult | null>(null);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [savedSignature, setSavedSignature] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleCopy = async (text: string, key: string) => {
    if (!text.trim()) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1600);
    } catch {
      // Clipboard blocked
    }
  };

  const handleFileSelected = async (file: File | undefined) => {
    if (!file) return;
    setError(null);

    if (file.type === "text/plain" || file.name.toLowerCase().endsWith(".txt")) {
      try {
        const textContent = await file.text();
        if (!textContent.trim()) {
          setError("Yüklenen metin dosyası boş görünüyor.");
          return;
        }
        setUploadedImage(null);
        setManualManuscriptText(textContent.trim().slice(0, 4000));
      } catch {
        setError("Metin dosyası okunamadı.");
      }
      return;
    }

    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      setError(
        "Lütfen JPG, PNG, WebP biçiminde bir el yazması görseli veya .txt metin dosyası yükleyin."
      );
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setError("Dosya boyutu 10 MB'ı aşmamalıdır.");
      return;
    }

    try {
      const prepared = await prepareImageForUpload(file);
      setUploadedImage(prepared);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Görsel yüklenirken bir sorun oluştu.");
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const droppedFile = e.dataTransfer.files?.[0];
    void handleFileSelected(droppedFile);
  };

  const handleGenerateManuscript = async () => {
    setIsGeneratingManuscript(true);
    setError(null);

    try {
      const res = await fetch("/api/ottoman/generate-manuscript", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          documentType,
          topic: topicPrompt.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "El yazması metni oluşturulamadı.");
      }

      setGeneratedManuscript(data as OttomanManuscriptSample);
      setResult(null);
      setSavedSignature(null);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Örnek el yazması üretilirken bir sorun oluştu."
      );
    } finally {
      setIsGeneratingManuscript(false);
    }
  };

  const handleTranscribe = async (overrideManuscript?: OttomanManuscriptSample) => {
    setError(null);

    const payload: {
      ottomanText?: string;
      imageBase64?: string;
      mimeType?: string;
      scriptHint?: string;
      contextNote?: string;
    } = {};

    if (overrideManuscript) {
      payload.ottomanText = overrideManuscript.ottomanManuscript;
      payload.scriptHint = overrideManuscript.scriptStyle;
      payload.contextNote = `${overrideManuscript.title} (${overrideManuscript.documentType}, ${overrideManuscript.eraLabel})`;
    } else if (inputMode === "generate") {
      if (!generatedManuscript) {
        setError("Önce yapay zeka ile bir el yazması metni oluşturun.");
        return;
      }
      payload.ottomanText = generatedManuscript.ottomanManuscript;
      payload.scriptHint = generatedManuscript.scriptStyle;
      payload.contextNote = `${generatedManuscript.title} (${generatedManuscript.documentType}, ${generatedManuscript.eraLabel})`;
    } else {
      if (uploadedImage) {
        payload.imageBase64 = uploadedImage.base64;
        payload.mimeType = uploadedImage.mimeType;
        if (manualManuscriptText.trim()) {
          payload.contextNote = `Kullanıcı ek notu: ${manualManuscriptText.trim().slice(0, 240)}`;
        }
      } else {
        const trimmed = manualManuscriptText.trim();
        if (trimmed.length < 2) {
          setError("Lütfen bir el yazması görseli yükleyin veya Osmanlıca metin girin.");
          return;
        }
        payload.ottomanText = trimmed;
      }
      if (scriptHint !== "Otomatik Algıla") {
        payload.scriptHint = scriptHint;
      }
    }

    setIsTranscribing(true);

    try {
      const res = await fetch("/api/ottoman/transcribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Transkripsiyon işlemi tamamlanamadı.");
      }

      setResult(data as OttomanTranscriptionResult);
      setSavedSignature(null);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Transkripsiyon servisiyle bağlantı kurulamadı."
      );
    } finally {
      setIsTranscribing(false);
    }
  };

  const handleSaveTranscription = () => {
    if (!result) return;
    const sig = `${result.academicTranscription.slice(0, 80)}|${result.modernTurkish.slice(0, 80)}`;
    if (savedSignature === sig) return;

    const glossarySection =
      result.glossary.length > 0
        ? `\n\nArşiv Terimleri Sözlüğü:\n${result.glossary
            .map((g) => `- ${g.reading} (${g.term}): ${g.meaning}`)
            .join("\n")}`
        : "";

    const notesSection =
      result.paleographyNotes.length > 0
        ? `\n\nPaleografya Notları:\n${result.paleographyNotes.map((n) => `- ${n}`).join("\n")}`
        : "";

    const titleCandidate =
      inputMode === "generate" && generatedManuscript
        ? generatedManuscript.title
        : uploadedImage
          ? `El Yazması Transkripsiyonu (${uploadedImage.fileName})`
          : `Osmanlıca Transkripsiyon: ${result.academicTranscription.slice(0, 48)}...`;

    onSaveToNotebook({
      title: titleCandidate,
      periodLabel: `Osmanlıca Transkripsiyon · ${result.detectedScript}`,
      content: `Özgün Osmanlıca Metin:\n${result.ottomanText}\n\nAkademik Transkripsiyon:\n${result.academicTranscription}\n\nModern Türkçe Çeviri:\n${result.modernTurkish}${glossarySection}${notesSection}`,
      source: "Osmanlıca Atölyesi — Transkripsiyon Yardımcısı",
    });
    setSavedSignature(sig);
  };

  const currentResultSignature = result
    ? `${result.academicTranscription.slice(0, 80)}|${result.modernTurkish.slice(0, 80)}`
    : null;

  return (
    <section className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Left 6 cols: Manuscript Upload OR AI Manuscript Generator */}
      <div className="lg:col-span-6 space-y-5">
        {/* Source Mode Switch */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex p-1 bg-[#F3F1EC] border border-stone-200/80">
            <button
              type="button"
              onClick={() => {
                setInputMode("upload");
                setError(null);
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                inputMode === "upload"
                  ? "bg-white text-[#1B3B6F] border border-stone-200/80"
                  : "text-stone-600 hover:text-[#1A1918]"
              }`}
            >
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>El Yazması Yükle</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setInputMode("generate");
                setError(null);
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                inputMode === "generate"
                  ? "bg-white text-[#1B3B6F] border border-stone-200/80"
                  : "text-stone-600 hover:text-[#1A1918]"
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Yapay Zeka ile Oluştur</span>
            </button>
          </div>

          <span className="font-mono text-[11px] text-stone-500">
            {inputMode === "upload" ? "Görsel (JPG/PNG) veya Metin" : "Örnek Arşiv Yazması"}
          </span>
        </div>

        {inputMode === "upload" ? (
          <div className="bg-white border border-stone-200 p-5 sm:p-6 space-y-5">
            {/* Drag & Drop File Upload Zone */}
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="font-mono text-[11px] uppercase tracking-wider text-stone-500">
                  1. El Yazması Görseli veya Belge Yükle
                </span>
                {uploadedImage && (
                  <button
                    type="button"
                    onClick={() => {
                      setUploadedImage(null);
                      if (fileInputRef.current) fileInputRef.current.value = "";
                    }}
                    className="inline-flex items-center gap-1 text-xs text-stone-500 hover:text-red-700 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Görseli Kaldır</span>
                  </button>
                )}
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,.txt,text/plain"
                onChange={(e) => void handleFileSelected(e.target.files?.[0])}
                className="sr-only"
                id="manuscript-file-input"
              />

              {uploadedImage ? (
                <div className="border border-stone-200 bg-[#F4F1EA] p-3">
                  <div className="overflow-hidden border border-stone-300/80 bg-white max-h-[300px] flex items-center justify-center">
                    <img
                      src={uploadedImage.previewUrl}
                      alt={`Yüklenen el yazması: ${uploadedImage.fileName}`}
                      referrerPolicy="no-referrer"
                      className="max-h-[300px] w-auto object-contain"
                    />
                  </div>
                  <div className="mt-2.5 flex items-center justify-between gap-2 text-xs text-stone-600">
                    <span className="inline-flex items-center gap-1.5 min-w-0 truncate">
                      <ImageIcon className="w-3.5 h-3.5 text-[#9A6324] shrink-0" />
                      <span className="truncate font-medium text-[#1A1918]">
                        {uploadedImage.fileName}
                      </span>
                    </span>
                    <span className="font-mono text-[11px] text-stone-500 shrink-0 tabular-nums">
                      {uploadedImage.fileSizeLabel}
                    </span>
                  </div>
                </div>
              ) : (
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      fileInputRef.current?.click();
                    }
                  }}
                  className={`border border-dashed p-6 text-center transition-colors cursor-pointer ${
                    isDragging
                      ? "border-[#1B3B6F] bg-[#F3F5F9]"
                      : "border-stone-300 bg-[#FAF9F6] hover:border-[#1B3B6F] hover:bg-[#F3F5F9]/40"
                  }`}
                >
                  <Upload className="w-6 h-6 text-[#9A6324] mx-auto mb-2" aria-hidden="true" />
                  <p className="text-sm font-medium text-[#1A1918]">
                    El yazması fotoğrafını sürükleyin veya cihazınızdan seçin
                  </p>
                  <p className="mt-1 text-xs text-stone-500">
                    JPG, PNG, WebP görselleri (Rik'a, Nesih, Matbu, Ta'lik) veya .txt metin dosyası
                  </p>
                </div>
              )}
            </div>

            {/* Direct Ottoman Text Area (or Optional Note when Image Uploaded) */}
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <label
                  htmlFor="transcribe-ottoman-text"
                  className="font-mono text-[11px] uppercase tracking-wider text-stone-500"
                >
                  {uploadedImage
                    ? "2. Ek Bağlam Notu (İsteğe Bağlı)"
                    : "2. Veya Osmanlıca El Yazması Metnini Yapıştırın"}
                </label>
                {!uploadedImage && manualManuscriptText && (
                  <button
                    type="button"
                    onClick={() => setManualManuscriptText("")}
                    className="text-xs text-stone-500 hover:text-[#1A1918] cursor-pointer"
                  >
                    Temizle
                  </button>
                )}
              </div>
              <textarea
                id="transcribe-ottoman-text"
                dir={uploadedImage ? "ltr" : "rtl"}
                rows={uploadedImage ? 2 : 4}
                value={manualManuscriptText}
                onChange={(e) => setManualManuscriptText(e.target.value)}
                placeholder={
                  uploadedImage
                    ? "Örn: 19. yüzyıl tapu senedi veya aile mektubu..."
                    : "Osmanlıca metni buraya yapıştırın..."
                }
                className={`w-full bg-[#FAF9F6] border border-stone-200 p-3.5 text-[#1A1918] placeholder:text-stone-400 focus:border-[#1B3B6F] focus:outline-none resize-y ${
                  uploadedImage
                    ? "text-xs leading-relaxed"
                    : "font-ottoman text-2xl sm:text-3xl leading-loose placeholder:font-sans placeholder:text-sm"
                }`}
              />
            </div>

            {/* Script Style Selector + Submit */}
            <div className="pt-4 border-t border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <label
                  htmlFor="script-hint-select"
                  className="text-xs text-stone-500 shrink-0"
                >
                  Hat Türü:
                </label>
                <select
                  id="script-hint-select"
                  value={scriptHint}
                  onChange={(e) => setScriptHint(e.target.value)}
                  className="text-xs font-medium text-[#1A1918] bg-[#FAF9F6] border border-stone-300 px-2.5 py-1.5 focus:border-[#1B3B6F] cursor-pointer"
                >
                  {SCRIPT_HINTS.map((hint) => (
                    <option key={hint} value={hint}>
                      {hint}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                disabled={isTranscribing || (!uploadedImage && !manualManuscriptText.trim())}
                onClick={() => void handleTranscribe()}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-medium text-white bg-[#1B3B6F] hover:bg-[#152E58] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isTranscribing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Transkripsiyon Yapılıyor...</span>
                  </>
                ) : (
                  <>
                    <span>Modern Türkçeye Çevir</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </div>
        ) : (
          /* Mode 2: AI-Generated Historical Ottoman Manuscript Panel */
          <div className="bg-white border border-stone-200 p-5 sm:p-6 space-y-5">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-wider text-stone-500 mb-2">
                1. Belge / El Yazması Türünü Seçin
              </p>
              <div className="flex flex-wrap gap-1.5">
                {DOCUMENT_TYPES.map((type) => {
                  const active = documentType === type;
                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setDocumentType(type)}
                      className={`px-3 py-1.5 text-xs font-medium border transition-colors cursor-pointer ${
                        active
                          ? "bg-[#1B3B6F] text-white border-[#1B3B6F]"
                          : "bg-[#FAF9F6] text-stone-700 border-stone-200 hover:border-stone-400"
                      }`}
                    >
                      {type}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label
                htmlFor="manuscript-topic-input"
                className="block font-mono text-[11px] uppercase tracking-wider text-stone-500 mb-1.5"
              >
                2. Konu / Dönem İsteği (İsteğe Bağlı)
              </label>
              <input
                id="manuscript-topic-input"
                type="text"
                value={topicPrompt}
                onChange={(e) => setTopicPrompt(e.target.value)}
                placeholder="Örn: 16. yüzyılda bir medrese kütüphanesine kitap vakfı..."
                className="w-full bg-[#FAF9F6] border border-stone-300 px-3 py-2 text-sm text-[#1A1918] placeholder:text-stone-400 focus:border-[#1B3B6F] focus:outline-none"
              />
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-500">
                <span>Örnek konular:</span>
                {SAMPLE_TOPICS.map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => setTopicPrompt(sample)}
                    className="text-stone-700 hover:text-[#1B3B6F] underline decoration-stone-300 hover:decoration-[#1B3B6F] underline-offset-2 cursor-pointer"
                  >
                    {sample}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <p className="text-xs text-stone-500">
                Yapay zeka klasik üslupta özgün Osmanlıca belge metni hazırlar.
              </p>
              <button
                type="button"
                disabled={isGeneratingManuscript}
                onClick={() => void handleGenerateManuscript()}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#9A6324] hover:bg-[#7D4F1B] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isGeneratingManuscript ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>El Yazması Hazırlanıyor...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>El Yazması Metni Oluştur</span>
                  </>
                )}
              </button>
            </div>

            {/* Generated Parchment Manuscript Folio Preview */}
            {generatedManuscript && (
              <div className="mt-4 bg-[#F4EFE3] border border-[#D8CEBA] p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-[#D8CEBA]">
                  <div>
                    <p className="font-mono text-[10.5px] uppercase tracking-wider text-[#9A6324]">
                      {generatedManuscript.documentType} · {generatedManuscript.scriptStyle}
                    </p>
                    <h3 className="font-serif text-xl font-semibold text-[#1A1918] mt-0.5">
                      {generatedManuscript.title}
                    </h3>
                    <p className="text-[11px] text-stone-600 mt-0.5">
                      {generatedManuscript.eraLabel}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopy(generatedManuscript.ottomanManuscript, "gen-manuscript")
                    }
                    className="inline-flex items-center gap-1 text-xs text-stone-600 hover:text-[#1B3B6F] cursor-pointer"
                  >
                    {copiedKey === "gen-manuscript" ? (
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
                </div>

                <div
                  dir="rtl"
                  className="font-ottoman text-2xl sm:text-3xl leading-[2.1] text-[#1A1918] whitespace-pre-line bg-[#FAF6EC] border border-[#E3DAC8] p-4"
                >
                  {onLookupWord ? (
                    <InteractiveOttomanText
                      text={generatedManuscript.ottomanManuscript}
                      onWordClick={(w, ctx) => onLookupWord(w, ctx)}
                    />
                  ) : (
                    generatedManuscript.ottomanManuscript
                  )}
                </div>

                {generatedManuscript.archivalNote && (
                  <p className="text-xs text-stone-600 leading-relaxed font-serif italic">
                    {generatedManuscript.archivalNote}
                  </p>
                )}

                <button
                  type="button"
                  disabled={isTranscribing}
                  onClick={() => void handleTranscribe(generatedManuscript)}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium text-white bg-[#1B3B6F] hover:bg-[#152E58] disabled:opacity-50 transition-colors cursor-pointer"
                >
                  {isTranscribing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Transkripsiyon ve Çeviri Hazırlanıyor...</span>
                    </>
                  ) : (
                    <>
                      <span>Bu Yazmayı Transkribe Et ve Modern Türkçeye Çevir</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Right 6 cols: Transcription & Modern Turkish Translation Dossier */}
      <aside className="lg:col-span-6 bg-white border border-stone-200 p-6 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-stone-200">
          <div className="flex items-center gap-2">
            <ScrollText className="w-4 h-4 text-[#9A6324]" aria-hidden="true" />
            <span className="font-mono text-[11px] uppercase tracking-wider text-stone-500">
              Transkripsiyon ve Modern Türkçe Çeviri
            </span>
          </div>
          {result && (
            <button
              type="button"
              onClick={handleSaveTranscription}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 hover:text-[#1B3B6F] transition-colors cursor-pointer"
            >
              {savedSignature === currentResultSignature ? (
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

        {error && (
          <div
            role="alert"
            className="mt-5 p-4 bg-[#FDF4F2] border border-[#E7C6BF] text-xs text-[#7D2B1E] flex items-start gap-2.5"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {isTranscribing ? (
          <div className="py-16 text-center space-y-3">
            <Loader2 className="w-6 h-6 animate-spin text-[#1B3B6F] mx-auto" />
            <p className="font-serif text-xl text-[#1A1918]">
              El yazması okunuyor ve modern Türkçeye çevriliyor...
            </p>
            <p className="text-xs text-stone-500">
              Hat yapısı, akademik transkripsiyon ve arşiv terimleri çözümleniyor.
            </p>
          </div>
        ) : result ? (
          <div className="mt-5 space-y-6">
            {/* Detected Script Info */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-mono text-[11px] text-[#9A6324] font-semibold uppercase tracking-wider">
                Hat / Belge Niteliği: {result.detectedScript}
              </span>
            </div>

            {/* 1. Modern Turkish Translation (Primary Output) */}
            <div className="bg-[#F3F5F9] border border-[#1B3B6F]/25 border-l-2 border-l-[#1B3B6F] p-5">
              <div className="flex items-center justify-between gap-2 pb-2.5 mb-2.5 border-b border-[#1B3B6F]/15">
                <span className="font-mono text-[10.5px] uppercase tracking-wider text-[#1B3B6F] font-semibold">
                  Günümüz Modern Türkçesi Çevirisi
                </span>
                <button
                  type="button"
                  onClick={() => handleCopy(result.modernTurkish, "modern-tr")}
                  className="inline-flex items-center gap-1 text-xs text-stone-600 hover:text-[#1B3B6F] cursor-pointer"
                >
                  {copiedKey === "modern-tr" ? (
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
              </div>
              <p className="text-[15px] text-[#1A1918] leading-relaxed whitespace-pre-line">
                {result.modernTurkish}
              </p>
            </div>

            {/* 2. Academic Latin Transcription */}
            <div className="bg-[#FAF9F6] border border-stone-200 p-4">
              <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-stone-200/80">
                <span className="font-mono text-[10.5px] uppercase tracking-wider text-stone-500">
                  Akademik Transkripsiyon (Latin Harfli Okunuş)
                </span>
                <button
                  type="button"
                  onClick={() => handleCopy(result.academicTranscription, "acad-tr")}
                  className="inline-flex items-center gap-1 text-xs text-stone-600 hover:text-[#1B3B6F] cursor-pointer"
                >
                  {copiedKey === "acad-tr" ? (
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
              </div>
              <p className="font-serif text-[15.5px] text-stone-800 leading-relaxed whitespace-pre-line">
                {onLookupWord ? (
                  <InteractiveOttomanText
                    text={result.academicTranscription}
                    onWordClick={(w, ctx) => onLookupWord(w, ctx)}
                  />
                ) : (
                  result.academicTranscription
                )}
              </p>
            </div>

            {/* 3. Extracted Ottoman Script (Especially useful for uploaded manuscript images) */}
            {result.ottomanText && (
              <div className="bg-[#F4F1EA] border border-stone-200 p-4">
                <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-stone-300/70">
                  <span className="font-mono text-[10.5px] uppercase tracking-wider text-stone-600">
                    Okunan Özgün Osmanlıca Metin
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy(result.ottomanText, "orig-ott")}
                    className="inline-flex items-center gap-1 text-xs text-stone-600 hover:text-[#1B3B6F] cursor-pointer"
                  >
                    {copiedKey === "orig-ott" ? (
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
                </div>
                <p
                  dir="rtl"
                  className="font-ottoman text-2xl leading-[2] text-[#1A1918] whitespace-pre-line"
                >
                  {onLookupWord ? (
                    <InteractiveOttomanText
                      text={result.ottomanText}
                      onWordClick={(w, ctx) => onLookupWord(w, ctx)}
                    />
                  ) : (
                    result.ottomanText
                  )}
                </p>
              </div>
            )}

            {/* 4. Line-by-Line Parallel Comparison */}
            {result.lineByLine.length > 0 && (
              <div className="pt-2 border-t border-stone-200">
                <p className="font-mono text-[11px] uppercase tracking-wider text-stone-500 mb-3">
                  Satır Satır Karşılaştırmalı Döküm
                </p>
                <div className="space-y-2.5">
                  {result.lineByLine.map((row, idx) => (
                    <div
                      key={idx}
                      className="p-3.5 bg-[#FAF9F6] border border-stone-200/90 space-y-1.5"
                    >
                      <div className="flex items-baseline justify-between gap-3">
                        <span className="font-mono text-[10px] text-[#9A6324] tabular-nums shrink-0">
                          SATIR {String(idx + 1).padStart(2, "0")}
                        </span>
                        <p
                          dir="rtl"
                          className="font-ottoman text-xl text-[#1A1918] leading-relaxed text-right"
                        >
                          {onLookupWord ? (
                            <InteractiveOttomanText
                              text={row.ottoman}
                              contextSentence={`${row.ottoman} (${row.transcription})`}
                              onWordClick={(w, ctx) => onLookupWord(w, ctx)}
                            />
                          ) : (
                            row.ottoman
                          )}
                        </p>
                      </div>
                      <p className="font-serif italic text-xs text-[#1B3B6F] leading-relaxed">
                        {onLookupWord ? (
                          <InteractiveOttomanText
                            text={row.transcription}
                            contextSentence={`${row.transcription} — ${row.modern}`}
                            onWordClick={(w, ctx) => onLookupWord(w, ctx)}
                          />
                        ) : (
                          row.transcription
                        )}
                      </p>
                      <p className="text-xs text-stone-700 leading-relaxed">{row.modern}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 5. Archival Glossary */}
            {result.glossary.length > 0 && (
              <div className="pt-3 border-t border-stone-200">
                <p className="font-mono text-[11px] uppercase tracking-wider text-stone-500 mb-2.5">
                  Belgedeki Arşiv ve Osmanlıca Terimler
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {result.glossary.map((item, idx) => (
                    <button
                      key={`${item.reading}-${idx}`}
                      type="button"
                      onClick={() =>
                        onLookupWord?.(item.term || item.reading, `${item.reading}: ${item.meaning}`)
                      }
                      className="text-left p-2.5 bg-[#FAF9F6] border border-stone-200/80 hover:border-[#8B5E2B] transition-colors text-xs cursor-pointer"
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-semibold text-[#1A1918]">{item.reading}</span>
                        <span className="font-ottoman text-lg text-[#1B3B6F] leading-none">
                          {item.term}
                        </span>
                      </div>
                      <p className="text-[11px] text-stone-600 mt-1 leading-snug">
                        {item.meaning}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* 6. Paleography Notes */}
            {result.paleographyNotes.length > 0 && (
              <div className="pt-3 border-t border-stone-200">
                <p className="font-mono text-[11px] uppercase tracking-wider text-stone-500 mb-2">
                  Paleografya ve Okuma Notları
                </p>
                <ul className="space-y-1.5 text-xs text-stone-700 leading-relaxed">
                  {result.paleographyNotes.map((note, idx) => (
                    <li key={idx} className="flex gap-2">
                      <span className="font-mono text-[#9A6324] shrink-0">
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
              El yazması belgeleri okuyun, transkribe edin ve modern Türkçeye aktarın.
            </p>
            <p className="text-sm text-stone-600 leading-relaxed">
              Soldaki panelden cihazınızdaki bir Osmanlıca el yazması görselini (ferman, mektup,
              tapu, matbu sayfa) yükleyebilir, elinizdeki Osmanlıca metni yapıştırabilir veya{" "}
              <strong className="text-[#1A1918]">Yapay Zeka ile Oluştur</strong> sekmesinden
              örnek bir arşiv belgesi üreterek satır satır transkripsiyon ve modern Türkçe çeviri
              alabilirsiniz.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <div className="p-3.5 bg-[#FAF9F6] border border-stone-200/90">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#1A1918]">
                  <ImageIcon className="w-3.5 h-3.5 text-[#9A6324]" />
                  <span>Görselden Okuma</span>
                </div>
                <p className="mt-1 text-[11.5px] text-stone-600 leading-relaxed">
                  JPG, PNG veya WebP el yazması görsellerini satır satır tanır ve okunuşunu çıkarır.
                </p>
              </div>
              <div className="p-3.5 bg-[#FAF9F6] border border-stone-200/90">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#1A1918]">
                  <FileText className="w-3.5 h-3.5 text-[#1B3B6F]" />
                  <span>Sözlük ve Defter Kaydı</span>
                </div>
                <p className="mt-1 text-[11.5px] text-stone-600 leading-relaxed">
                  Çeviriyle birlikte terimler sözlüğü ve paleografya notlarını Araştırma Defteri'ne
                  kaydedebilirsiniz.
                </p>
              </div>
            </div>
          </div>
        )}
      </aside>
    </section>
  );
}

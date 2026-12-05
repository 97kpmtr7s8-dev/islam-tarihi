declare global {
  interface Window {
    Tesseract?: {
      recognize: (
        image: string,
        langs: string,
        options?: Record<string, unknown>
      ) => Promise<{ data: { text: string } }>;
    };
  }
}

let tesseractScriptPromise: Promise<void> | null = null;

function loadTesseractFromCdn(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (window.Tesseract) return Promise.resolve();
  if (tesseractScriptPromise) return tesseractScriptPromise;

  tesseractScriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js";
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Tesseract OCR betiği yüklenemedi."));
    document.head.appendChild(script);
  });

  return tesseractScriptPromise;
}

export async function extractArabicScriptFromImage(
  imageBase64: string,
  mimeType = "image/png"
): Promise<string> {
  try {
    await loadTesseractFromCdn();
    if (!window.Tesseract) return "";

    const dataUrl = imageBase64.startsWith("data:")
      ? imageBase64
      : `data:${mimeType};base64,${imageBase64}`;

    const result = await window.Tesseract.recognize(dataUrl, "ara");
    return (result?.data?.text || "").trim();
  } catch {
    return "";
  }
}
import { GoogleGenAI, Type } from "@google/genai";

const STORAGE_KEY = "mizan_gemini_api_key";
const PRIMARY_MODEL = "gemini-2.5-flash";
const FALLBACK_MODEL = "gemini-2.0-flash";

export function getStoredApiKey(): string {
  try {
    return (localStorage.getItem(STORAGE_KEY) || "").trim();
  } catch {
    return "";
  }
}

export function setStoredApiKey(key: string): void {
  try {
    localStorage.setItem(STORAGE_KEY, key.trim());
  } catch {
    // ignore
  }
}

function promptApiKeyModal(): Promise<string> {
  return new Promise((resolve, reject) => {
    const existing = document.getElementById("gemini-key-modal");
    if (existing) existing.remove();

    const overlay = document.createElement("div");
    overlay.id = "gemini-key-modal";
    overlay.style.cssText =
      "position:fixed;inset:0;z-index:99999;background:rgba(26,25,24,0.65);display:flex;align-items:center;justify-content:center;padding:16px;font-family:system-ui,-apple-system,sans-serif;";

    overlay.innerHTML = `
      <div style="background:#FAF9F6;border:1px solid #d6d3d1;max-width:420px;width:100%;padding:24px;box-shadow:0 20px 25px -5px rgba(0,0,0,0.2);">
        <h3 style="margin:0 0 8px;font-size:18px;font-weight:600;color:#1A1918;">Gemini API Anahtarı Gerekli</h3>
        <p style="margin:0 0 14px;font-size:13px;line-height:1.5;color:#57534e;">
          GitHub Pages üzerinde yapay zeka özelliklerini kullanmak için Google AI Studio API anahtarınızı girin. Anahtar yalnızca tarayıcınızda saklanır.
        </p>
        <input id="gemini-key-input" type="password" placeholder="AIzaSy..." value="${getStoredApiKey()}"
          style="width:100%;box-sizing:border-box;padding:10px 12px;border:1px solid #a8a29e;background:#fff;font-size:14px;margin-bottom:14px;" />
        <div style="display:flex;justify-content:flex-end;gap:8px;">
          <button id="gemini-key-cancel" type="button"
            style="padding:8px 14px;border:1px solid #d6d3d1;background:#fff;color:#44403c;font-size:13px;cursor:pointer;">Vazgeç</button>
          <button id="gemini-key-save" type="button"
            style="padding:8px 16px;border:none;background:#1B3B6F;color:#fff;font-size:13px;font-weight:500;cursor:pointer;">Kaydet ve Devam Et</button>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);
    const input = document.getElementById("gemini-key-input") as HTMLInputElement;
    const cancelBtn = document.getElementById("gemini-key-cancel") as HTMLButtonElement;
    const saveBtn = document.getElementById("gemini-key-save") as HTMLButtonElement;

    input?.focus();

    cancelBtn.onclick = () => {
      overlay.remove();
      reject(new Error("API anahtarı girilmedi."));
    };

    saveBtn.onclick = () => {
      const val = input.value.trim();
      if (!val) {
        input.style.borderColor = "#dc2626";
        return;
      }
      setStoredApiKey(val);
      overlay.remove();
      resolve(val);
    };
  });
}

async function getClient(): Promise<GoogleGenAI> {
  let apiKey = getStoredApiKey();
  if (!apiKey) {
    apiKey = await promptApiKeyModal();
  }
  return new GoogleGenAI({ apiKey });
}

function cleanJson(raw: string): string {
  const trimmed = (raw || "{}")
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  const first = trimmed.indexOf("{");
  const last = trimmed.lastIndexOf("}");
  return first !== -1 && last > first ? trimmed.slice(first, last + 1) : trimmed;
}

async function generateWithFallback(
  ai: GoogleGenAI,
  params: {
    contents: unknown;
    systemInstruction: string;
    responseSchema?: unknown;
    useSearch?: boolean;
  }
) {
  const attempts: Array<{ model: string; useSearch: boolean }> = [
    ...(params.useSearch ? [{ model: PRIMARY_MODEL, useSearch: true }] : []),
    { model: PRIMARY_MODEL, useSearch: false },
    { model: FALLBACK_MODEL, useSearch: false },
  ];

  let lastErr: unknown;

  for (const step of attempts) {
    try {
      return await ai.models.generateContent({
        model: step.model,
        contents: params.contents as string,
        config: {
          systemInstruction: params.systemInstruction,
          ...(params.responseSchema
            ? {
                responseMimeType: "application/json",
                responseSchema: params.responseSchema as Record<string, unknown>,
              }
            : {}),
          ...(step.useSearch ? { tools: [{ googleSearch: {} }] } : {}),
        },
      });
    } catch (err) {
      lastErr = err;
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes("API_KEY_INVALID") || msg.includes("403") || msg.includes("401")) {
        setStoredApiKey("");
        throw new Error("API anahtarı geçersiz. Lütfen tekrar deneyip doğru anahtarı girin.");
      }
    }
  }
  throw lastErr;
}

async function handleApiRoute(pathname: string, body: Record<string, unknown>): Promise<unknown> {
  const ai = await getClient();

  if (pathname.endsWith("/api/research")) {
    const query = String(body.query || "").trim();
    const lens = String(body.lens || "general");
    const era = String(body.era || "all");
    const followUpContext = String(body.followUpContext || "").trim();
    const useWebGrounding = body.useWebGrounding !== false;

    const lensInstructions: Record<string, string> = {
      general:
        "Kapsamlı akademik inceleme hazırla: tarihsel arka plan, olayın veya kurumun gelişimi, siyasi-sosyal etkileri ve uzun vadeli mirasını dengeli biçimde ele al.",
      sources:
        "Kaynak ve rivayet analizi odağında yaz: Taberî, İbn Hişam, Belâzurî, Mes'ûdî, İbnü'l-Esîr, İbn Haldun, Zehebî veya modern TDV İslam Ansiklopedisi gibi klasik ve çağdaş kaynaklardaki farklı yaklaşımları, rivayet tenkidini ve tarih yazımındaki nüansları vurgula.",
      comparative:
        "Karşılaştırmalı tarih perspektifiyle incele: konuyu çağdaş veya ardıl İslam devletleri ve çevre medeniyetlerle (Bizans, Sasani, Ortaçağ Avrupası vb.) kurumsal, ilmi ve siyasi açıdan mukayese et.",
      chronology:
        "Kronolojik ve yapısal özet hazırla: dönüm noktalarını Hicrî ve Miladî tarihleriyle aşama aşama analiz et, neden-sonuç zincirini açıkça kur.",
    };

    const eraLabels: Record<string, string> = {
      all: "Tüm İslam Tarihi Dönemleri",
      "asr-i-saadet": "Asr-ı Saadet ve Hulefa-yi Raşidin (571–661)",
      emeviler: "Emeviler Dönemi (661–750)",
      abbasiler: "Abbasiler ve Klasik Bilim Çağı (750–1258)",
      endulus: "Endülüs ve Mağrib Medeniyeti (711–1492)",
      selcuklu: "Selçuklular, Eyyubiler ve Memlükler (1037–1517)",
      osmanli: "Osmanlı, Timur ve Babür Klasik Çağı (1299–1924)",
    };

    const systemInstruction = `Sen kıdemli bir İslam tarihi akademisyeni ve arşiv araştırmacısısın. Kullanıcıya Türkçe, nesnel, akademik titizliğe sahip, kaynaklara dayalı ve okunabilir bir araştırma dosyası hazırlıyorsun.
- Türkiye Diyanet Vakfı İslâm Ansiklopedisi'ni ([https://islamansiklopedisi.org.tr/](https://islamansiklopedisi.org.tr/)) temel akademik başvuru kaynağı olarak kullan.
- Tarihleri mümkün olduğunca Hicrî ve Miladî olarak birlikte ver (ör. H. 132 / M. 750).
- Metni iyi yapılandırılmış Markdown başlıklarıyla (##) böl.
- En sonda MUTLAKA tek bir satırda "---META_JSON---" ayırıcısı koy ve hemen ardından yalnızca geçerli bir JSON nesnesi ver:
{
  "title": "Araştırma dosyasının editoryal başlığı",
  "subtitle": "Tek cümlelik akademik alt başlık",
  "periodLabel": "Örn: Abbasi Dönemi · H. 215 / M. 830",
  "pullQuote": "Metnin ana fikrini özetleyen çarpıcı bir değerlendirme cümlesi",
  "keyDates": [{ "hijri": "H. 132", "miladi": "750", "label": "Kısa olay açıklaması" }],
  "classicalSources": [{ "author": "TDV İslâm Ansiklopedisi", "work": "İlgili Madde Adı", "note": "Akademik başvuru özeti" }],
  "keyFigures": ["Kişi 1", "Kişi 2"],
  "followUpQuestions": ["Derinleştirici takip sorusu 1?", "Der
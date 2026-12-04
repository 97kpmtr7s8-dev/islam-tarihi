import { GoogleGenAI, Type } from "@google/genai";
import { handleFreeArchiveRoute } from "./freeArchive";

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
    const clean = key.trim();
    if (clean) localStorage.setItem(STORAGE_KEY, clean);
    else localStorage.removeItem(STORAGE_KEY);
    window.dispatchEvent(new Event("mizan-api-key-changed"));
  } catch {
    // ignore
  }
}

export function promptApiKeyModal(): Promise<string> {
  return new Promise((resolve) => {
    const existing = document.getElementById("gemini-key-modal");
    if (existing) existing.remove();

    const currentKey = getStoredApiKey();
    const overlay = document.createElement("div");
    overlay.id = "gemini-key-modal";
    overlay.style.cssText =
      "position:fixed;inset:0;z-index:99999;background:rgba(26,25,24,0.65);display:flex;align-items:center;justify-content:center;padding:16px;font-family:system-ui,-apple-system,sans-serif;";

    overlay.innerHTML = [
      '<div style="background:#FAF9F6;border:1px solid #d6d3d1;max-width:430px;width:100%;padding:24px;box-shadow:0 20px 25px -5px rgba(0,0,0,0.2);">',
      '<h3 style="margin:0 0 8px;font-size:18px;font-weight:600;color:#1A1918;">Çalışma Modu ve API Anahtarı</h3>',
      '<p style="margin:0 0 14px;font-size:13px;line-height:1.5;color:#57534e;">Anahtar girmezseniz uygulama <strong>Ücretsiz Açık Arşiv Modunda</strong> kotasız çalışır. İsterseniz kendi Gemini anahtarınızı ekleyebilirsiniz.</p>',
      '<div style="position:relative;margin-bottom:14px;">',
      '<input id="gemini-key-input" type="password" placeholder="AIzaSy... (İsteğe bağlı)" style="width:100%;box-sizing:border-box;padding:10px 64px 10px 12px;border:1px solid #a8a29e;background:#fff;font-size:14px;font-family:monospace;" />',
      '<button id="gemini-key-toggle" type="button" style="position:absolute;right:8px;top:50%;transform:translateY(-50%);padding:4px 8px;border:1px solid #d6d3d1;background:#f5f5f4;color:#44403c;font-size:11px;cursor:pointer;">Göster</button>',
      "</div>",
      '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">',
      '<button id="gemini-key-free" type="button" style="padding:8px 12px;border:1px solid #d6d3d1;background:#f5f5f4;color:#1A1918;font-size:12px;cursor:pointer;">Anahtarsız Kullan</button>',
      '<div style="display:flex;gap:8px;margin-left:auto;">',
      '<button id="gemini-key-cancel" type="button" style="padding:8px 14px;border:1px solid #d6d3d1;background:#fff;color:#44403c;font-size:13px;cursor:pointer;">Kapat</button>',
      '<button id="gemini-key-save" type="button" style="padding:8px 16px;border:none;background:#1B3B6F;color:#fff;font-size:13px;font-weight:500;cursor:pointer;">Kaydet</button>',
      "</div></div></div>",
    ].join("");

    document.body.appendChild(overlay);
    const input = document.getElementById("gemini-key-input") as HTMLInputElement;
    const toggleBtn = document.getElementById("gemini-key-toggle") as HTMLButtonElement;
    const freeBtn = document.getElementById("gemini-key-free") as HTMLButtonElement;
    const cancelBtn = document.getElementById("gemini-key-cancel") as HTMLButtonElement;
    const saveBtn = document.getElementById("gemini-key-save") as HTMLButtonElement;

    if (input) input.value = currentKey;

    toggleBtn.onclick = () => {
      const hidden = input.type === "password";
      input.type = hidden ? "text" : "password";
      toggleBtn.textContent = hidden ? "Gizle" : "Göster";
    };

    freeBtn.onclick = () => {
      setStoredApiKey("");
      overlay.remove();
      resolve("");
    };

    cancelBtn.onclick = () => {
      overlay.remove();
      resolve(getStoredApiKey());
    };

    saveBtn.onclick = () => {
      const val = input.value.trim();
      setStoredApiKey(val);
      overlay.remove();
      resolve(val);
    };
  });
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

async function generateWithGemini(
  ai: GoogleGenAI,
  params: { contents: unknown; systemInstruction: string; responseSchema?: unknown; useSearch?: boolean }
) {
  const attempts = [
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
            ? { responseMimeType: "application/json", responseSchema: params.responseSchema as Record<string, unknown> }
            : {}),
          ...(step.useSearch ? { tools: [{ googleSearch: {} }] } : {}),
        },
      });
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr;
}

export async function handleApiRoute(
  pathname: string,
  body: Record<string, unknown>
): Promise<unknown> {
  const apiKey = getStoredApiKey();
  if (!apiKey) {
    return handleFreeArchiveRoute(pathname, body);
  }

  try {
    const ai = new GoogleGenAI({ apiKey });

    if (pathname.endsWith("/api/research")) {
      const query = String(body.query || "").trim();
      const lens = String(body.lens || "general");
      const era = String(body.era || "all");
      const response = await generateWithGemini(ai, {
        contents: `Araştırma Sorusu: ${query}\nOdak: ${lens}\nDönem: ${era}`,
        systemInstruction:
          'İslam tarihi uzmanı olarak Türkçe akademik araştırma dosyası yaz. Tarihleri Hicrî/Miladî birlikte ver. En sona tek satırda "---META_JSON---" ve ardından {"title":"...","subtitle":"...","periodLabel":"...","pullQuote":"...","keyDates":[{"hijri":"H. 1","miladi":"622","label":"..."}],"classicalSources":[{"author":"TDV İslâm Ansiklopedisi","work":"...","note":"..."}],"keyFigures":["..."],"followUpQuestions":["..."]} JSON nesnesini ekle.',
        useSearch: body.useWebGrounding !== false,
      });

      const rawText = response?.text ?? "";
      const delimiter = "---META_JSON---";
      const idx = rawText.indexOf(delimiter);
      let markdown = rawText.trim();
      let meta: Record<string, unknown> = { title: query };
      if (idx !== -1) {
        markdown = rawText.slice(0, idx).trim();
        try {
          meta = JSON.parse(cleanJson(rawText.slice(idx + delimiter.length)));
        } catch {
          // ignore
        }
      }
      return {
        query,
        lens,
        era,
        markdown,
        meta,
        webSources: [],
        tdvSources: [],
        tdvSearchUrl: `[https://islamansiklopedisi.org.tr/arama/?q=$](https://islamansiklopedisi.org.tr/arama/?q=$){encodeURIComponent(query)}`,
        generatedAt: new Date().toISOString(),
      };
    }

    if (pathname.endsWith("/api/book-overview")) {
      const bookTitle = String(body.bookTitle || "").trim();
      const authorName = String(body.authorName || "").trim();
      const response = await generateWithGemini(ai, {
        contents: `Eser: ${bookTitle}\nMüellif: ${authorName}`,
        systemInstruction: "Eseri 3-4 cümlelik tek bir akademik Türkçe paragrafla özetle.",
        responseSchema: {
          type: Type.OBJECT,
          properties: { summary: { type: Type.STRING } },
          required: ["summary"],
        },
      });
      const parsed = JSON.parse(cleanJson(response?.text ?? "{}"));
      return { bookTitle, authorName, summary: parsed.summary || "" };
    }

    return handleFreeArchiveRoute(pathname, body);
  } catch {
    return handleFreeArchiveRoute(pathname, body);
  }
}

export function installClientApiInterceptor(): void {
  if (
    typeof window === "undefined" ||
    (window as unknown as { __clientApiInstalled?: boolean }).__clientApiInstalled
  ) {
    return;
  }
  (window as unknown as { __clientApiInstalled?: boolean }).__clientApiInstalled = true;

  const originalFetch = window.fetch.bind(window);

  window.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const urlStr = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;

    if (urlStr.includes("/api/")) {
      try {
        const body = init?.body ? JSON.parse(String(init.body)) : {};
        const data = await handleApiRoute(urlStr, body);
        return new Response(JSON.stringify(data), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      } catch (err) {
        const message = err instanceof Error ? err.message : "Beklenmeyen bir hata oluştu.";
        return new Response(JSON.stringify({ error: message }), {
          status: 500,
          headers: { "Content-Type": "application/json" },
        });
      }
    }

    return originalFetch(input, init);
  };
}
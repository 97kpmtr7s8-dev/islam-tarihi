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
    const clean = key.trim();
    if (clean) {
      localStorage.setItem(STORAGE_KEY, clean);
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
    window.dispatchEvent(new Event("mizan-api-key-changed"));
  } catch {
    // ignore
  }
}

export function promptApiKeyModal(): Promise<string> {
  return new Promise((resolve, reject) => {
    const existing = document.getElementById("gemini-key-modal");
    if (existing) existing.remove();

    const currentKey = getStoredApiKey();
    const overlay = document.createElement("div");
    overlay.id = "gemini-key-modal";
    overlay.style.cssText =
      "position:fixed;inset:0;z-index:99999;background:rgba(26,25,24,0.65);display:flex;align-items:center;justify-content:center;padding:16px;font-family:system-ui,-apple-system,sans-serif;";

    overlay.innerHTML = [
      '<div style="background:#FAF9F6;border:1px solid #d6d3d1;max-width:430px;width:100%;padding:24px;box-shadow:0 20px 25px -5px rgba(0,0,0,0.2);">',
      '<h3 style="margin:0 0 8px;font-size:18px;font-weight:600;color:#1A1918;">Gemini API Anahtarı Ayarları</h3>',
      '<p style="margin:0 0 14px;font-size:13px;line-height:1.5;color:#57534e;">Google AI Studio API anahtarınızı görüntüleyebilir, değiştirebilir veya silebilirsiniz. Anahtar yalnızca bu tarayıcıda saklanır.</p>',
      '<div style="position:relative;margin-bottom:14px;">',
      '<input id="gemini-key-input" type="password" placeholder="AIzaSy..." style="width:100%;box-sizing:border-box;padding:10px 64px 10px 12px;border:1px solid #a8a29e;background:#fff;font-size:14px;font-family:monospace;" />',
      '<button id="gemini-key-toggle" type="button" style="position:absolute;right:8px;top:50%;transform:translateY(-50%);padding:4px 8px;border:1px solid #d6d3d1;background:#f5f5f4;color:#44403c;font-size:11px;cursor:pointer;">Göster</button>',
      "</div>",
      '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">',
      currentKey
        ? '<button id="gemini-key-clear" type="button" style="padding:8px 12px;border:1px solid #fecaca;background:#fef2f2;color:#991b1b;font-size:12px;cursor:pointer;">Anahtarı Sil</button>'
        : "<span></span>",
      '<div style="display:flex;gap:8px;margin-left:auto;">',
      '<button id="gemini-key-cancel" type="button" style="padding:8px 14px;border:1px solid #d6d3d1;background:#fff;color:#44403c;font-size:13px;cursor:pointer;">Kapat</button>',
      '<button id="gemini-key-save" type="button" style="padding:8px 16px;border:none;background:#1B3B6F;color:#fff;font-size:13px;font-weight:500;cursor:pointer;">Kaydet</button>',
      "</div></div></div>",
    ].join("");

    document.body.appendChild(overlay);
    const input = document.getElementById("gemini-key-input") as HTMLInputElement;
    const toggleBtn = document.getElementById("gemini-key-toggle") as HTMLButtonElement;
    const clearBtn = document.getElementById("gemini-key-clear") as HTMLButtonElement | null;
    const cancelBtn = document.getElementById("gemini-key-cancel") as HTMLButtonElement;
    const saveBtn = document.getElementById("gemini-key-save") as HTMLButtonElement;

    if (input) {
      input.value = currentKey;
      input.focus();
    }

    toggleBtn.onclick = () => {
      if (input.type === "password") {
        input.type = "text";
        toggleBtn.textContent = "Gizle";
      } else {
        input.type = "password";
        toggleBtn.textContent = "Göster";
      }
    };

    if (clearBtn) {
      clearBtn.onclick = () => {
        setStoredApiKey("");
        overlay.remove();
        resolve("");
      };
    }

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
  if (!apiKey) {
    throw new Error("API anahtarı girilmedi.");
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
        throw new Error("API anahtarı geçersiz. Üst menüdeki Anahtar butonundan yeni bir anahtar girin.");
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
      general: "Kapsamlı akademik inceleme hazırla: tarihsel arka plan, gelişim, etkiler ve miras.",
      sources: "Kaynak ve rivayet analizi odağında yaz: Taberî, İbn Hişam, Belâzurî, İbn Haldun ve TDV İslam Ansiklopedisi yaklaşımlarını vurgula.",
      comparative: "Karşılaştırmalı tarih perspektifiyle incele: çağdaş veya ardıl devlet ve medeniyetlerle mukayese et.",
      chronology: "Kronolojik ve yapısal özet hazırla: dönüm noktalarını Hicrî ve Miladî tarihleriyle aşama aşama analiz et.",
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

    const systemInstruction = [
      "Sen kıdemli bir İslam tarihi akademisyeni ve arşiv araştırmacısısın. Türkçe, nesnel ve kaynaklara dayalı bir araştırma dosyası hazırla.",
      "- TDV İslâm Ansiklopedisi'ni ([https://islamansiklopedisi.org.tr/](https://islamansiklopedisi.org.tr/)) temel başvuru kaynağı olarak kullan.",
      "- Tarihleri Hicrî ve Miladî olarak birlikte ver (ör. H. 132 / M. 750).",
      "- Metni Markdown başlıklarıyla (##) böl.",
      '- En sonda tek satırda "---META_JSON---" ayırıcısı koy ve hemen ardından yalnızca geçerli bir JSON nesnesi ver:',
      '{"title":"Başlık","subtitle":"Alt başlık","periodLabel":"Dönem","pullQuote":"Özet alıntı","keyDates":[{"hijri":"H. 1","miladi":"622","label":"Olay"}],"classicalSources":[{"author":"TDV İslâm Ansiklopedisi","work":"Madde","note":"Not"}],"keyFigures":["İsim 1"],"followUpQuestions":["Takip sorusu 1?","Takip sorusu 2?","Takip sorusu 3?"]}',
    ].join("\n");

    const promptParts = [
      `Araştırma Sorusu: ${query}`,
      `İnceleme Odağı: ${lensInstructions[lens] || lensInstructions.general}`,
      `Dönem Bağlamı: ${eraLabels[era] || eraLabels.all}`,
      followUpContext ? `Önceki Bağlam: ${followUpContext}` : "",
    ].filter(Boolean);

    const response = await generateWithFallback(ai, {
      contents: promptParts.join("\n\n"),
      systemInstruction,
      useSearch: useWebGrounding,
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
        if (!meta.title) meta.title = query;
      } catch {
        // fallback meta
      }
    }

    const rawChunks = response?.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
    const webSources: Array<{ title: string; uri: string }> = [];
    for (const chunk of rawChunks) {
      const web = (chunk as { web?: { uri?: string; title?: string } }).web;
      if (web?.uri) webSources.push({ title: web.title || web.uri, uri: web.uri });
    }

    return {
      query,
      lens,
      era,
      markdown,
      meta,
      webSources: webSources.slice(0, 6),
      tdvSources: [],
      tdvSearchUrl: `[https://islamansiklopedisi.org.tr/arama/?q=$](https://islamansiklopedisi.org.tr/arama/?q=$){encodeURIComponent(query)}`,
      generatedAt: new Date().toISOString(),
    };
  }

  if (pathname.endsWith("/api/compare")) {
    const dynastyA = String(body.dynastyA || "").trim();
    const dynastyB = String(body.dynastyB || "").trim();
    const focus = String(body.focus || "").trim();

    const response = await generateWithFallback(ai, {
      contents: `"${dynastyA}" ile "${dynastyB}" devletlerini/hanedanlarını karşılaştırmalı olarak analiz et.${focus ? ` Odak: ${focus}.` : ""}`,
      systemInstruction: "Sen karşılaştırmalı İslam tarihi uzmanısın. Verilen iki hanedanı kıyaslayıp JSON üret.",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          headline: { type: Type.STRING },
          synthesis: { type: Type.STRING },
          dimensions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                criterion: { type: Type.STRING },
                firstValue: { type: Type.STRING },
                secondValue: { type: Type.STRING },
              },
              required: ["criterion", "firstValue", "secondValue"],
            },
          },
          recommendedReading: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: ["headline", "synthesis", "dimensions", "recommendedReading"],
      },
    });

    const parsed = JSON.parse(cleanJson(response?.text ?? "{}"));
    return { dynastyA, dynastyB, ...parsed };
  }

  if (pathname.endsWith("/api/book-overview")) {
    const bookTitle = String(body.bookTitle || "").trim();
    const authorName = String(body.authorName || "").trim();
    const discipline = String(body.discipline || "").trim();
    const bookNote = String(body.bookNote || "").trim();

    const response = await generateWithFallback(ai, {
      contents: `Eser: ${bookTitle}\nMüellif: ${authorName}\nİlim Dalı: ${discipline}\nNot: ${bookNote}`,
      systemInstruction: "Verilen klasik İslam eserini 3-4 cümlelik tek bir akademik Türkçe paragraf halinde özetle.",
      responseSchema: {
        type: Type.OBJECT,
        properties: { summary: { type: Type.STRING } },
        required: ["summary"],
      },
    });

    const parsed = JSON.parse(cleanJson(response?.text ?? "{}"));
    return { bookTitle, authorName, summary: parsed.summary || "" };
  }

  if (pathname.endsWith("/api/ottoman")) {
    const text = String(body.text || "").trim();
    const direction = body.direction === "to-latin" ? "to-latin" : "to-ottoman";

    const response = await generateWithFallback(ai, {
      contents:
        direction === "to-ottoman"
          ? `Şu metni klasik Osmanlı Türkçesi imlasıyla yaz ve harf-harf çözümle: "${text}"`
          : `Şu Osmanlıca metni Latin harflerine çevir, anlamını ve harf çözümlemesini ver: "${text}"`,
      systemInstruction: "Sen Osmanlı Türkçesi paleografya ve imla uzmanısın. Kâmûs-ı Türkî ölçütlerine göre JSON üret.",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          ottomanScript: { type: Type.STRING },
          latinReading: { type: Type.STRING },
          modernMeaning: { type: Type.STRING },
          etymologyNote: { type: Type.STRING },
          letterBreakdown: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                letter: { type: Type.STRING },
                name: { type: Type.STRING },
                role: { type: Type.STRING },
              },
              required: ["letter", "name", "role"],
            },
          },
          orthographyNotes: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: ["ottomanScript", "latinReading", "modernMeaning", "etymologyNote", "letterBreakdown", "orthographyNotes"],
      },
    });

    const parsed = JSON.parse(cleanJson(response?.text ?? "{}"));
    return { inputText: text, direction, ...parsed };
  }

  if (pathname.endsWith("/api/ottoman/generate-manuscript")) {
    const documentType = String(body.documentType || "Ferman / Berat").trim();
    const topic = String(body.topic || "").trim();

    const response = await generateWithFallback(ai, {
      contents: `Belge Türü: ${documentType}\nKonu: ${topic || "Klasik arşiv kaydı"}`,
      systemInstruction: "Osmanlı diplomatikası uzmanı olarak 3-5 satırlık özgün Osmanlı Türkçesi el yazması metni üret.",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          documentType: { type: Type.STRING },
          eraLabel: { type: Type.STRING },
          scriptStyle: { type: Type.STRING },
          ottomanManuscript: { type: Type.STRING },
          archivalNote: { type: Type.STRING },
        },
        required: ["title", "documentType", "eraLabel", "scriptStyle", "ottomanManuscript", "archivalNote"],
      },
    });

    return JSON.parse(cleanJson(response?.text ?? "{}"));
  }

  if (pathname.endsWith("/api/ottoman/transcribe")) {
    const ottomanText = String(body.ottomanText || "").trim();
    const imageBase64 = String(body.imageBase64 || "").trim();
    const mimeType = String(body.mimeType || "image/jpeg").trim();
    const scriptHint = String(body.scriptHint || "").trim();
    const contextNote = String(body.contextNote || "").trim();

    const prompt = imageBase64
      ? `Bu Osmanlı Türkçesi belge görselini oku, transkripsiyonunu ve modern Türkçe çevirisini yap. ${scriptHint} ${contextNote}`
      : `Şu Osmanlıca metnin akademik transkripsiyonunu ve modern Türkçe çevirisini yap:\n${ottomanText}`;

    const contents = imageBase64
      ? { parts: [{ inlineData: { mimeType, data: imageBase64 } }, { text: prompt }] }
      : prompt;

    const response = await generateWithFallback(ai, {
      contents,
      systemInstruction: "Sen Osmanlı paleografya ve transkripsiyon uzmanısın. Verilen metni veya görseli JSON şemasına uygun çözümle.",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          detectedScript: { type: Type.STRING },
          ottomanText: { type: Type.STRING },
          academicTranscription: { type: Type.STRING },
          modernTurkish: { type: Type.STRING },
          lineByLine: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                ottoman: { type: Type.STRING },
                transcription: { type: Type.STRING },
                modern: { type: Type.STRING },
              },
              required: ["ottoman", "transcription", "modern"],
            },
          },
          glossary: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                term: { type: Type.STRING },
                reading: { type: Type.STRING },
                meaning: { type: Type.STRING },
              },
              required: ["term", "reading", "meaning"],
            },
          },
          paleographyNotes: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: ["detectedScript", "ottomanText", "academicTranscription", "modernTurkish", "lineByLine", "glossary", "paleographyNotes"],
      },
    });

    return JSON.parse(cleanJson(response?.text ?? "{}"));
  }

  if (pathname.endsWith("/api/ottoman/dictionary")) {
    const word = String(body.word || "").trim();
    const context = String(body.context || "").trim();

    const response = await generateWithFallback(ai, {
      contents: `Kelime/Terkip: "${word}"${context ? `\nBağlam: "${context}"` : ""}`,
      systemInstruction: "Kâmûs-ı Türkî ve TDV İslâm Ansiklopedisi ölçütleriyle Osmanlı Türkçesi sözlük maddesi üret.",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          ottomanScript: { type: Type.STRING },
          latinReading: { type: Type.STRING },
          origin: { type: Type.STRING },
          root: { type: Type.STRING },
          partOfSpeech: { type: Type.STRING },
          contextualMeaning: { type: Type.STRING },
          definitions: { type: Type.ARRAY, items: { type: Type.STRING } },
          relatedTerms: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                ottoman: { type: Type.STRING },
                latin: { type: Type.STRING },
                gloss: { type: Type.STRING },
              },
              required: ["ottoman", "latin", "gloss"],
            },
          },
          usageExample: { type: Type.STRING },
          historicalNote: { type: Type.STRING },
        },
        required: ["ottomanScript", "latinReading", "origin", "partOfSpeech", "definitions", "relatedTerms"],
      },
    });

    const parsed = JSON.parse(cleanJson(response?.text ?? "{}"));
    return {
      query: word,
      ...parsed,
      tdvSearchUrl: `[https://islamansiklopedisi.org.tr/arama/?q=$](https://islamansiklopedisi.org.tr/arama/?q=$){encodeURIComponent(parsed.latinReading || word)}`,
      sourceKind: "contextual",
    };
  }

  throw new Error("Desteklenmeyen API rotası.");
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
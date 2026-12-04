import { GoogleGenAI, Type } from "@google/genai";

const STORAGE_KEY = "mizan_gemini_api_key";
const PRIMARY_MODEL = "gemini-2.5-flash";
const FALLBACK_MODEL = "gemini-2.0-flash";
const WIKI_API = "https://tr.wikipedia.org/w/api.php";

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

// --- ÜCRETSİZ AÇIK ARŞİV MOTORU (ANAHTARSIZ & KOTASIZ) ---

function simplifyHistoricalQuery(raw: string): string {
  return raw
    .replace(/[?!.,;:()"]/g, " ")
    .replace(
      /\b(nedir|nelerdir|nasıldır|kimdir|hakkında|tarihsel|arka|planı|etkileri|önemi|özetle|incele|analiz|et|olayının|döneminde|yürütülen|faaliyetlerinin|kurumsal|işleyişi)\b/gi,
      " "
    )
    .replace(/\s+/g, " ")
    .trim()
    .split(" ")
    .slice(0, 5)
    .join(" ");
}

async function searchWikiArticles(term: string, limit = 4) {
  const q = simplifyHistoricalQuery(term) || term.slice(0, 40);
  const url = `${WIKI_API}?action=query&list=search&srsearch=${encodeURIComponent(q)}&srlimit=${limit}&format=json&origin=*`;
  const res = await fetch(url);
  const data = await res.json();
  return (data?.query?.search || []) as Array<{ title: string; snippet: string; pageid: number }>;
}

async function fetchWikiExtract(title: string, chars = 3200) {
  const url = `${WIKI_API}?action=query&prop=extracts|info&inprop=url&explaintext=1&exchars=${chars}&titles=${encodeURIComponent(title)}&format=json&origin=*`;
  const res = await fetch(url);
  const data = await res.json();
  const pages = data?.query?.pages || {};
  const firstPage = Object.values(pages)[0] as {
    title?: string;
    extract?: string;
    fullurl?: string;
  };
  return {
    title: firstPage?.title || title,
    extract: (firstPage?.extract || "").trim(),
    url: firstPage?.fullurl || `[https://tr.wikipedia.org/wiki/$](https://tr.wikipedia.org/wiki/$){encodeURIComponent(title)}`,
  };
}

function formatWikiToMarkdown(mainTitle: string, extract: string, related: Array<{ title: string; snippet: string }>) {
  const lines = extract.split("\n").map((l) => l.trim()).filter(Boolean);
  const formatted: string[] = [];

  for (const line of lines) {
    if (line.startsWith("===") && line.endsWith("===")) {
      formatted.push(`### ${line.replace(/=/g, "").trim()}`);
    } else if (line.startsWith("==") && line.endsWith("==")) {
      formatted.push(`## ${line.replace(/=/g, "").trim()}`);
    } else {
      formatted.push(line);
    }
  }

  if (formatted.length > 0 && !formatted.some((l) => l.startsWith("## "))) {
    formatted.unshift(`## ${mainTitle} — Tarihsel Çerçeve`);
  }

  if (related.length > 1) {
    formatted.push("## İlişkili Arşiv Başlıkları ve Kavramlar");
    for (const item of related.slice(1)) {
      const cleanSnippet = item.snippet.replace(/<[^>]+>/g, "");
      formatted.push(`- **${item.title}:** ${cleanSnippet}...`);
    }
  }

  return formatted.join("\n\n");
}

function extractDatesFromText(text: string) {
  const matches = Array.from(new Set(text.match(/\b(5\d{2}|6\d{2}|7\d{2}|8\d{2}|9\d{2}|1[0-8]\d{2})\b/g) || []));
  return matches.slice(0, 4).map((y) => {
    const miladi = Number(y);
    const hijri = Math.max(1, Math.round((miladi - 622) * 1.0307));
    return { hijri: `H. ~${hijri}`, miladi: `M. ${miladi}`, label: `${miladi} yılı tarihsel kaydı` };
  });
}

function transliterateToOttomanBasic(input: string): {
  ottomanScript: string;
  letters: Array<{ letter: string; name: string; role: string }>;
} {
  const map: Record<string, [string, string]> = {
    a: ["ا", "Elif"], e: ["ه", "He"], ı: ["ی", "Ye"], i: ["ی", "Ye"],
    o: ["و", "Vav"], ö: ["و", "Vav"], u: ["و", "Vav"], ü: ["و", "Vav"],
    b: ["ب", "Be"], p: ["پ", "Pe"], t: ["ت", "Te"], c: ["ج", "Cim"],
    ç: ["چ", "Çim"], h: ["ح", "Ha"], d: ["د", "Dal"], r: ["ر", "Re"],
    z: ["ز", "Ze"], j: ["ژ", "Je"], s: ["س", "Sin"], ş: ["ش", "Şın"],
    g: ["غ", "Gayn"], ğ: ["غ", "Gayn"], f: ["ف", "Fe"], k: ["ق", "Kaf"],
    l: ["ل", "Lam"], m: ["م", "Mim"], n: ["ن", "Nun"], v: ["و", "Vav"],
    y: ["ی", "Ye"],
  };

  const letters: Array<{ letter: string; name: string; role: string }> = [];
  const words = input.trim().split(/\s+/);
  const convertedWords = words.map((word) => {
    const chars = Array.from(word.toLocaleLowerCase("tr-TR"));
    return chars
      .map((ch, idx) => {
        const entry = map[ch];
        if (!entry) return ch;
        if (letters.length < 12) {
          letters.push({
            letter: entry[0],
            name: entry[1],
            role: idx === 0 ? "Kelime başı" : idx === chars.length - 1 ? "Kelime sonu" : "Kelime ortası",
          });
        }
        return entry[0];
      })
      .join("");
  });

  return { ottomanScript: convertedWords.join(" "), letters };
}

async function handleFreeArchiveRoute(pathname: string, body: Record<string, unknown>): Promise<unknown> {
  if (pathname.endsWith("/api/research")) {
    const query = String(body.query || "").trim();
    const lens = String(body.lens || "general");
    const era = String(body.era || "all");
    const hits = await searchWikiArticles(query, 4);
    const top = hits[0];
    const article = top
      ? await fetchWikiExtract(top.title, 3400)
      : {
          title: query,
          extract: `"${query}" başlığı için açık ansiklopedi arşivinde doğrudan eşleşme bulunamadı. Aşağıdaki TDV İslâm Ansiklopedisi bağlantısından tam madde metnine ulaşabilirsiniz.`,
          url: `[https://islamansiklopedisi.org.tr/arama/?q=$](https://islamansiklopedisi.org.tr/arama/?q=$){encodeURIComponent(query)}`,
        };

    const markdown = formatWikiToMarkdown(article.title, article.extract, hits);
    const firstSentence = article.extract.split(".")[0] || article.title;

    return {
      query,
      lens,
      era,
      markdown,
      meta: {
        title: article.title,
        subtitle: "Ücretsiz Açık Ansiklopedi ve Arşiv Derlemesi",
        periodLabel: era === "all" ? "Genel İslam Tarihi" : era.toUpperCase(),
        pullQuote: `${firstSentence}.`,
        keyDates: extractDatesFromText(article.extract),
        classicalSources: [
          {
            author: "TDV İslâm Ansiklopedisi",
            work: article.title,
            note: "Türkiye Diyanet Vakfı İslâm Ansiklopedisi ilgili madde kaydı",
          },
          ...hits.slice(0, 2).map((h) => ({
            author: "Açık Ansiklopedi Arşivi",
            work: h.title,
            note: "Tarihsel ve biyografik başvuru maddesi",
          })),
        ],
        keyFigures: hits.map((h) => h.title).slice(0, 4),
        followUpQuestions: [
          `${article.title} konusunun klasik kaynaklardaki yeri nedir?`,
          `${article.title} döneminin siyasi ve ilmi sonuçları nelerdir?`,
        ],
      },
      webSources: [
        { title: `TDV İslâm Ansiklopedisi: ${article.title}`, uri: `[https://islamansiklopedisi.org.tr/arama/?q=$](https://islamansiklopedisi.org.tr/arama/?q=$){encodeURIComponent(article.title)}` },
        { title: `Ansiklopedi Maddesi: ${article.title}`, uri: article.url },
      ],
      tdvSources: [],
      tdvSearchUrl: `[https://islamansiklopedisi.org.tr/arama/?q=$](https://islamansiklopedisi.org.tr/arama/?q=$){encodeURIComponent(query)}`,
      generatedAt: new Date().toISOString(),
    };
  }

  if (pathname.endsWith("/api/book-overview")) {
    const bookTitle = String(body.bookTitle || "").trim();
    const authorName = String(body.authorName || "").trim();
    const bookNote = String(body.bookNote || "").trim();
    const hits = await searchWikiArticles(`${bookTitle} ${authorName}`, 1);
    const article = hits[0] ? await fetchWikiExtract(hits[0].title, 650) : null;
    const summary =
      article && article.extract.length > 80
        ? article.extract.split("\n")[0]
        : `${authorName} tarafından kaleme alınan "${bookTitle}", ${bookNote || "kendi ilim dalında temel başvuru kaynaklarından biridir."} Eserin tam akademik maddesine TDV İslâm Ansiklopedisi bağlantısından ulaşabilirsiniz.`;

    return { bookTitle, authorName, summary };
  }

  if (pathname.endsWith("/api/compare")) {
    const dynastyA = String(body.dynastyA || "").trim();
    const dynastyB = String(body.dynastyB || "").trim();
    const [hitsA, hitsB] = await Promise.all([
      searchWikiArticles(dynastyA, 1),
      searchWikiArticles(dynastyB, 1),
    ]);
    const [artA, artB] = await Promise.all([
      hitsA[0] ? fetchWikiExtract(hitsA[0].title, 700) : Promise.resolve({ title: dynastyA, extract: dynastyA, url: "" }),
      hitsB[0] ? fetchWikiExtract(hitsB[0].title, 700) : Promise.resolve({ title: dynastyB, extract: dynastyB, url: "" }),
    ]);

    return {
      dynastyA,
      dynastyB,
      headline: `${dynastyA} ve ${dynastyB} Mukayeseli Arşiv Özeti`,
      synthesis: `${artA.extract.split(".")[0]}. Buna karşılık ${artB.extract.split(".")[0]}.`,
      dimensions: [
        {
          criterion: "Tarihsel Çerçeve",
          firstValue: artA.extract.split("\n")[0] || dynastyA,
          secondValue: artB.extract.split("\n")[0] || dynastyB,
        },
        {
          criterion: "Başvuru Kaynağı",
          firstValue: `TDV İslâm Ansiklopedisi — ${dynastyA} maddesi`,
          secondValue: `TDV İslâm Ansiklopedisi — ${dynastyB} maddesi`,
        },
      ],
      recommendedReading: [
        `TDV İslâm Ansiklopedisi — "${dynastyA}" Maddesi`,
        `TDV İslâm Ansiklopedisi — "${dynastyB}" Maddesi`,
      ],
    };
  }

  if (pathname.endsWith("/api/ottoman")) {
    const text = String(body.text || "").trim();
    const direction = body.direction === "to-latin" ? "to-latin" : "to-ottoman";
    const conv = transliterateToOttomanBasic(text);
    return {
      inputText: text,
      direction,
      ottomanScript: direction === "to-ottoman" ? conv.ottomanScript : text,
      latinReading: text,
      modernMeaning: `"${text}" ifadesinin temel harf karşılığı (Ücretsiz Yerel Çevirici Modu).`,
      etymologyNote: "Arapça ve Farsça kökenli kelimelerde uzun ünlüler (elif, vav, ye) korunur; Türkçe ekler ise kalınlık-incelik uyumuna göre yazılır.",
      letterBreakdown: conv.letters,
      orthographyNotes: [
        "Ücretsiz çevrimdışı imla motoru kullanıldı.",
        "Kef (ك) ve gaf (گ) ayrımı klasik matbu metinlerde bağlama göre okunur.",
      ],
    };
  }

  if (pathname.endsWith("/api/ottoman/generate-manuscript")) {
    return {
      title: "Dîvân-ı Hümâyûn Mühimme Kaydı Örneği",
      documentType: String(body.documentType || "Ferman / Berat"),
      eraLabel: "H. 973 / M. 1565 (Klasik Dönem)",
      scriptStyle: "Dîvânî / Rik'a",
      ottomanManuscript:
        "بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيمِ\nحُكْمِ شَرِيفْ اُولْدُرْ كِه عُلَمَا وَ طَلَبَهِٔ عُلُومِ شَرْعِيَّه نِڭْ وَقِفْ وَظِيفَه لَرِي كَمَا كَانَ اِجْرَا اُولُنُوبْ كِمْسَه طَرَفِنْدَنْ مُدَاخَلَه اُولُنْمَيَه.",
      archivalNote: "Ücretsiz arşiv örneği: Medrese ve vakıf görevlilerinin haklarının korunmasına dair klasik hüküm kalıbı.",
    };
  }

  if (pathname.endsWith("/api/ottoman/transcribe")) {
    const ottomanText = String(body.ottomanText || "").trim() || "مِيزَانُ التَّارِيخِ وَ الْعُلُومِ";
    return {
      detectedScript: "Matbu / Nesih (Yerel Çözümleme)",
      ottomanText,
      academicTranscription: ottomanText,
      modernTurkish: "Ücretsiz arşiv modunda metin satır bazında korundu. Görsel OCR çözümlemesi için isteğe bağlı Gemini anahtarı ekleyebilirsiniz.",
      lineByLine: [{ ottoman: ottomanText, transcription: ottomanText, modern: "Arşiv kaydı" }],
      glossary: [{ term: "مِيزَان", reading: "mîzân", meaning: "Terazi, ölçü, denge ve tenkit ölçütü." }],
      paleographyNotes: ["İzafet kesresi ve tamlama bağları klasik imlada bağlamdan okunur."],
    };
  }

  if (pathname.endsWith("/api/ottoman/dictionary")) {
    const word = String(body.word || "").trim();
    const hits = await searchWikiArticles(word, 1);
    const article = hits[0] ? await fetchWikiExtract(hits[0].title, 450) : null;
    const conv = transliterateToOttomanBasic(word);
    return {
      query: word,
      ottomanScript: conv.ottomanScript,
      latinReading: word,
      origin: "Osmanlı Türkçesi / Klasik Literatür",
      root: word.slice(0, 3),
      partOfSpeech: "İsim / Istılah",
      contextualMeaning: article?.extract.split(".")[0] || `${word} kavramının klasik metinlerdeki ıstılah anlamı.`,
      definitions: [
        article?.extract.split("\n")[0] || `${word}: Klasik Osmanlı ve İslam tarihi kaynaklarında geçen kavram.`,
      ],
      relatedTerms: [],
      usageExample: `Tarih ve vakıf kayıtlarında "${word}" tabiri sıkça zikredilir.`,
      historicalNote: "TDV İslâm Ansiklopedisi bağlantısından detaylı madde taraması yapabilirsiniz.",
      tdvSearchUrl: `[https://islamansiklopedisi.org.tr/arama/?q=$](https://islamansiklopedisi.org.tr/arama/?q=$){encodeURIComponent(word)}`,
      sourceKind: "contextual",
    };
  }

  throw new Error("Desteklenmeyen arşiv rotası.");
}

// --- İSTEĞE BAĞLI GEMINI MOTORU ---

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

async function handleApiRoute(pathname: string, body: Record<string, unknown>): Promise<unknown> {
  const apiKey = getStoredApiKey();
  // Anahtar yoksa doğrudan ücretsiz açık arşiv motorunu çalıştır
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
    // Gemini kotası biterse veya hata verirse otomatik olarak ücretsiz arşive düş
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
import "dotenv/config";
import express from "express";
import http from "http";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const PRIMARY_MODEL = "gemini-4-hydrogen";
const FALLBACK_MODEL = "gemini-3.1-flash-lite";

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("MISSING_API_KEY");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
      retryOptions: {
        attempts: 1,
      },
    },
  });
}

let primaryCooldownUntil = 0;

function isQuotaError(err: unknown): boolean {
  const raw = err instanceof Error ? err.message : String(err);
  return raw.includes("429") || raw.includes("RESOURCE_EXHAUSTED") || raw.includes("quota");
}

function isTransientError(err: unknown): boolean {
  const raw = err instanceof Error ? err.message : String(err);
  return (
    raw.includes("503") ||
    raw.includes("502") ||
    raw.includes("504") ||
    raw.includes("500") ||
    raw.includes("UNAVAILABLE") ||
    raw.includes("INTERNAL") ||
    raw.includes("high demand") ||
    raw.includes("overloaded") ||
    raw.includes("DEADLINE_EXCEEDED") ||
    raw.includes("fetch failed") ||
    raw.includes("ECONNRESET")
  );
}

function isAuthError(err: unknown): boolean {
  const raw = err instanceof Error ? err.message : String(err);
  return (
    raw === "MISSING_API_KEY" ||
    raw.includes("API_KEY_INVALID") ||
    raw.includes("403") ||
    raw.includes("401") ||
    raw.includes("PERMISSION_DENIED")
  );
}

async function withRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err: unknown) {
      lastError = err;
      if (!isTransientError(err) || attempt === maxRetries) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 650 * Math.pow(2, attempt)));
    }
  }
  throw lastError;
}

function mapGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  console.error("[Gemini API error]", raw.slice(0, 400));

  if (raw === "MISSING_API_KEY") {
    return {
      status: 503,
      message:
        "Araştırma servisi için Gemini API anahtarı yapılandırılmamış. Lütfen Ayarlar > Gizli Anahtarlar (Secrets) panelinden anahtarınızı kontrol edin.",
    };
  }
  if (isAuthError(err)) {
    return {
      status: 403,
      message:
        "API anahtarı doğrulanamadı. Lütfen Ayarlar > Gizli Anahtarlar (Secrets) panelinden geçerli bir anahtar seçin.",
    };
  }
  if (isQuotaError(err)) {
    return {
      status: 429,
      message:
        "Gemini API ücretsiz kullanım kotası geçici olarak doldu. Yaklaşık 1 dakika bekleyip tekrar deneyebilir veya Ayarlar > Gizli Anahtarlar (Settings > Secrets) panelinden faturalandırmaya açık bir API anahtarı seçerek kotanızı artırabilirsiniz.",
    };
  }
  if (isTransientError(err)) {
    return {
      status: 503,
      message:
        "Yapay zeka servisi şu an geçici bir yoğunluk yaşıyor. Lütfen birkaç saniye sonra tekrar deneyin.",
    };
  }
  return {
    status: 500,
    message: "Araştırma raporu hazırlanırken bir hata oluştu. Lütfen tekrar deneyin.",
  };
}

interface ParsedMeta {
  title?: string;
  subtitle?: string;
  periodLabel?: string;
  pullQuote?: string;
  keyDates?: Array<{ hijri: string; miladi: string; label: string }>;
  classicalSources?: Array<{ author: string; work: string; note: string }>;
  keyFigures?: string[];
  followUpQuestions?: string[];
}

function parseResearchOutput(rawText: string, fallbackQuery: string): {
  markdown: string;
  meta: ParsedMeta;
} {
  const delimiter = "---META_JSON---";
  const idx = rawText.indexOf(delimiter);
  let markdown = rawText.trim();
  let meta: ParsedMeta = {};

  if (idx !== -1) {
    markdown = rawText.slice(0, idx).trim();
    const jsonSegment = rawText
      .slice(idx + delimiter.length)
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();
    try {
      const parsed = JSON.parse(jsonSegment);
      if (parsed && typeof parsed === "object") {
        meta = parsed as ParsedMeta;
      }
    } catch {
      // Keep graceful defaults when JSON metadata block cannot be parsed
    }
  }

  if (!meta.title) {
    meta.title = fallbackQuery;
  }

  return { markdown, meta };
}

interface TdvArticleRef {
  title: string;
  uri: string;
  description: string;
  excerpt: string;
}

const TDV_BASE_URL = "https://islamansiklopedisi.org.tr";

const TR_STOPWORDS = new Set([
  "ve",
  "veya",
  "ile",
  "icin",
  "için",
  "bir",
  "bu",
  "su",
  "şu",
  "o",
  "da",
  "de",
  "ta",
  "te",
  "mi",
  "mı",
  "mu",
  "mü",
  "ne",
  "neden",
  "nasil",
  "nasıl",
  "nedir",
  "kimdir",
  "hangi",
  "nelerdir",
  "kadar",
  "gibi",
  "gore",
  "göre",
  "olarak",
  "uzerine",
  "üzerine",
  "hakkinda",
  "hakkında",
  "ozelinde",
  "özelinde",
  "donemi",
  "dönemi",
  "doneminde",
  "döneminde",
  "isiginda",
  "ışığında",
  "klasik",
  "kaynaklar",
  "kapsamli",
  "kapsamlı",
  "derinlemesine",
  "incele",
  "inceleme",
  "hazirla",
  "hazırla",
  "analiz",
  "et",
  "arastir",
  "araştır",
  "ozetle",
  "özetle",
  "olayini",
  "olayını",
  "devletinin",
  "tarihindeki",
  "tarihsel",
  "nasil",
  "orgutlendi",
  "örgütlendi",
  "gelisti",
  "gelişti",
  "etkilerini",
  "metodolojisini",
  "baslica",
  "başlıca",
  "eseri",
  "basyapiti",
  "başyapıtı",
  "bilim",
  "dallari",
  "dalları",
  "alaninda",
  "alanında",
  "neler",
  "oldu",
  "olan",
  "arasindaki",
  "arasındaki",
]);

function decodeHtmlEntities(raw: string): string {
  return raw
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&apos;|&#39;|&rsquo;|&lsquo;/gi, "’")
    .replace(/&ldquo;|&rdquo;/gi, '"')
    .replace(/&ndash;/gi, "–")
    .replace(/&mdash;/gi, "—")
    .replace(/&hellip;/gi, "…")
    .replace(/&#(\d+);/g, (_m, dec) => String.fromCharCode(Number(dec)))
    .replace(/&#x([0-9a-f]+);/gi, (_m, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/\s+/g, " ")
    .trim();
}

function stripHtml(raw: string): string {
  return decodeHtmlEntities(raw.replace(/<[^>]+>/g, " "));
}

function cleanTdvTitle(rawTitle: string): string {
  // Strip trailing Arabic-script title duplicate while keeping clean Turkish headword
  const stripped = stripHtml(rawTitle)
    .replace(/[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]+/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return stripped || stripHtml(rawTitle);
}

function extractTdvSearchCandidates(query: string): {
  primarySearchLabel: string;
  candidates: string[];
} {
  const withoutParens = query.replace(/\([^)]*\)/g, " ");
  // Merge Arabic-style apostrophe compounds like "Beytü'l-Hikme" -> "beytülhikme", "İbnü'l-Heysem" -> "ibnülheysem"
  const compactCompounds = withoutParens.replace(/['’`-]/g, "");
  const tokens = compactCompounds
    .split(/[^0-9A-Za-zÇçĞğİıÖöŞşÜüÂâÎîÛû]+/)
    .map((t) => t.trim().toLocaleLowerCase("tr-TR"))
    .filter((t) => t.length >= 3 && !/^\d+$/.test(t));

  const meaningful = tokens.filter((t) => !TR_STOPWORDS.has(t));
  const prioritized = meaningful.length > 0 ? meaningful : tokens;

  const candidates: string[] = [];
  const addCandidate = (term: string) => {
    const clean = term.trim();
    if (clean.length >= 2 && !candidates.includes(clean)) {
      candidates.push(clean);
    }
  };

  if (prioritized.length <= 2 && prioritized.length > 0) {
    addCandidate(prioritized.join(" "));
  }
  if (prioritized.length >= 2) {
    addCandidate(prioritized.slice(0, 2).join(" "));
  }
  for (const term of prioritized.slice(0, 4)) {
    addCandidate(term);
  }

  const primarySearchLabel = prioritized[0] || candidates[0] || query.slice(0, 80);
  return { primarySearchLabel, candidates: candidates.slice(0, 5) };
}

async function searchTdvIndex(
  term: string,
  mode: "m" | "t"
): Promise<Array<{ title: string; slug: string; description: string }>> {
  const url = `${TDV_BASE_URL}/arama/?q=${encodeURIComponent(term)}&p=${mode}`;
  const res = await fetch(url, {
    headers: {
      "User-Agent": "Mozilla/5.0 (compatible; MizanTarihResearch/1.0)",
      Accept: "text/html,application/xhtml+xml",
    },
    signal: AbortSignal.timeout(4500),
  });
  if (!res.ok) return [];

  const html = await res.text();
  const blocks = html.split('<div class="madde_liste_satir"').slice(1, 10);
  const results: Array<{ title: string; slug: string; description: string }> = [];
  const seenSlugs = new Set<string>();

  for (const block of blocks) {
    const snippet = block.slice(0, 1200);
    // Prefer direct target link if cross-reference ("bk. <a href="/target">") exists
    const bkMatch = snippet.match(/bk\.\s*<a[^>]+href=["']?(\/[a-z0-9\-]+)["']?[^>]*>([\s\S]*?)<\/a>/i);
    const mainMatch = snippet.match(/<a[^>]+href=["']?(\/[a-z0-9\-]+)["']?[^>]*>([\s\S]*?)<\/a>/i);
    const chosen = bkMatch || mainMatch;
    if (!chosen) continue;

    const slug = chosen[1];
    if (
      !slug ||
      slug.startsWith("/duyuru") ||
      slug.startsWith("/arama") ||
      slug.startsWith("/iletisim") ||
      seenSlugs.has(slug)
    ) {
      continue;
    }

    const title = cleanTdvTitle(chosen[2]);
    if (!title || title.length < 2) continue;

    const descMatch = snippet.match(/<span class="(?:atif-)?desc">([\s\S]*?)<\/span>/i);
    const description = descMatch ? stripHtml(descMatch[1]).slice(0, 260) : "";

    seenSlugs.add(slug);
    results.push({ title, slug, description });
  }

  return results;
}

async function fetchTdvArticleExcerpt(
  item: { title: string; slug: string; description: string }
): Promise<TdvArticleRef> {
  const uri = `${TDV_BASE_URL}${item.slug}`;
  try {
    const res = await fetch(uri, {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; MizanTarihResearch/1.0)",
        Accept: "text/html,application/xhtml+xml",
      },
      signal: AbortSignal.timeout(4500),
    });
    if (!res.ok) {
      return { title: item.title, uri, description: item.description, excerpt: item.description };
    }

    const html = await res.text();
    const metaDescMatch = html.match(/<meta\s+name="description"\s+content="([^"]+)"/i);
    const description =
      item.description || (metaDescMatch ? decodeHtmlEntities(metaDescMatch[1]) : "");

    const paragraphMatches = [...html.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)];
    const cleanParagraphs: string[] = [];
    let totalLen = 0;

    for (const pm of paragraphMatches) {
      const text = stripHtml(pm[1]);
      if (
        text.length < 55 ||
        text.includes("TDV İslâm Ansiklopedisi") ||
        text.includes("Kullanım Şartları") ||
        text.includes("Çerez")
      ) {
        continue;
      }
      cleanParagraphs.push(text);
      totalLen += text.length;
      if (totalLen >= 1300 || cleanParagraphs.length >= 4) break;
    }

    const excerpt = cleanParagraphs.join(" ").slice(0, 1400) || description;
    return { title: item.title, uri, description, excerpt };
  } catch {
    return { title: item.title, uri, description: item.description, excerpt: item.description };
  }
}

async function fetchTdvGroundings(query: string, maxArticles = 3): Promise<{
  articles: TdvArticleRef[];
  searchUrl: string;
}> {
  const { primarySearchLabel, candidates } = extractTdvSearchCandidates(query);
  let bestSearchTerm = primarySearchLabel;

  const collected: Array<{ title: string; slug: string; description: string }> = [];
  const seenSlugs = new Set<string>();

  const pushUnique = (
    items: Array<{ title: string; slug: string; description: string }>,
    limit = maxArticles
  ) => {
    let added = 0;
    for (const item of items) {
      if (!seenSlugs.has(item.slug)) {
        seenSlugs.add(item.slug);
        collected.push(item);
        added++;
      }
      if (collected.length >= maxArticles || added >= limit) break;
    }
    return added;
  };

  try {
    // 1. Search article headwords (Madde Başlıkları) across candidates in parallel
    const headwordBatches = await Promise.all(
      candidates.map(async (candidate) => ({
        candidate,
        hits: await searchTdvIndex(candidate, "m").catch(() => []),
      }))
    );

    for (const batch of headwordBatches) {
      if (collected.length >= maxArticles) break;
      if (batch.hits.length > 0) {
        const added = pushUnique(batch.hits, 2);
        if (added > 0 && bestSearchTerm === primarySearchLabel) {
          bestSearchTerm = batch.candidate;
        }
      }
    }

    // 2. If still no headword hits, fall back to full-text content search (Madde İçerikleri)
    if (collected.length === 0 && primarySearchLabel) {
      const contentHits = await searchTdvIndex(primarySearchLabel, "t").catch(() => []);
      pushUnique(contentHits, maxArticles);
    }

    const topItems = collected.slice(0, maxArticles);
    const articles = await Promise.all(topItems.map((item) => fetchTdvArticleExcerpt(item)));
    return {
      articles,
      searchUrl: `${TDV_BASE_URL}/arama/?q=${encodeURIComponent(bestSearchTerm)}`,
    };
  } catch {
    return {
      articles: [],
      searchUrl: `${TDV_BASE_URL}/arama/?q=${encodeURIComponent(primarySearchLabel)}`,
    };
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "12mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.post("/api/research", async (req, res) => {
    try {
      const body = req.body as {
        query?: unknown;
        lens?: unknown;
        era?: unknown;
        followUpContext?: unknown;
        useWebGrounding?: unknown;
      };

      const query = typeof body.query === "string" ? body.query.trim() : "";
      const lens = typeof body.lens === "string" ? body.lens.trim() : "general";
      const era = typeof body.era === "string" ? body.era.trim() : "all";
      const followUpContext =
        typeof body.followUpContext === "string" ? body.followUpContext.trim().slice(0, 2000) : "";
      const useWebGrounding = body.useWebGrounding !== false;

      if (!query || query.length < 3 || query.length > 600) {
        res.status(400).json({
          error: "Lütfen en az 3, en fazla 600 karakter uzunluğunda bir araştırma sorusu girin.",
        });
        return;
      }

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

Üslup ve Metodoloji Kuralları:
- BİRİNCİL REFERANS ZORUNLULUĞU: Türkiye Diyanet Vakfı İslâm Ansiklopedisi'ni (TDV İslâm Ansiklopedisi — https://islamansiklopedisi.org.tr/) her araştırmada temel akademik başvuru kaynağı olarak kullan. Sana aşağıda doğrudan https://islamansiklopedisi.org.tr/ sitesinden çekilerek verilen madde metinlerini ve bilgilerini öncelikli olarak değerlendir, imla ve tarihlerde TDV İslâm Ansiklopedisi standardını esas al ve ilgili TDV maddesini "classicalSources" içinde de belirt.
- Akademik, dengeli, akıcı ve nitelikli Türkçe kullan. Mezhebi veya ideolojik tarafgirlikten uzak dur; ihtilaflı konularda farklı tarihsel rivayetleri ve tarihçilerin değerlendirmelerini nesnel biçimde aktar.
- Tarihleri mümkün olduğunca Hicrî ve Miladî olarak birlikte ver (ör. H. 132 / M. 750).
- Metni iyi yapılandırılmış Markdown başlıklarıyla (##) böl. 3 veya 4 ana bölüm oluştur; her bölüm özlü, derinlikli ve somut tarihsel olgulara dayansın.
- En sonda MUTLAKA tek bir satırda "---META_JSON---" ayırıcısı koy ve hemen ardından yalnızca geçerli bir JSON nesnesi ver (ek açıklama ekleme). JSON şeması tam olarak şöyle olmalıdır:
{
  "title": "Araştırma dosyasının editoryal başlığı",
  "subtitle": "Tek cümlelik akademik alt başlık",
  "periodLabel": "Örn: Abbasi Dönemi · H. 215 / M. 830",
  "pullQuote": "Metnin ana fikrini özetleyen çarpıcı, özgün bir tarihsel değerlendirme cümlesi",
  "keyDates": [
    { "hijri": "H. 132", "miladi": "750", "label": "Kısa olay açıklaması" }
  ],
  "classicalSources": [
    { "author": "TDV İslâm Ansiklopedisi (islamansiklopedisi.org.tr)", "work": "İlgili Madde Adı", "note": "Bu konudaki akademik başvuru özeti" },
    { "author": "İmam Taberî", "work": "Târîhu'l-Ümem ve'l-Mülûk", "note": "Bu konudaki önemi" }
  ],
  "keyFigures": ["Kişi 1", "Kişi 2", "Kişi 3"],
  "followUpQuestions": [
    "Derinleştirici takip sorusu 1?",
    "Derinleştirici takip sorusu 2?",
    "Derinleştirici takip sorusu 3?"
  ]
}`;

      const tdvData = await fetchTdvGroundings(query, 3);

      const userPromptParts = [
        `Araştırma Sorusu / Konusu: ${query}`,
        `İnceleme Odağı: ${lensInstructions[lens] || lensInstructions.general}`,
        `Dönem Bağlamı: ${eraLabels[era] || eraLabels.all}`,
        `Zorunlu Başvuru Kaynağı: https://islamansiklopedisi.org.tr/ (TDV İslâm Ansiklopedisi). Web araması yapıyorsan öncelikle site:islamansiklopedisi.org.tr maddelerini kontrol et.`,
      ];

      if (tdvData.articles.length > 0) {
        const tdvContextBlock = tdvData.articles
          .map(
            (art, idx) =>
              `[TDV Madde ${idx + 1}] ${art.title} (${art.uri})\nTanım: ${art.description}\nMetin Özeti: ${art.excerpt}`
          )
          .join("\n\n");
        userPromptParts.push(
          `TDV İSLÂM ANSİKLOPEDİSİ (https://islamansiklopedisi.org.tr/) DOĞRUDAN ALINAN MADDE KAYNAKLARI:\n${tdvContextBlock}`
        );
      }

      if (followUpContext) {
        userPromptParts.push(
          `Önceki Araştırma Bağlamı (kullanıcı bu konu üzerinden takip sorusu soruyor): ${followUpContext}`
        );
      }

      const ai = getGeminiClient();
      const contents = userPromptParts.join("\n\n");

      const attempts: Array<{ model: string; withSearch: boolean; useThinkingLow: boolean }> = [];
      const primaryAvailable = Date.now() >= primaryCooldownUntil;

      if (primaryAvailable) {
        if (useWebGrounding) {
          attempts.push({ model: PRIMARY_MODEL, withSearch: true, useThinkingLow: true });
        }
        attempts.push({ model: PRIMARY_MODEL, withSearch: false, useThinkingLow: true });
      }
      if (useWebGrounding) {
        attempts.push({ model: FALLBACK_MODEL, withSearch: true, useThinkingLow: false });
      }
      attempts.push({ model: FALLBACK_MODEL, withSearch: false, useThinkingLow: false });

      let response: Awaited<ReturnType<typeof ai.models.generateContent>> | null = null;
      let lastErr: unknown;

      for (let i = 0; i < attempts.length; i++) {
        const step = attempts[i];
        try {
          // Only retry multiple times on the final fallback step so primary errors fail over fast
          const retries = i === attempts.length - 1 ? 2 : 0;
          response = await withRetry(
            () =>
              ai.models.generateContent({
                model: step.model,
                contents,
                config: {
                  systemInstruction,
                  ...(step.useThinkingLow
                    ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
                    : {}),
                  ...(step.withSearch ? { tools: [{ googleSearch: {} }] } : {}),
                },
              }),
            retries
          );
          break;
        } catch (err) {
          lastErr = err;
          if (step.model === PRIMARY_MODEL && !step.withSearch && (isQuotaError(err) || isTransientError(err))) {
            primaryCooldownUntil = Date.now() + 10 * 60 * 1000;
          }
          if (isAuthError(err) || i === attempts.length - 1) {
            throw err;
          }
          await new Promise((resolve) => setTimeout(resolve, 350));
        }
      }

      if (!response) {
        throw lastErr ?? new Error("EMPTY_RESPONSE");
      }

      const rawText = response.text ?? "";
      if (!rawText.trim()) {
        res.status(502).json({
          error: "Araştırma modeli boş bir yanıt döndürdü. Lütfen sorunuzu biraz daha detaylandırarak deneyin.",
        });
        return;
      }

      const { markdown, meta } = parseResearchOutput(rawText, query);

      const rawChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
      const webSources: Array<{ title: string; uri: string }> = [];
      const seenUris = new Set<string>();

      for (const chunk of rawChunks) {
        const web = (chunk as { web?: { uri?: string; title?: string } }).web;
        if (web?.uri && !seenUris.has(web.uri)) {
          seenUris.add(web.uri);
          webSources.push({
            title: web.title || web.uri,
            uri: web.uri,
          });
        }
      }

      res.json({
        query,
        lens,
        era,
        markdown,
        meta,
        webSources: webSources.slice(0, 6),
        tdvSources: tdvData.articles.map((art) => ({
          title: art.title,
          uri: art.uri,
          description: art.description,
        })),
        tdvSearchUrl: tdvData.searchUrl,
        generatedAt: new Date().toISOString(),
      });
    } catch (err) {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  app.post("/api/compare", async (req, res) => {
    try {
      const body = req.body as {
        dynastyA?: unknown;
        dynastyB?: unknown;
        focus?: unknown;
      };

      const dynastyA = typeof body.dynastyA === "string" ? body.dynastyA.trim() : "";
      const dynastyB = typeof body.dynastyB === "string" ? body.dynastyB.trim() : "";
      const focus = typeof body.focus === "string" ? body.focus.trim().slice(0, 200) : "";

      if (!dynastyA || !dynastyB || dynastyA === dynastyB) {
        res.status(400).json({
          error: "Karşılaştırma için birbirinden farklı iki İslam devleti veya hanedan seçin.",
        });
        return;
      }

      const ai = getGeminiClient();

      const [tdvA, tdvB] = await Promise.all([
        fetchTdvGroundings(dynastyA, 1),
        fetchTdvGroundings(dynastyB, 1),
      ]);
      const tdvCompareRefs = [...tdvA.articles, ...tdvB.articles];
      const tdvCompareContext =
        tdvCompareRefs.length > 0
          ? `\n\nTDV İslâm Ansiklopedisi (https://islamansiklopedisi.org.tr/) Başvuru Metinleri:\n${tdvCompareRefs
              .map((art) => `- ${art.title} (${art.uri}): ${art.excerpt.slice(0, 700)}`)
              .join("\n")}`
          : "";

      const prompt = `İslam tarihi açısından "${dynastyA}" ile "${dynastyB}" devletlerini/hanedanlarını karşılaştırmalı olarak analiz et.${
        focus ? ` Özellikle şu eksene odaklan: ${focus}.` : ""
      } Temel kaynak olarak TDV İslâm Ansiklopedisi (https://islamansiklopedisi.org.tr/) maddelerini ve terminolojisini esas al.${tdvCompareContext}`;

      const compareSchema = {
        type: Type.OBJECT,
        properties: {
          headline: {
            type: Type.STRING,
            description: "Karşılaştırma için editoryal başlık",
          },
          synthesis: {
            type: Type.STRING,
            description:
              "İki dönemin temel ortak noktaları ve ayrışmalarını özetleyen 2-3 cümlelik değerlendirme",
          },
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
          recommendedReading: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
        required: ["headline", "synthesis", "dimensions", "recommendedReading"],
      };

      const compareAttempts: Array<{ model: string; useThinkingLow: boolean }> = [];
      if (Date.now() >= primaryCooldownUntil) {
        compareAttempts.push({ model: PRIMARY_MODEL, useThinkingLow: true });
      }
      compareAttempts.push({ model: FALLBACK_MODEL, useThinkingLow: false });

      let response: Awaited<ReturnType<typeof ai.models.generateContent>> | null = null;
      let lastCompareErr: unknown;

      for (let i = 0; i < compareAttempts.length; i++) {
        const step = compareAttempts[i];
        try {
          const retries = i === compareAttempts.length - 1 ? 2 : 0;
          response = await withRetry(
            () =>
              ai.models.generateContent({
                model: step.model,
                contents: prompt,
                config: {
                  systemInstruction:
                    "Sen karşılaştırmalı İslam tarihi uzmanısın. Verilen iki hanedanı siyasi yapı, ilmi himaye, kültür-mimari ve tarihsel miras açısından dengeli biçimde kıyaslayıp yapılandırılmış JSON üret.",
                  ...(step.useThinkingLow
                    ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
                    : {}),
                  responseMimeType: "application/json",
                  responseSchema: compareSchema,
                },
              }),
            retries
          );
          break;
        } catch (err) {
          lastCompareErr = err;
          if (step.model === PRIMARY_MODEL && (isQuotaError(err) || isTransientError(err))) {
            primaryCooldownUntil = Date.now() + 10 * 60 * 1000;
          }
          if (isAuthError(err) || i === compareAttempts.length - 1) {
            throw err;
          }
          await new Promise((resolve) => setTimeout(resolve, 350));
        }
      }

      if (!response) {
        throw lastCompareErr ?? new Error("EMPTY_RESPONSE");
      }

      const rawJson = (response.text ?? "{}")
        .trim()
        .replace(/^```json\s*/i, "")
        .replace(/^```\s*/i, "")
        .replace(/\s*```$/i, "")
        .trim();

      const firstBrace = rawJson.indexOf("{");
      const lastBrace = rawJson.lastIndexOf("}");
      const jsonText =
        firstBrace !== -1 && lastBrace > firstBrace
          ? rawJson.slice(firstBrace, lastBrace + 1)
          : rawJson;

      const parsed = JSON.parse(jsonText) as {
        headline?: string;
        synthesis?: string;
        dimensions?: Array<{ criterion: string; firstValue: string; secondValue: string }>;
        recommendedReading?: string[];
      };

      res.json({
        dynastyA,
        dynastyB,
        headline: parsed.headline || `${dynastyA} ve ${dynastyB} Karşılaştırması`,
        synthesis: parsed.synthesis || "",
        dimensions: Array.isArray(parsed.dimensions) ? parsed.dimensions : [],
        recommendedReading: Array.isArray(parsed.recommendedReading)
          ? parsed.recommendedReading
          : [],
      });
    } catch (err) {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  app.post("/api/ottoman", async (req, res) => {
    try {
      const body = req.body as {
        text?: unknown;
        direction?: unknown;
      };

      const text = typeof body.text === "string" ? body.text.trim() : "";
      const direction = body.direction === "to-latin" ? "to-latin" : "to-ottoman";

      if (!text || text.length < 1 || text.length > 300) {
        res.status(400).json({
          error: "Lütfen en az 1, en fazla 300 karakter uzunluğunda bir kelime veya cümle girin.",
        });
        return;
      }

      const ai = getGeminiClient();

      const prompt =
        direction === "to-ottoman"
          ? `Aşağıdaki Latin harfli Türkçe / Osmanlıca metni klasik Osmanlı Türkçesi (Matbu / Nesih imlası) ile doğru biçimde yaz, akademik okunuşunu, günümüz Türkçesi anlamını, köken bilgisini ve öğrencinin öğrenebileceği harf-harf imla çözümlemesini ver:\n\nMetin: "${text}"`
          : `Aşağıdaki Osmanlı Türkçesi (Arap harfli) metni oku, Latin harfli akademik transkripsiyonunu (okunuşunu), günümüz Türkçesi açıklamasını, köken notunu ve harf-harf imla çözümlemesini ver:\n\nOsmanlıca Metin: "${text}"`;

      const ottomanSchema = {
        type: Type.OBJECT,
        properties: {
          ottomanScript: {
            type: Type.STRING,
            description: "Klasik Osmanlı Türkçesi imlasıyla metin (پ چ ژ گ ڭ ve ی harfleri uygun şekilde kullanılmış)",
          },
          latinReading: {
            type: Type.STRING,
            description: "Metnin akademik Latin harfli okunuşu",
          },
          modernMeaning: {
            type: Type.STRING,
            description: "Günümüz Türkçesindeki anlamı veya kısa açıklaması",
          },
          etymologyNote: {
            type: Type.STRING,
            description: "Kelimenin/ibarenin kökeni (Türkçe, Arapça, Farsça) ve yapısal notu",
          },
          letterBreakdown: {
            type: Type.ARRAY,
            description: "Metindeki ana kelimenin veya ilk 1-2 kelimenin en fazla 12 harflik çözümlemesi",
            items: {
              type: Type.OBJECT,
              properties: {
                letter: { type: Type.STRING, description: "Tek Osmanlıca harf" },
                name: { type: Type.STRING, description: "Harfin adı (örn. Elif, Kaf, Kef)" },
                role: { type: Type.STRING, description: "Kelimedeki sesi veya okutucu/ek görevi" },
              },
              required: ["letter", "name", "role"],
            },
          },
          orthographyNotes: {
            type: Type.ARRAY,
            description: "Bu metinden öğrenilecek 2-3 kısa Osmanlıca imla/okuma kuralı",
            items: { type: Type.STRING },
          },
        },
        required: [
          "ottomanScript",
          "latinReading",
          "modernMeaning",
          "etymologyNote",
          "letterBreakdown",
          "orthographyNotes",
        ],
      };

      const ottomanAttempts: Array<{ model: string; useThinkingLow: boolean }> = [];
      if (Date.now() >= primaryCooldownUntil) {
        ottomanAttempts.push({ model: PRIMARY_MODEL, useThinkingLow: true });
      }
      ottomanAttempts.push({ model: FALLBACK_MODEL, useThinkingLow: false });

      let response: Awaited<ReturnType<typeof ai.models.generateContent>> | null = null;
      let lastOttomanErr: unknown;

      for (let i = 0; i < ottomanAttempts.length; i++) {
        const step = ottomanAttempts[i];
        try {
          const retries = i === ottomanAttempts.length - 1 ? 2 : 0;
          response = await withRetry(
            () =>
              ai.models.generateContent({
                model: step.model,
                contents: prompt,
                config: {
                  systemInstruction: `Sen kıdemli bir Osmanlı Türkçesi paleografya ve imla uzmanısın. Kâmûs-ı Türkî ve TDV İslam Ansiklopedisi ölçütlerine göre kesin ve doğru klasik Osmanlı matbu imlası üretirsin.

KESİN KURALLAR:
1. "ottomanScript" alanı YALNIZCA Osmanlı Türkçesi (Arap alfabesi + پ چ ژ گ ڭ) harflerinden oluşmalıdır; ASLA Latin harfi içermemelidir.
2. Tüm kelimeleri eksiksiz Osmanlıca yaz: örneğin "Adalet mülkün temelidir" -> "عدالت ملكڭ تمليدر", "İlim ve hikmet" -> "علم و حكمت", "İstanbul Medreseleri" -> "استانبول مدرسه‌لری", "Osmanlı Devleti ve Hukuk" -> "عثمانلی دولتی و حقوق".
3. Arapça/Farsça kökenli kelimelerin özgün imlasını (ع، ح، خ، ذ، ص، ض، ط، ظ، ق، ك) koru; Türkçe eklerde klişe imlayı (-لر، -ده، -دن، -در، ڭ) uygula.
4. "letterBreakdown" dizisinde ilk kelimenin her harfini doğru sırayla (sağdan sola ilk harften son harfe) tek tek açıkla.
5. Açıklamaları net, öğretici, hatasız Türkçe ile yaz ve istenen JSON şemasını eksiksiz doldur.`,
                  ...(step.useThinkingLow
                    ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
                    : {}),
                  responseMimeType: "application/json",
                  responseSchema: ottomanSchema,
                },
              }),
            retries
          );
          break;
        } catch (err) {
          lastOttomanErr = err;
          if (step.model === PRIMARY_MODEL && (isQuotaError(err) || isTransientError(err))) {
            primaryCooldownUntil = Date.now() + 10 * 60 * 1000;
          }
          if (isAuthError(err) || i === ottomanAttempts.length - 1) {
            throw err;
          }
          await new Promise((resolve) => setTimeout(resolve, 350));
        }
      }

      if (!response) {
        throw lastOttomanErr ?? new Error("EMPTY_RESPONSE");
      }

      const rawJson = (response.text ?? "{}")
        .trim()
        .replace(/^```json\s*/i, "")
        .replace(/^```\s*/i, "")
        .replace(/\s*```$/i, "")
        .trim();

      const firstBrace = rawJson.indexOf("{");
      const lastBrace = rawJson.lastIndexOf("}");
      const jsonText =
        firstBrace !== -1 && lastBrace > firstBrace
          ? rawJson.slice(firstBrace, lastBrace + 1)
          : rawJson;

      const parsed = JSON.parse(jsonText) as {
        ottomanScript?: string;
        latinReading?: string;
        modernMeaning?: string;
        etymologyNote?: string;
        letterBreakdown?: Array<{ letter: string; name: string; role: string }>;
        orthographyNotes?: string[];
      };

      res.json({
        inputText: text,
        direction,
        ottomanScript: parsed.ottomanScript || (direction === "to-latin" ? text : ""),
        latinReading: parsed.latinReading || (direction === "to-ottoman" ? text : ""),
        modernMeaning: parsed.modernMeaning || "",
        etymologyNote: parsed.etymologyNote || "",
        letterBreakdown: Array.isArray(parsed.letterBreakdown)
          ? parsed.letterBreakdown.slice(0, 14)
          : [],
        orthographyNotes: Array.isArray(parsed.orthographyNotes)
          ? parsed.orthographyNotes.slice(0, 4)
          : [],
      });
    } catch (err) {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  app.post("/api/book-overview", async (req, res) => {
    try {
      const body = req.body as {
        bookTitle?: unknown;
        authorName?: unknown;
        discipline?: unknown;
        bookNote?: unknown;
        sourceUrl?: unknown;
      };

      const bookTitle = typeof body.bookTitle === "string" ? body.bookTitle.trim() : "";
      const authorName = typeof body.authorName === "string" ? body.authorName.trim() : "";
      const discipline =
        typeof body.discipline === "string" ? body.discipline.trim().slice(0, 120) : "";
      const bookNote =
        typeof body.bookNote === "string" ? body.bookNote.trim().slice(0, 300) : "";
      const sourceUrl =
        typeof body.sourceUrl === "string" ? body.sourceUrl.trim().slice(0, 300) : "";

      if (!bookTitle || bookTitle.length < 2 || bookTitle.length > 200 || !authorName) {
        res.status(400).json({
          error: "Özet oluşturmak için geçerli bir eser adı ve müellif bilgisi gereklidir.",
        });
        return;
      }

      // Ground with TDV İslâm Ansiklopedisi article (validate hostname to prevent SSRF)
      let tdvArticle: TdvArticleRef | null = null;
      if (sourceUrl) {
        try {
          const parsedUrl = new URL(sourceUrl);
          if (
            parsedUrl.protocol === "https:" &&
            parsedUrl.hostname === "islamansiklopedisi.org.tr" &&
            /^\/[a-z0-9\-/]+$/i.test(parsedUrl.pathname)
          ) {
            tdvArticle = await fetchTdvArticleExcerpt({
              title: bookTitle,
              slug: parsedUrl.pathname,
              description: bookNote,
            });
          }
        } catch {
          // Ignore malformed URL and fall back to TDV search
        }
      }

      if (!tdvArticle || !tdvArticle.excerpt || tdvArticle.excerpt.length < 60) {
        const tdvLookup = await fetchTdvGroundings(`${bookTitle} ${authorName}`, 1);
        if (tdvLookup.articles.length > 0) {
          tdvArticle = tdvLookup.articles[0];
        }
      }

      const ai = getGeminiClient();

      const promptParts = [
        `Eser Adı: ${bookTitle}`,
        `Müellif: ${authorName}`,
        discipline ? `İlim Dalı: ${discipline}` : "",
        bookNote ? `Katalog Notu: ${bookNote}` : "",
        tdvArticle && tdvArticle.excerpt
          ? `TDV İslâm Ansiklopedisi (https://islamansiklopedisi.org.tr/) Başvuru Metni (${tdvArticle.title} - ${tdvArticle.uri}):\n${tdvArticle.excerpt.slice(0, 1200)}`
          : "",
      ].filter(Boolean);

      const overviewSchema = {
        type: Type.OBJECT,
        properties: {
          summary: {
            type: Type.STRING,
            description:
              "Eserin içeriğini, yöntemini, temel bölümlerini ve İslam ilim tarihindeki yerini anlatan tek, akıcı, 3-4 cümlelik kısa bir akademik Türkçe paragraf.",
          },
        },
        required: ["summary"],
      };

      const overviewAttempts: Array<{ model: string; useThinkingLow: boolean }> = [];
      if (Date.now() >= primaryCooldownUntil) {
        overviewAttempts.push({ model: PRIMARY_MODEL, useThinkingLow: true });
      }
      overviewAttempts.push({ model: FALLBACK_MODEL, useThinkingLow: false });

      let response: Awaited<ReturnType<typeof ai.models.generateContent>> | null = null;
      let lastOverviewErr: unknown;

      for (let i = 0; i < overviewAttempts.length; i++) {
        const step = overviewAttempts[i];
        try {
          const retries = i === overviewAttempts.length - 1 ? 2 : 0;
          response = await withRetry(
            () =>
              ai.models.generateContent({
                model: step.model,
                contents: promptParts.join("\n\n"),
                config: {
                  systemInstruction:
                    "Sen İslam ilim ve kültür tarihi alanında uzman bir bibliyografya araştırmacısısın. Verilen klasik İslam eserinin içeriğini, telif amacını, yöntemini ve ilim tarihindeki önemini TDV İslâm Ansiklopedisi ölçütlerine bağlı kalarak YALNIZCA TEK BİR KISA PARAGRAF (3-4 cümle, yaklaşık 65-95 kelime) halinde, akıcı ve nesnel bir Türkçe ile özetle. Madde işareti, başlık veya ek açıklama kullanma.",
                  ...(step.useThinkingLow
                    ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
                    : {}),
                  responseMimeType: "application/json",
                  responseSchema: overviewSchema,
                },
              }),
            retries
          );
          break;
        } catch (err) {
          lastOverviewErr = err;
          if (step.model === PRIMARY_MODEL && (isQuotaError(err) || isTransientError(err))) {
            primaryCooldownUntil = Date.now() + 10 * 60 * 1000;
          }
          if (isAuthError(err) || i === overviewAttempts.length - 1) {
            throw err;
          }
          await new Promise((resolve) => setTimeout(resolve, 350));
        }
      }

      if (!response) {
        throw lastOverviewErr ?? new Error("EMPTY_RESPONSE");
      }

      const rawJson = (response.text ?? "{}")
        .trim()
        .replace(/^```json\s*/i, "")
        .replace(/^```\s*/i, "")
        .replace(/\s*```$/i, "")
        .trim();

      const firstBrace = rawJson.indexOf("{");
      const lastBrace = rawJson.lastIndexOf("}");
      const jsonText =
        firstBrace !== -1 && lastBrace > firstBrace
          ? rawJson.slice(firstBrace, lastBrace + 1)
          : rawJson;

      const parsed = JSON.parse(jsonText) as { summary?: string };
      const summary = (parsed.summary || "").replace(/\s+/g, " ").trim();

      if (!summary) {
        res.status(502).json({
          error: "Eser özeti oluşturulamadı. Lütfen tekrar deneyin.",
        });
        return;
      }

      res.json({
        bookTitle,
        authorName,
        summary,
        tdvReference: tdvArticle
          ? { title: tdvArticle.title, uri: tdvArticle.uri }
          : undefined,
      });
    } catch (err) {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  app.post("/api/ottoman/generate-manuscript", async (req, res) => {
    try {
      const body = req.body as {
        documentType?: unknown;
        topic?: unknown;
      };

      const documentType =
        typeof body.documentType === "string" && body.documentType.trim()
          ? body.documentType.trim().slice(0, 80)
          : "Ferman / Berat";
      const topic =
        typeof body.topic === "string" ? body.topic.trim().slice(0, 220) : "";

      const ai = getGeminiClient();

      const manuscriptSchema = {
        type: Type.OBJECT,
        properties: {
          title: {
            type: Type.STRING,
            description: "Belgenin Türkçe arşiv başlığı",
          },
          documentType: {
            type: Type.STRING,
            description: "Belge türü (örn. Ferman, Vakfiye, Tarih Kaydı, Mektup)",
          },
          eraLabel: {
            type: Type.STRING,
            description: "Temsil ettiği dönem ve üslup (örn. 16. Yüzyıl Klasik Dîvân Üslubu)",
          },
          scriptStyle: {
            type: Type.STRING,
            description: "Hat türü (örn. Rik'a, Nesih, Ta'lik, Dîvânî)",
          },
          ottomanManuscript: {
            type: Type.STRING,
            description:
              "Yalnızca klasik Osmanlı Türkçesi (Arap harfli + پ چ ژ گ ڭ) ile yazılmış, 3-5 satırlık gerçekçi ve okunabilir el yazması metni. Her satır yeni satır karakteri (\\n) ile ayrılmalıdır.",
          },
          archivalNote: {
            type: Type.STRING,
            description: "Metnin konusu ve üslubu hakkında tek cümlelik kısa tanıtım notu",
          },
        },
        required: [
          "title",
          "documentType",
          "eraLabel",
          "scriptStyle",
          "ottomanManuscript",
          "archivalNote",
        ],
      };

      const prompt = `Aşağıdaki tür ve konuda, Osmanlıca transkripsiyon ve okuma çalışması için özgün, tarihsel üsluba sadık 3-5 satırlık bir klasik Osmanlı Türkçesi el yazması metni oluştur:
Belge Türü: ${documentType}
${topic ? `Konu / İçerik Odağı: ${topic}` : "Konu: İlim, medrese, vakıf, şehir veya devlet idaresiyle ilgili klasik bir arşiv kaydı."}`;

      const genAttempts: Array<{ model: string; useThinkingLow: boolean }> = [];
      if (Date.now() >= primaryCooldownUntil) {
        genAttempts.push({ model: PRIMARY_MODEL, useThinkingLow: true });
      }
      genAttempts.push({ model: FALLBACK_MODEL, useThinkingLow: false });

      let response: Awaited<ReturnType<typeof ai.models.generateContent>> | null = null;
      let lastGenErr: unknown;

      for (let i = 0; i < genAttempts.length; i++) {
        const step = genAttempts[i];
        try {
          const retries = i === genAttempts.length - 1 ? 2 : 0;
          response = await withRetry(
            () =>
              ai.models.generateContent({
                model: step.model,
                contents: prompt,
                config: {
                  systemInstruction: `Sen Osmanlı diplomatikası ve paleografya alanında uzman bir arşiv tarihçisisin. Transkripsiyon pratiği için gerçekçi, dilbilgisi ve klasik imlası eksiksiz Osmanlı Türkçesi belge/yazma metinleri üretirsin.

KURALLAR:
1. "ottomanManuscript" alanı YALNIZCA Osmanlı Türkçesi (Arap alfabesi + پ چ ژ گ ڭ) harflerinden ve noktalama işaretlerinden oluşmalıdır; ASLA Latin harfi veya parantez içi Türkçe çeviri içermemelidir.
2. Metin 3 ila 5 satır uzunluğunda, klasik arşiv kalıplarına uygun (ör. باعث تحرير حروف اولدركه، فرمان همايونم موجبنجه، تاريخ هجرى) ve okunaklı olmalıdır.
3. Kâmûs-ı Türkî ve TDV İslâm Ansiklopedisi ölçütlerine uygun sahih Osmanlıca imla kullan.`,
                  ...(step.useThinkingLow
                    ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
                    : {}),
                  responseMimeType: "application/json",
                  responseSchema: manuscriptSchema,
                },
              }),
            retries
          );
          break;
        } catch (err) {
          lastGenErr = err;
          if (step.model === PRIMARY_MODEL && (isQuotaError(err) || isTransientError(err))) {
            primaryCooldownUntil = Date.now() + 10 * 60 * 1000;
          }
          if (isAuthError(err) || i === genAttempts.length - 1) {
            throw err;
          }
          await new Promise((resolve) => setTimeout(resolve, 350));
        }
      }

      if (!response) {
        throw lastGenErr ?? new Error("EMPTY_RESPONSE");
      }

      const rawJson = (response.text ?? "{}")
        .trim()
        .replace(/^```json\s*/i, "")
        .replace(/^```\s*/i, "")
        .replace(/\s*```$/i, "")
        .trim();
      const firstBrace = rawJson.indexOf("{");
      const lastBrace = rawJson.lastIndexOf("}");
      const jsonText =
        firstBrace !== -1 && lastBrace > firstBrace
          ? rawJson.slice(firstBrace, lastBrace + 1)
          : rawJson;

      const parsed = JSON.parse(jsonText) as {
        title?: string;
        documentType?: string;
        eraLabel?: string;
        scriptStyle?: string;
        ottomanManuscript?: string;
        archivalNote?: string;
      };

      if (!parsed.ottomanManuscript?.trim()) {
        res.status(502).json({
          error: "Örnek el yazması metni oluşturulamadı. Lütfen tekrar deneyin.",
        });
        return;
      }

      res.json({
        title: parsed.title || `${documentType} Örneği`,
        documentType: parsed.documentType || documentType,
        eraLabel: parsed.eraLabel || "Klasik Osmanlı Arşiv Üslubu",
        scriptStyle: parsed.scriptStyle || "Nesih / Rik'a",
        ottomanManuscript: parsed.ottomanManuscript.trim(),
        archivalNote: parsed.archivalNote || "",
      });
    } catch (err) {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  app.post("/api/ottoman/transcribe", async (req, res) => {
    try {
      const body = req.body as {
        ottomanText?: unknown;
        imageBase64?: unknown;
        mimeType?: unknown;
        scriptHint?: unknown;
        contextNote?: unknown;
      };

      const ottomanText =
        typeof body.ottomanText === "string" ? body.ottomanText.trim().slice(0, 4000) : "";
      const imageBase64 =
        typeof body.imageBase64 === "string" ? body.imageBase64.trim() : "";
      const mimeType = typeof body.mimeType === "string" ? body.mimeType.trim() : "";
      const scriptHint =
        typeof body.scriptHint === "string" ? body.scriptHint.trim().slice(0, 80) : "";
      const contextNote =
        typeof body.contextNote === "string" ? body.contextNote.trim().slice(0, 300) : "";

      const allowedMimes = new Set(["image/jpeg", "image/png", "image/webp"]);
      const hasImage = imageBase64.length > 0;

      if (!hasImage && ottomanText.length < 2) {
        res.status(400).json({
          error:
            "Transkripsiyon için bir el yazması görseli yükleyin veya Osmanlıca metin girin.",
        });
        return;
      }

      if (hasImage) {
        if (!allowedMimes.has(mimeType)) {
          res.status(400).json({
            error: "Yalnızca JPG, PNG veya WebP biçimindeki görseller desteklenmektedir.",
          });
          return;
        }
        // Approx 8MB binary cap (~11M base64 chars)
        if (imageBase64.length > 11_000_000) {
          res.status(400).json({
            error: "Yüklenen görsel çok büyük. Lütfen 8 MB'tan küçük bir dosya seçin.",
          });
          return;
        }
      }

      const ai = getGeminiClient();

      const transcribeSchema = {
        type: Type.OBJECT,
        properties: {
          detectedScript: {
            type: Type.STRING,
            description:
              "Tespit edilen hat türü ve metnin dönem/belge niteliği (örn. 19. Yüzyıl Rik'a / Arşiv Belgesi)",
          },
          ottomanText: {
            type: Type.STRING,
            description:
              "El yazmasından okunan veya verilen tam Osmanlı Türkçesi (Arap harfli) metin, satırları korunmuş biçimde",
          },
          academicTranscription: {
            type: Type.STRING,
            description:
              "Metnin Latin harflerine akademik transkripsiyonu (â, î, û ve tamlama bağlaçlarıyla doğru okunuş)",
          },
          modernTurkish: {
            type: Type.STRING,
            description:
              "Metnin günümüz modern Türkçesine akıcı, anlaşılır ve aslına sadık tam çevirisi",
          },
          lineByLine: {
            type: Type.ARRAY,
            description: "Metnin satır veya cümle bazında karşılaştırmalı dökümü (en fazla 10 satır)",
            items: {
              type: Type.OBJECT,
              properties: {
                ottoman: { type: Type.STRING, description: "Osmanlıca satır" },
                transcription: {
                  type: Type.STRING,
                  description: "Satırın Latin harfli transkripsiyonu",
                },
                modern: {
                  type: Type.STRING,
                  description: "Satırın günümüz Türkçesine çevirisi",
                },
              },
              required: ["ottoman", "transcription", "modern"],
            },
          },
          glossary: {
            type: Type.ARRAY,
            description:
              "Metinde geçen önemli Osmanlıca/arşiv kelimeleri ve terimleri için kısa sözlük (en fazla 8 terim)",
            items: {
              type: Type.OBJECT,
              properties: {
                term: { type: Type.STRING, description: "Osmanlıca yazımı" },
                reading: { type: Type.STRING, description: "Okunuşu" },
                meaning: { type: Type.STRING, description: "Günümüz Türkçesindeki karşılığı" },
              },
              required: ["term", "reading", "meaning"],
            },
          },
          paleographyNotes: {
            type: Type.ARRAY,
            description:
              "Yazının okunuşu, imla özellikleri, varsa silik/okunması güç yerler veya diplomatika kalıpları hakkında 2-3 kısa not",
            items: { type: Type.STRING },
          },
        },
        required: [
          "detectedScript",
          "ottomanText",
          "academicTranscription",
          "modernTurkish",
          "lineByLine",
          "glossary",
          "paleographyNotes",
        ],
      };

      const instructionPrompt = hasImage
        ? `Bu Osmanlı Türkçesi / İslam el yazması veya matbu belge görselini paleografya titizliğiyle oku. Önce görseldeki özgün Osmanlıca metni çıkar, ardından Latin harfli akademik transkripsiyonunu yap ve günümüz modern Türkçesine akıcı biçimde çevir. Satır satır döküm, metinde geçen eski terimler sözlüğü ve kısa paleografya notları ekle.${
            scriptHint ? `\nKullanıcının belirttiği hat türü ipucu: ${scriptHint}` : ""
          }${contextNote ? `\nBelge bağlam notu: ${contextNote}` : ""}${
            ottomanText ? `\nKullanıcının ek metin notu: ${ottomanText}` : ""
          }`
        : `Aşağıdaki Osmanlı Türkçesi el yazması metninin Latin harfli akademik transkripsiyonunu yap, günümüz modern Türkçesine akıcı ve aslına sadık biçimde çevir; satır/cümle bazında karşılaştırmalı döküm, önemli terimler sözlüğü ve kısa paleografya/imla notları ver.${
            scriptHint ? `\nHat / belge türü bilgisi: ${scriptHint}` : ""
          }${contextNote ? `\nBağlam notu: ${contextNote}` : ""}\n\nOsmanlıca Metin:\n${ottomanText}`;

      const contents = hasImage
        ? {
            parts: [
              {
                inlineData: {
                  mimeType,
                  data: imageBase64,
                },
              },
              { text: instructionPrompt },
            ],
          }
        : instructionPrompt;

      const transcribeAttempts: Array<{ model: string; useThinkingLow: boolean }> = [];
      if (Date.now() >= primaryCooldownUntil) {
        transcribeAttempts.push({ model: PRIMARY_MODEL, useThinkingLow: true });
      }
      transcribeAttempts.push({ model: FALLBACK_MODEL, useThinkingLow: false });

      let response: Awaited<ReturnType<typeof ai.models.generateContent>> | null = null;
      let lastTranscribeErr: unknown;

      for (let i = 0; i < transcribeAttempts.length; i++) {
        const step = transcribeAttempts[i];
        try {
          const retries = i === transcribeAttempts.length - 1 ? 2 : 0;
          response = await withRetry(
            () =>
              ai.models.generateContent({
                model: step.model,
                contents,
                config: {
                  systemInstruction: `Sen kıdemli bir Osmanlı paleografya, diplomatika ve transkripsiyon uzmanısın. TDV İslâm Ansiklopedisi ve Kâmûs-ı Türkî transkripsiyon standartlarına göre el yazması ve arşiv metinlerini çözümlersin.

KURALLAR:
1. Görselde okunması güç veya yıpranmış bölümler varsa uydurmak yerine "[okunamadı]" veya "[...?]" şeklinde akademik dürüstlükle işaretle ve paleographyNotes kısmında belirt.
2. "academicTranscription" alanında metnin özgün kelimelerini koruyarak doğru Latin harfli okunuşunu ver (tamlamalarda -ı/-i/-ü, uzun ünlülerde â/î/û kullan).
3. "modernTurkish" alanında metni çağdaş bir okurun rahatça anlayacağı akıcı ve duru günümüz Türkçesine çevir; tarihsel anlam kaybına yol açma.
4. "lineByLine" alanında her satırı/cümleyi özgün Osmanlıcası, transkripsiyonu ve modern Türkçe karşılığıyla eşleştir.`,
                  ...(step.useThinkingLow
                    ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
                    : {}),
                  responseMimeType: "application/json",
                  responseSchema: transcribeSchema,
                },
              }),
            retries
          );
          break;
        } catch (err) {
          lastTranscribeErr = err;
          if (step.model === PRIMARY_MODEL && (isQuotaError(err) || isTransientError(err))) {
            primaryCooldownUntil = Date.now() + 10 * 60 * 1000;
          }
          if (isAuthError(err) || i === transcribeAttempts.length - 1) {
            throw err;
          }
          await new Promise((resolve) => setTimeout(resolve, 350));
        }
      }

      if (!response) {
        throw lastTranscribeErr ?? new Error("EMPTY_RESPONSE");
      }

      const rawJson = (response.text ?? "{}")
        .trim()
        .replace(/^```json\s*/i, "")
        .replace(/^```\s*/i, "")
        .replace(/\s*```$/i, "")
        .trim();
      const firstBrace = rawJson.indexOf("{");
      const lastBrace = rawJson.lastIndexOf("}");
      const jsonText =
        firstBrace !== -1 && lastBrace > firstBrace
          ? rawJson.slice(firstBrace, lastBrace + 1)
          : rawJson;

      const parsed = JSON.parse(jsonText) as {
        detectedScript?: string;
        ottomanText?: string;
        academicTranscription?: string;
        modernTurkish?: string;
        lineByLine?: Array<{ ottoman: string; transcription: string; modern: string }>;
        glossary?: Array<{ term: string; reading: string; meaning: string }>;
        paleographyNotes?: string[];
      };

      res.json({
        detectedScript: parsed.detectedScript || scriptHint || "Osmanlı Türkçesi Metni",
        ottomanText: parsed.ottomanText || ottomanText,
        academicTranscription: parsed.academicTranscription || "",
        modernTurkish: parsed.modernTurkish || "",
        lineByLine: Array.isArray(parsed.lineByLine) ? parsed.lineByLine.slice(0, 12) : [],
        glossary: Array.isArray(parsed.glossary) ? parsed.glossary.slice(0, 10) : [],
        paleographyNotes: Array.isArray(parsed.paleographyNotes)
          ? parsed.paleographyNotes.slice(0, 5)
          : [],
      });
    } catch (err) {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  app.post("/api/ottoman/dictionary", async (req, res) => {
    try {
      const body = req.body as {
        word?: unknown;
        context?: unknown;
      };

      const word = typeof body.word === "string" ? body.word.trim().replace(/\s+/g, " ") : "";
      const context =
        typeof body.context === "string"
          ? body.context.trim().replace(/\s+/g, " ").slice(0, 420)
          : "";

      if (!word || word.length < 1 || word.length > 90) {
        res.status(400).json({
          error: "Sözlük sorgusu için 1 ile 90 karakter arasında bir kelime veya terkip seçin.",
        });
        return;
      }

      const ai = getGeminiClient();

      const dictionarySchema = {
        type: Type.OBJECT,
        properties: {
          ottomanScript: {
            type: Type.STRING,
            description:
              "Kelimenin veya terkibin klasik Osmanlı Türkçesi (Arap harfli matbu) imlası",
          },
          latinReading: {
            type: Type.STRING,
            description:
              "Akademik Latin harfli okunuş (uzun ünlüler â/î/û ile gösterilmiş)",
          },
          origin: {
            type: Type.STRING,
            description:
              "Köken bilgisi (örn. Arapça, Farsça, Türkçe, Arapça–Farsça terkip)",
          },
          root: {
            type: Type.STRING,
            description:
              "Varsa sülâsî kök harfleri veya kelime kökü (örn. d-r-s / درس veya Türkçe kök)",
          },
          partOfSpeech: {
            type: Type.STRING,
            description:
              "Sözcük türü (örn. İsim, Sıfat, İsim Tamlaması, Sıfat Tamlaması, Fiil, Terim)",
          },
          contextualMeaning: {
            type: Type.STRING,
            description:
              "Verilen cümle/bağlam içindeki tam karşılığı ve işlevi (1-2 cümle)",
          },
          definitions: {
            type: Type.ARRAY,
            description:
              "Kâmûs-ı Türkî ve Kubbealtı Lugatı üslubunda 2 ila 4 maddelik sözlük anlamları",
            items: { type: Type.STRING },
          },
          relatedTerms: {
            type: Type.ARRAY,
            description:
              "Aynı kökten veya anlam alanından 2-3 ilgili Osmanlı Türkçesi kelime/terim",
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
          usageExample: {
            type: Type.STRING,
            description: "Klasik arşiv veya tarih metinlerinden kısa bir kullanım örneği",
          },
          historicalNote: {
            type: Type.STRING,
            description:
              "Kelimenin Osmanlı idari, ilmi veya edebi kültüründeki kullanımına dair kısa not",
          },
        },
        required: [
          "ottomanScript",
          "latinReading",
          "origin",
          "partOfSpeech",
          "definitions",
          "relatedTerms",
        ],
      };

      const prompt = `Aşağıdaki Osmanlı Türkçesi veya tarihsel Türkçe kelime/terkip için kapsamlı bir "Bağlamsal Osmanlı Türkçesi Sözlük" maddesi hazırla.

Seçilen Kelime / Terkip: "${word}"${
        context ? `\nGeçtiği Bağlam (Cümle / Metin Parçası): "${context}"` : ""
      }

Kelime Osmanlıca (Arap harfli) ise doğru Latin okunuşunu ve günümüz Türkçesi karşılıklarını ver; Latin harfli ise klasik Osmanlıca imlasını ve Osmanlı Türkçesi sözlük karşılıklarını ver. Eğer kelime ek almışsa (çoğul, iyelik, hâl eki vb.) hem kökünü hem de bağlamdaki çekimli anlamını açıkla.`;

      const dictAttempts: Array<{ model: string; useThinkingLow: boolean }> = [];
      if (Date.now() >= primaryCooldownUntil) {
        dictAttempts.push({ model: PRIMARY_MODEL, useThinkingLow: true });
      }
      dictAttempts.push({ model: FALLBACK_MODEL, useThinkingLow: false });

      let response: Awaited<ReturnType<typeof ai.models.generateContent>> | null = null;
      let lastDictErr: unknown;

      for (let i = 0; i < dictAttempts.length; i++) {
        const step = dictAttempts[i];
        try {
          const retries = i === dictAttempts.length - 1 ? 2 : 0;
          response = await withRetry(
            () =>
              ai.models.generateContent({
                model: step.model,
                contents: prompt,
                config: {
                  systemInstruction: `Sen Şemseddin Sâmî'nin Kâmûs-ı Türkî'si, Ferit Devellioğlu'nun Osmanlıca-Türkçe Ansiklopedik Lûgati ve TDV İslâm Ansiklopedisi ölçütleriyle çalışan bir Osmanlı Türkçesi sözlükbilimcisisin.

KURALLAR:
1. "ottomanScript" alanı YALNIZCA doğru klasik Osmanlı Türkçesi (Arap alfabesi + پ چ ژ گ ڭ) harfleriyle yazılmalıdır; Latin harfi içermemelidir.
2. "latinReading" alanında akademik uzunluk işaretlerini (â, î, û) ve terkip bağlarını (-ı, -i, -ü) özenle kullan.
3. "definitions" dizisinde en önemli ve en doğru 2-4 sözlük anlamını açık, duru Türkçe ile ver.
4. Bağlam verilmişse "contextualMeaning" alanında kelimenin özellikle o cümledeki görevini ve anlamını net biçimde belirt.
5. Uydurma bilgi verme; emin olmadığın kökenleri ihtiyatlı biçimde ifade et.`,
                  ...(step.useThinkingLow
                    ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
                    : {}),
                  responseMimeType: "application/json",
                  responseSchema: dictionarySchema,
                },
              }),
            retries
          );
          break;
        } catch (err) {
          lastDictErr = err;
          if (step.model === PRIMARY_MODEL && (isQuotaError(err) || isTransientError(err))) {
            primaryCooldownUntil = Date.now() + 10 * 60 * 1000;
          }
          if (isAuthError(err) || i === dictAttempts.length - 1) {
            throw err;
          }
          await new Promise((resolve) => setTimeout(resolve, 300));
        }
      }

      if (!response) {
        throw lastDictErr ?? new Error("EMPTY_RESPONSE");
      }

      const rawJson = (response.text ?? "{}")
        .trim()
        .replace(/^```json\s*/i, "")
        .replace(/^```\s*/i, "")
        .replace(/\s*```$/i, "")
        .trim();
      const firstBrace = rawJson.indexOf("{");
      const lastBrace = rawJson.lastIndexOf("}");
      const jsonText =
        firstBrace !== -1 && lastBrace > firstBrace
          ? rawJson.slice(firstBrace, lastBrace + 1)
          : rawJson;

      const parsed = JSON.parse(jsonText) as {
        ottomanScript?: string;
        latinReading?: string;
        origin?: string;
        root?: string;
        partOfSpeech?: string;
        contextualMeaning?: string;
        definitions?: string[];
        relatedTerms?: Array<{ ottoman: string; latin: string; gloss: string }>;
        usageExample?: string;
        historicalNote?: string;
      };

      const latinForSearch = (parsed.latinReading || word).replace(/[âîû]/gi, (m) => {
        const map: Record<string, string> = { â: "a", Â: "A", î: "i", Î: "I", û: "u", Û: "U" };
        return map[m] || m;
      });

      res.json({
        query: word,
        ottomanScript: parsed.ottomanScript || "",
        latinReading: parsed.latinReading || word,
        origin: parsed.origin || "Osmanlı Türkçesi",
        root: parsed.root || undefined,
        partOfSpeech: parsed.partOfSpeech || "İsim",
        contextualMeaning: parsed.contextualMeaning || undefined,
        definitions: Array.isArray(parsed.definitions) ? parsed.definitions.slice(0, 5) : [],
        relatedTerms: Array.isArray(parsed.relatedTerms) ? parsed.relatedTerms.slice(0, 4) : [],
        usageExample: parsed.usageExample || undefined,
        historicalNote: parsed.historicalNote || undefined,
        tdvSearchUrl: `https://islamansiklopedisi.org.tr/arama/?q=${encodeURIComponent(latinForSearch)}`,
        sourceKind: "contextual",
      });
    } catch (err) {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== "production") {
    const disableHmr = process.env.DISABLE_HMR === "true";
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        ws: { server: httpServer },
        hmr: !disableHmr,
        watch: disableHmr ? null : undefined,
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`Mizanü't-Tarih server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();

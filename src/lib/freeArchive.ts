import { queryShamelaMcp } from "./shamelaMcp";

const WIKI_API = "https://tr.wikipedia.org/w/api.php";
const TABARI_WIKISOURCE_API = "https://ar.wikisource.org/w/api.php";

function decodeHtmlEntities(text: string): string {
  return text
    .replace(/<[^>]+>/g, "")
    .replace(/&#039;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .trim();
}

function simplifyHistoricalQuery(raw: string): string {
  return raw
    // Apostrof ve sonrasındaki Türkçe çekim eklerini temizle (Örn: Beytü'l-Hikme'de -> Beytülhikme / Beytü'l-Hikme)
    .replace(/['’](da|de|ta|te|dan|den|tan|ten|nın|nin|nun|nün|ın|in|un|ün|ya|ye|a|e|ı|i|u|ü|yla|yle|la|le)\b/gi, "")
    .replace(/[?!.,;:()"“”]/g, " ")
    .replace(
      /\b(nedir|nelerdir|nasıldır|kimdir|hakkında|tarihsel|arka|planı|etkileri|önemi|özetle|incele|analiz|et|olayının|konusunun|klasik|kaynaklardaki|kaynaklardakı|yeri|döneminin|döneminde|siyasi|ilmi|sonuçları|yürütülen|faaliyetlerinin|kurumsal|işleyişi|hangi|nasıl|neden|niçin|örgütlendi|gelişti|bilim|dalları|ve)\b/gi,
      " "
    )
    .replace(/\b(vakıası|vakası|hadisesi)\b/gi, "olayı")
    .replace(/\s+/g, " ")
    .trim();
}

const IRRELEVANT_WIKI_PATTERN =
  /\b(video oyunu|futbol|basketbol|albümü|şarkısı|filmi|dizisi|stadyumu|kulübü|playStation|xbox|nintendo|ea sports)\b/i;

async function queryWikiRaw(searchTerm: string, limit: number) {
  const url = `${WIKI_API}?action=query&list=search&srsearch=${encodeURIComponent(searchTerm)}&srlimit=${limit + 3}&format=json&origin=*`;
  const res = await fetch(url);
  const data = await res.json();
  const raw = (data?.query?.search || []) as Array<{ title: string; snippet: string; pageid: number }>;
  // Oyun, spor, müzik gibi alakasız maddeleri ele
  const filtered = raw.filter(
    (item) => !IRRELEVANT_WIKI_PATTERN.test(item.title) && !IRRELEVANT_WIKI_PATTERN.test(item.snippet)
  );
  return filtered.slice(0, limit);
}

export async function searchWikiArticles(term: string, limit = 4) {
  const cleaned = simplifyHistoricalQuery(term);
  const words = cleaned.split(" ").filter(Boolean);

  // Önce temizlenmiş ana terimle ara
  const primary = words.slice(0, 3).join(" ") || term.slice(0, 30);
  let hits = await queryWikiRaw(primary, limit);
  if (hits.length > 0) return hits;

  // Sonuç çıkmazsa "İslam tarihi" bağlamıyla dene
  if (words.length >= 1) {
    hits = await queryWikiRaw(`${words.slice(0, 2).join(" ")} İslam`, limit);
    if (hits.length > 0) return hits;
  }

  if (words.length >= 1) {
    hits = await queryWikiRaw(words[0], limit);
    if (hits.length > 0) return hits;
  }

  return [];
}

export async function fetchWikiExtract(title: string, chars = 3200) {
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
    url: firstPage?.fullurl || `https://tr.wikipedia.org/wiki/${encodeURIComponent(title)}`,
  };
}

async function searchTabariChronicle(topicTitle: string, hijriYears: string[]) {
  try {
    const yearHint = hijriYears[0] ? hijriYears[0].replace(/[^\d]/g, "") : "";
    const arQuery = yearHint
      ? `"تاريخ الطبري" سنة ${yearHint}`
      : `"تاريخ الطبري" ${topicTitle.split(" ")[0]}`;
    const url = `${TABARI_WIKISOURCE_API}?action=query&list=search&srsearch=${encodeURIComponent(arQuery)}&srlimit=2&format=json&origin=*`;
    const res = await fetch(url);
    const data = await res.json();
    const hits = (data?.query?.search || []) as Array<{ title: string; snippet: string }>;
    return hits.map((h) => ({
      title: h.title,
      snippet: decodeHtmlEntities(h.snippet),
      url: `https://ar.wikisource.org/wiki/${encodeURIComponent(h.title)}`,
    }));
  } catch {
    return [];
  }
}

function formatWikiToMarkdown(
  mainTitle: string,
  extract: string,
  related: Array<{ title: string; snippet: string }>,
  tabariHits: Array<{ title: string; snippet: string; url: string }>,
  shamelaHits: Array<{ title: string; excerpt: string }>,
  hijriList: string[]
) {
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

  formatted.push("## Taberî Tarihi (Târîhu'l-Ümem ve'l-Mülûk) Kayıtları");
  const hijriNote =
    hijriList.length > 0
      ? `İlgili olay Taberî'nin yıllık (havliyyât) tasnifinde **${hijriList.join(", ")}** yılları faslında ele alınır.`
      : "Ebû Ca'fer Muhammed b. Cerîr et-Taberî (ö. 310/923), olayları Hicrî yıllara göre tasnif ederek farklı râvî zincirlerini (Ebû Mihnef, Seyf b. Ömer, Vâkıdî, Medâinî vb.) karşılaştırmalı biçimde nakleder.";
  formatted.push(hijriNote);

  for (const item of tabariHits) {
    formatted.push(`- **${item.title}:** ${item.snippet}...`);
  }

  if (shamelaHits.length > 0) {
    formatted.push("## el-Mektebetü'ş-Şâmile (MCP) Canlı Kaynak Taraması");
    for (const sh of shamelaHits) {
      formatted.push(`- **${sh.title}:** ${sh.excerpt}...`);
    }
  }

  if (related.length > 1) {
    formatted.push("## İlişkili Arşiv Başlıkları ve Kavramlar");
    for (const item of related.slice(1)) {
      const cleanSnippet = decodeHtmlEntities(item.snippet);
      formatted.push(`- **${item.title}:** ${cleanSnippet}...`);
    }
  }

  return formatted.join("\n\n");
}

function extractDatesFromText(text: string) {
  const matches = Array.from(
    new Set(text.match(/\b(5\d{2}|6\d{2}|7\d{2}|8\d{2}|9\d{2}|1[0-8]\d{2})\b/g) || [])
  );
  return matches.slice(0, 4).map((y) => {
    const miladi = Number(y);
    const hijri = Math.max(1, Math.round((miladi - 622) * 1.0307));
    return { hijri: `H. ~${hijri}`, miladi: `M. ${miladi}`, label: `${miladi} yılı tarihsel kaydı` };
  });
}

function transliterateToOttomanBasic(input: string) {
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

export async function handleFreeArchiveRoute(
  pathname: string,
  body: Record<string, unknown>
): Promise<unknown> {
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
          extract: `"${query}" başlığı için doğrudan madde bulunamadı. Aşağıdaki TDV İslâm Ansiklopedisi bağlantısından arama yapabilirsiniz.`,
          url: `https://islamansiklopedisi.org.tr/arama/?q=${encodeURIComponent(query)}`,
        };

    const keyDates = extractDatesFromText(article.extract);
    const hijriYears = keyDates.map((d) => d.hijri);
    const [tabariHits, shamelaHits] = await Promise.all([
      searchTabariChronicle(article.title, hijriYears),
      queryShamelaMcp(article.title),
    ]);

    const markdown = formatWikiToMarkdown(
      article.title,
      article.extract,
      hits,
      tabariHits,
      shamelaHits,
      hijriYears
    );
    const firstSentence = article.extract.split(".")[0] || article.title;

    return {
      query,
      lens,
      era,
      markdown,
      meta: {
        title: article.title,
        subtitle: "Taberî Tarihi, Şâmile MCP ve Açık Ansiklopedi Arşiv Derlemesi",
        periodLabel: era === "all" ? "Genel İslam Tarihi" : era.toUpperCase(),
        pullQuote: `${firstSentence}.`,
        keyDates,
        classicalSources: [
          {
            author: "İbn Cerîr et-Taberî (ö. 310/923)",
            work: "Târîhu'l-Ümem ve'l-Mülûk (Târîhu't-Taberî)",
            note: hijriYears[0]
              ? `${hijriYears[0]} yılı olayları faslı — Ana kronik kaynağı`
              : "İslam tarihinin temel yıllık (havliyyât) ana kaynağı",
          },
          {
            author: "el-Mektebetü'ş-Şâmile (MCP)",
            work: "Klasik İslam Tarihi Külliyatı",
            note: shamelaHits.length > 0 ? `${shamelaHits.length} ilgili kayıt tarandı` : "mcp.shamela.ws canlı arşivi",
          },
          {
            author: "TDV İslâm Ansiklopedisi",
            work: article.title,
            note: "Türkiye Diyanet Vakfı İslâm Ansiklopedisi ilgili madde kaydı",
          },
        ],
        keyFigures: hits.map((h) => h.title).slice(0, 4),
        followUpQuestions: [
          `${article.title} konusunun Taberî ve klasik kaynaklardaki rivayetleri nelerdir?`,
          `${article.title} döneminin siyasi ve ilmi sonuçları nelerdir?`,
        ],
      },
      webSources: [
        {
          title: `TDV İslâm Ansiklopedisi: ${article.title}`,
          uri: `https://islamansiklopedisi.org.tr/arama/?q=${encodeURIComponent(article.title)}`,
        },
        {
          title: "TDV İslâm Ansiklopedisi: Târîhu'l-Ümem ve'l-Mülûk (Taberî)",
          uri: "https://islamansiklopedisi.org.tr/tarihul-umem-vel-muluk",
        },
        ...tabariHits.map((t) => ({ title: `Taberî Metni (Arapça): ${t.title}`, uri: t.url })),
        { title: `Ansiklopedi Maddesi: ${article.title}`, uri: article.url },
      ],
      tdvSources: [],
      tdvSearchUrl: `https://islamansiklopedisi.org.tr/arama/?q=${encodeURIComponent(query)}`,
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
        : `${authorName} tarafından kaleme alınan "${bookTitle}", ${bookNote || "kendi ilim dalında temel başvuru kaynaklarından biridir."} Tam akademik maddeye TDV İslâm Ansiklopedisi bağlantısından ulaşabilirsiniz.`;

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
      hitsA[0]
        ? fetchWikiExtract(hitsA[0].title, 700)
        : Promise.resolve({ title: dynastyA, extract: dynastyA, url: "" }),
      hitsB[0]
        ? fetchWikiExtract(hitsB[0].title, 700)
        : Promise.resolve({ title: dynastyB, extract: dynastyB, url: "" }),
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
        "Taberî — Târîhu'l-Ümem ve'l-Mülûk",
        `TDV İslâm Ansiklopedisi — "${dynastyA}" ve "${dynastyB}" Maddeleri`,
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
      etymologyNote:
        "Arapça ve Farsça kökenli kelimelerde uzun ünlüler (elif, vav, ye) korunur; Türkçe ekler ise kalınlık-incelik uyumuna göre yazılır.",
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
      archivalNote:
        "Ücretsiz arşiv örneği: Medrese ve vakıf görevlilerinin haklarının korunmasına dair klasik hüküm kalıbı.",
    };
  }

  if (pathname.endsWith("/api/ottoman/transcribe")) {
    const ottomanText =
      String(body.ottomanText || "").trim() || "مِيزَانُ التَّارِيخِ وَ الْعُلُومِ";
    return {
      detectedScript: "Matbu / Nesih (Yerel Çözümleme)",
      ottomanText,
      academicTranscription: ottomanText,
      modernTurkish:
        "Ücretsiz arşiv modunda metin satır bazında korundu. Görsel OCR çözümlemesi için isteğe bağlı Gemini anahtarı ekleyebilirsiniz.",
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
      contextualMeaning:
        article?.extract.split(".")[0] || `${word} kavramının klasik metinlerdeki ıstılah anlamı.`,
      definitions: [
        article?.extract.split("\n")[0] ||
          `${word}: Klasik Osmanlı ve İslam tarihi kaynaklarında geçen kavram.`,
      ],
      relatedTerms: [],
      usageExample: `Tarih ve vakıf kayıtlarında "${word}" tabiri sıkça zikredilir.`,
      historicalNote: "TDV İslâm Ansiklopedisi bağlantısından detaylı madde taraması yapabilirsiniz.",
      tdvSearchUrl: `https://islamansiklopedisi.org.tr/arama/?q=${encodeURIComponent(word)}`,
      sourceKind: "contextual",
    };
  }

  throw new Error("Desteklenmeyen arşiv rotası.");
}
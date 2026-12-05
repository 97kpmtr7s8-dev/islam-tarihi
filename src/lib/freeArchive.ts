import { queryShamelaMcp } from "./shamelaMcp";
import { extractArabicScriptFromImage } from "./browserOcr";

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
  const filtered = raw.filter(
    (item) => !IRRELEVANT_WIKI_PATTERN.test(item.title) && !IRRELEVANT_WIKI_PATTERN.test(item.snippet)
  );
  return filtered.slice(0, limit);
}

export async function searchWikiArticles(term: string, limit = 4) {
  const cleaned = simplifyHistoricalQuery(term);
  const words = cleaned.split(" ").filter(Boolean);

  const primary = words.slice(0, 3).join(" ") || term.slice(0, 30);
  let hits = await queryWikiRaw(primary, limit);
  if (hits.length > 0) return hits;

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
import type { SurahDetail, SurahSummary, SurahTafsirResponse } from '../types/quran';

const API_BASE = 'https://equran.id/api/v2';
const WAJIZ_API_PRIMARY = 'https://api.quran.gading.dev/surah';
const WAJIZ_API_FALLBACK = 'https://quran-api-id.vercel.app/surah';
const SURAH_LIST_STORAGE_KEY = 'tbk_surah_list_cache_v1';

export interface VerseMeta {
  juz: number;
  page: number;
}

export interface SurahBundle {
  surah: SurahDetail;
  tafsirTahliliMap: Record<number, string>;
  tafsirWajizMap: Record<number, string>;
  metaMap: Record<number, VerseMeta>;
}

let surahListCache: SurahSummary[] | null = null;
const surahDetailCache = new Map<number, SurahDetail>();
const surahTahliliCache = new Map<number, Record<number, string>>();
const surahWajizCache = new Map<number, Record<number, string>>();
const surahMetaCache = new Map<number, Record<number, VerseMeta>>();
const inFlightBundles = new Map<number, Promise<SurahBundle>>();

interface ApiEnvelope<T> {
  code: number;
  message: string;
  data: T;
}

interface GadingSurahResponse {
  code: number;
  data?: {
    verses?: Array<{
      number?: { inSurah?: number };
      meta?: {
        juz?: number;
        page?: number;
      };
      tafsir?: {
        id?: {
          short?: string;
        };
      };
    }>;
  };
}

function readSurahListFromStorage(): SurahSummary[] | null {
  try {
    const raw = localStorage.getItem(SURAH_LIST_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length === 114 ? (parsed as SurahSummary[]) : null;
  } catch {
    return null;
  }
}

function writeSurahListToStorage(list: SurahSummary[]): void {
  try {
    localStorage.setItem(SURAH_LIST_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage quota errors
  }
}

async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Gagal memuat data dari server (${response.status})`);
  }
  const json = (await response.json()) as ApiEnvelope<T>;
  if (json.code !== 200 || !json.data) {
    throw new Error(json.message || "Data Al-Qur'an tidak tersedia.");
  }
  return json.data;
}

async function fetchWajizMap(nomor: number): Promise<Record<number, string>> {
  const cached = surahWajizCache.get(nomor);
  if (cached) return cached;

  const endpoints = [`${WAJIZ_API_PRIMARY}/${nomor}`, `${WAJIZ_API_FALLBACK}/${nomor}`];
  for (const url of endpoints) {
    try {
      const response = await fetch(url);
      if (!response.ok) continue;
      const json = (await response.json()) as GadingSurahResponse;
      const verses = json.data?.verses;
      if (!Array.isArray(verses)) continue;

      const map: Record<number, string> = {};
      const metaMap: Record<number, VerseMeta> = {};
      for (const v of verses) {
        const num = v.number?.inSurah;
        if (typeof num !== 'number') continue;
        const wajizText = v.tafsir?.id?.short?.trim();
        if (wajizText) {
          map[num] = wajizText;
        }
        const juz = v.meta?.juz;
        const page = v.meta?.page;
        if (typeof juz === 'number' && typeof page === 'number') {
          metaMap[num] = { juz, page };
        }
      }
      if (Object.keys(metaMap).length > 0) {
        surahMetaCache.set(nomor, metaMap);
      }
      if (Object.keys(map).length > 0) {
        surahWajizCache.set(nomor, map);
        return map;
      }
    } catch {
      // Try fallback mirror
    }
  }

  return {};
}

export function getCachedSurahList(): SurahSummary[] | null {
  if (surahListCache) return surahListCache;
  const fromStorage = readSurahListFromStorage();
  if (fromStorage) {
    surahListCache = fromStorage;
    return fromStorage;
  }
  return null;
}

export async function fetchSurahList(): Promise<SurahSummary[]> {
  const cached = getCachedSurahList();
  if (cached) {
    return cached;
  }
  const data = await fetchJson<SurahSummary[]>(`${API_BASE}/surat`);
  surahListCache = data;
  writeSurahListToStorage(data);
  return data;
}

export function getCachedSurahWithTafsir(nomor: number): SurahBundle | null {
  const surah = surahDetailCache.get(nomor);
  const tafsirTahliliMap = surahTahliliCache.get(nomor);
  const tafsirWajizMap = surahWajizCache.get(nomor);
  if (surah && tafsirTahliliMap && tafsirWajizMap) {
    return {
      surah,
      tafsirTahliliMap,
      tafsirWajizMap,
      metaMap: surahMetaCache.get(nomor) ?? {},
    };
  }
  return null;
}

export async function fetchSurahWithTafsir(nomor: number): Promise<SurahBundle> {
  const cached = getCachedSurahWithTafsir(nomor);
  if (cached) {
    return cached;
  }

  const pending = inFlightBundles.get(nomor);
  if (pending) {
    return pending;
  }

  const request = (async (): Promise<SurahBundle> => {
    const cachedSurah = surahDetailCache.get(nomor);
    const cachedTahlili = surahTahliliCache.get(nomor);

    const [surah, tahliliData, tafsirWajizMap] = await Promise.all([
      cachedSurah
        ? Promise.resolve(cachedSurah)
        : fetchJson<SurahDetail>(`${API_BASE}/surat/${nomor}`),
      cachedTahlili
        ? Promise.resolve(null)
        : fetchJson<SurahTafsirResponse>(`${API_BASE}/tafsir/${nomor}`),
      fetchWajizMap(nomor),
    ]);

    let tafsirTahliliMap: Record<number, string>;
    if (cachedTahlili) {
      tafsirTahliliMap = cachedTahlili;
    } else {
      tafsirTahliliMap = {};
      for (const item of tahliliData?.tafsir ?? []) {
        tafsirTahliliMap[item.ayat] = item.teks;
      }
      surahTahliliCache.set(nomor, tafsirTahliliMap);
    }

    surahDetailCache.set(nomor, surah);
    return {
      surah,
      tafsirTahliliMap,
      tafsirWajizMap,
      metaMap: surahMetaCache.get(nomor) ?? {},
    };
  })();

  inFlightBundles.set(nomor, request);
  try {
    return await request;
  } finally {
    inFlightBundles.delete(nomor);
  }
}

export function prefetchSurahWithTafsir(nomor: number): void {
  if (nomor < 1 || nomor > 114) return;
  if (getCachedSurahWithTafsir(nomor) || inFlightBundles.has(nomor)) return;
  void fetchSurahWithTafsir(nomor).catch(() => {
    // Ignore background prefetch errors
  });
}

const ARABIC_INDIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

export function toArabicIndic(num: number): string {
  return String(num)
    .split('')
    .map((digit) => ARABIC_INDIC_DIGITS[Number(digit)] ?? digit)
    .join('');
}

const NON_BREAKING_ABBREV =
  /(?:^|[\s(])(H\.R|HR|Q\.S|QS|No|Hal|Hlm|Bab|Ayat|Pasal|Ps|K\.H|KH|Dr|Prof|Ir|Hj|Mr|Mrs|St|Jl|Ny|Tn|Sdr|M|H|a|i|ii|iii|iv|v)$/i;

function splitIndonesianSentences(text: string): string[] {
  const sentences: string[] = [];
  let start = 0;
  let parenDepth = 0;
  let inQuote = false;
  let quoteStart = -1;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];

    if (ch === '(') {
      parenDepth++;
      continue;
    }
    if (ch === ')') {
      if (parenDepth > 0) parenDepth--;
      continue;
    }

    if (ch === '"' || ch === '“' || ch === '”') {
      if (ch === '“') {
        inQuote = true;
        quoteStart = i;
      } else if (ch === '”') {
        inQuote = false;
      } else {
        inQuote = !inQuote;
        if (inQuote) quoteStart = i;
      }

      if (!inQuote && i > 0 && /[.!?]/.test(text[i - 1]) && parenDepth === 0) {
        const nextChar = text[i + 1];
        if (nextChar && /[A-Z]/.test(nextChar)) {
          const piece = text.slice(start, i + 1).trim();
          if (piece) sentences.push(piece);
          start = i + 1;
          continue;
        }
      }
      continue;
    }

    // Safety reset if a double quote was left unclosed in source data
    if (inQuote && i - quoteStart > 450) {
      inQuote = false;
    }

    if ((ch === '.' || ch === '!' || ch === '?') && parenDepth === 0) {
      // Skip ellipsis
      if (ch === '.' && (text[i + 1] === '.' || text[i - 1] === '.')) continue;

      let endIdx = i;
      if (text[i + 1] === '"' || text[i + 1] === '”') {
        if (inQuote) inQuote = false;
        endIdx = i + 1;
      }
      if (inQuote) continue;

      const rest = text.slice(endIdx + 1);
      if (!/^\s+(?:["“‘']?[A-Z])/.test(rest)) continue;

      if (ch === '.' && NON_BREAKING_ABBREV.test(text.slice(start, i))) continue;

      const piece = text.slice(start, endIdx + 1).trim();
      if (piece) sentences.push(piece);

      const wsLength = rest.match(/^\s+/)?.[0].length ?? 0;
      start = endIdx + 1 + wsLength;
      i = start - 1;
    }
  }

  const tail = text.slice(start).trim();
  if (tail) sentences.push(tail);
  return sentences;
}

function groupSentencesIntoParagraphs(
  sentences: string[],
  maxChars: number,
  maxSentences: number
): string[] {
  const paragraphs: string[] = [];
  let current = '';
  let count = 0;

  for (const sentence of sentences) {
    if (!current) {
      current = sentence;
      count = 1;
    } else if (count < maxSentences && current.length + 1 + sentence.length <= maxChars) {
      current += ` ${sentence}`;
      count++;
    } else {
      paragraphs.push(current);
      current = sentence;
      count = 1;
    }
  }

  if (current) paragraphs.push(current);
  return paragraphs;
}

export function cleanDescriptionParagraphs(rawHtml: string): string[] {
  const normalized = rawHtml
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;|&rsquo;|&lsquo;/gi, "'")
    .replace(/&ldquo;|&rdquo;/gi, '"')
    .replace(/&ndash;/gi, '–')
    .replace(/&mdash;/gi, '—');

  return normalized
    .split(/\n+/)
    .map((line) => line.replace(/[ \t]{2,}/g, ' ').trim())
    .filter(Boolean)
    .flatMap((block) => groupSentencesIntoParagraphs(splitIndonesianSentences(block), 140, 2));
}

export function splitTafsirParagraphs(teks: string): string[] {
  return teks
    .split(/\n+/)
    .map((part) => part.replace(/[ \t]{2,}/g, ' ').trim())
    .filter(Boolean)
    .flatMap((block) => groupSentencesIntoParagraphs(splitIndonesianSentences(block), 230, 2));
}

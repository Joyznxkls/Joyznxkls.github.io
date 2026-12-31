import type {
  AudioPlaybackRate,
  BookmarkItem,
  LastReadState,
  ReadingPreferences,
} from '../types/quran';

const BOOKMARKS_KEY = 'mushaf_albayan_bookmarks_v1';
const LAST_READ_KEY = 'mushaf_albayan_last_read_v1';
const LEGACY_PREFS_KEY = 'mushaf_albayan_prefs_v1';
const PREFS_KEY = 'mushaf_albayan_prefs_v2';

export const DEFAULT_PREFS: ReadingPreferences = {
  showLatin: false,
  showTranslation: true,
  enableTafsir: true,
  enableTajwid: false,
  tafsirType: 'wajiz',
  arabicFontSize: 26,
  qari: '05',
  audioPlaybackRate: 1,
  audioAutoAdvance: true,
  theme: 'light',
};

function normalizePlaybackRate(value: unknown): AudioPlaybackRate {
  if (value === 0.8 || value === 0.5) return 0.8;
  if (value === 1.5) return 1.5;
  return 1;
}

export function loadPreferences(): ReadingPreferences {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) {
      const legacyRaw = localStorage.getItem(LEGACY_PREFS_KEY);
      if (!legacyRaw) return DEFAULT_PREFS;
      const legacy = JSON.parse(legacyRaw) as Partial<ReadingPreferences>;
      return {
        ...DEFAULT_PREFS,
        tafsirType: legacy.tafsirType === 'tahlili' ? 'tahlili' : 'wajiz',
        arabicFontSize:
          typeof legacy.arabicFontSize === 'number' &&
          legacy.arabicFontSize >= 24 &&
          legacy.arabicFontSize <= 52
            ? legacy.arabicFontSize
            : DEFAULT_PREFS.arabicFontSize,
        qari: legacy.qari ?? DEFAULT_PREFS.qari,
        theme: legacy.theme === 'dark' ? 'dark' : 'light',
      };
    }
    const parsed = JSON.parse(raw) as Partial<ReadingPreferences>;
    return {
      showLatin: typeof parsed.showLatin === 'boolean' ? parsed.showLatin : DEFAULT_PREFS.showLatin,
      showTranslation:
        typeof parsed.showTranslation === 'boolean' ? parsed.showTranslation : DEFAULT_PREFS.showTranslation,
      enableTafsir:
        typeof parsed.enableTafsir === 'boolean' ? parsed.enableTafsir : DEFAULT_PREFS.enableTafsir,
      enableTajwid:
        typeof parsed.enableTajwid === 'boolean' ? parsed.enableTajwid : DEFAULT_PREFS.enableTajwid,
      tafsirType: parsed.tafsirType === 'tahlili' ? 'tahlili' : 'wajiz',
      arabicFontSize:
        typeof parsed.arabicFontSize === 'number' &&
        parsed.arabicFontSize >= 24 &&
        parsed.arabicFontSize <= 52
          ? parsed.arabicFontSize
          : DEFAULT_PREFS.arabicFontSize,
      qari: parsed.qari ?? DEFAULT_PREFS.qari,
      audioPlaybackRate: normalizePlaybackRate(parsed.audioPlaybackRate),
      audioAutoAdvance:
        typeof parsed.audioAutoAdvance === 'boolean'
          ? parsed.audioAutoAdvance
          : DEFAULT_PREFS.audioAutoAdvance,
      theme: parsed.theme === 'dark' ? 'dark' : 'light',
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function savePreferences(prefs: ReadingPreferences): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadBookmarks(): BookmarkItem[] {
  try {
    const raw = localStorage.getItem(BOOKMARKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveBookmarks(items: BookmarkItem[]): void {
  try {
    localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadLastRead(): LastReadState | null {
  try {
    const raw = localStorage.getItem(LAST_READ_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LastReadState;
    if (typeof parsed?.surahNomor === 'number' && typeof parsed?.ayatNomor === 'number') {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveLastRead(state: LastReadState): void {
  try {
    localStorage.setItem(LAST_READ_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearLastRead(): void {
  try {
    localStorage.removeItem(LAST_READ_KEY);
  } catch {
    // Ignore storage errors
  }
}

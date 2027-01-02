import type {
  AudioPlaybackRate,
  BookmarkItem,
  LastReadState,
  ReadingPreferences,
} from '../types/quran';

const BOOKMARKS_KEY = 'al_quran_tenda_berbagi_kasih_bookmarks_v1';
const LAST_READ_KEY = 'al_quran_tenda_berbagi_kasih_last_read_v1';
const PREFS_KEY = 'al_quran_tenda_berbagi_kasih_prefs_v2';

const LEGACY_BOOKMARKS_KEY = 'mushaf_albayan_bookmarks_v1';
const LEGACY_LAST_READ_KEY = 'mushaf_albayan_last_read_v1';
const LEGACY_PREFS_V1_KEY = 'mushaf_albayan_prefs_v1';
const LEGACY_PREFS_V2_KEY = 'mushaf_albayan_prefs_v2';

function readWithMigration(newKey: string, legacyKeys: string[]): string | null {
  try {
    const current = localStorage.getItem(newKey);
    if (current !== null) return current;
    for (const legacyKey of legacyKeys) {
      const legacy = localStorage.getItem(legacyKey);
      if (legacy !== null) {
        localStorage.setItem(newKey, legacy);
        localStorage.removeItem(legacyKey);
        return legacy;
      }
    }
    return null;
  } catch {
    return null;
  }
}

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
    const raw = readWithMigration(PREFS_KEY, [LEGACY_PREFS_V2_KEY, LEGACY_PREFS_V1_KEY]);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<ReadingPreferences>;
    return {
      showLatin: typeof parsed.showLatin === 'boolean' ? parsed.showLatin : DEFAULT_PREFS.showLatin,
      showTranslation:
        typeof parsed.showTranslation === 'boolean'
          ? parsed.showTranslation
          : DEFAULT_PREFS.showTranslation,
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
    const raw = readWithMigration(BOOKMARKS_KEY, [LEGACY_BOOKMARKS_KEY]);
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
    const raw = readWithMigration(LAST_READ_KEY, [LEGACY_LAST_READ_KEY]);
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
    localStorage.removeItem(LEGACY_LAST_READ_KEY);
  } catch {
    // Ignore storage errors
  }
}

const SYNC_USERNAME_KEY = 'al_quran_tenda_berbagi_kasih_sync_username_v1';
const SYNC_PIN_HASH_KEY = 'al_quran_tenda_berbagi_kasih_sync_pinhash_v1';

export function loadSyncUsername(): string | null {
  try {
    const raw = localStorage.getItem(SYNC_USERNAME_KEY);
    if (!raw) return null;
    const cleaned = raw.trim().toLowerCase();
    return /^[a-z0-9][a-z0-9_-]{2,23}$/.test(cleaned) ? cleaned : null;
  } catch {
    return null;
  }
}

export function saveSyncUsername(username: string): void {
  try {
    localStorage.setItem(SYNC_USERNAME_KEY, username.trim().toLowerCase());
  } catch {
    // Ignore storage quota errors
  }
}

export function clearSyncUsername(): void {
  try {
    localStorage.removeItem(SYNC_USERNAME_KEY);
    localStorage.removeItem(SYNC_PIN_HASH_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function loadSyncPinHash(): string | null {
  try {
    const raw = localStorage.getItem(SYNC_PIN_HASH_KEY);
    if (!raw) return null;
    const cleaned = raw.trim().toLowerCase();
    return /^[0-9a-f]{64}$/.test(cleaned) ? cleaned : null;
  } catch {
    return null;
  }
}

export function saveSyncPinHash(pinHash: string | null): void {
  try {
    if (pinHash && /^[0-9a-f]{64}$/.test(pinHash)) {
      localStorage.setItem(SYNC_PIN_HASH_KEY, pinHash);
    } else {
      localStorage.removeItem(SYNC_PIN_HASH_KEY);
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function clearSyncPinHash(): void {
  try {
    localStorage.removeItem(SYNC_PIN_HASH_KEY);
  } catch {
    // Ignore storage errors
  }
}

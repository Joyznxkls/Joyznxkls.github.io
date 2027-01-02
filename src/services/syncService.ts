import {
  deleteDoc,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type {
  AudioPlaybackRate,
  BookmarkItem,
  LastReadState,
  QariCode,
  ReadingPreferences,
} from '../types/quran';
import { DEFAULT_PREFS } from '../utils/storage';

export const SYNC_COLLECTION = 'syncProfiles';
export const MAX_SYNC_BOOKMARKS = 40;
export const USERNAME_REGEX = /^[a-z0-9][a-z0-9_-]{2,23}$/;
export const PIN_REGEX = /^[0-9]{4,6}$/;
export const PIN_HASH_REGEX = /^[0-9a-f]{64}$/;
const BOOKMARK_REF_REGEX = /^[0-9]{1,3}:[0-9]{1,3}$/;
const VALID_QARIS: readonly QariCode[] = ['01', '02', '03', '04', '05', '06'];
const VALID_RATES: readonly AudioPlaybackRate[] = [0.8, 1, 1.5];

export interface SyncPayload {
  prefs: ReadingPreferences;
  lastRead: LastReadState | null;
  bookmarkRefs: string[];
}

export interface RemoteSyncResult extends SyncPayload {
  pinHash: string | null;
}

export interface ConnectResult {
  mode: 'created' | 'loaded';
  data: SyncPayload;
  pinHash: string | null;
}

export function normalizeUsernameInput(raw: string): string {
  return raw.trim().toLowerCase().replace(/\s+/g, '_');
}

export function isValidSyncUsername(username: string): boolean {
  return USERNAME_REGEX.test(username);
}

export function validateUsernameError(raw: string): string | null {
  const normalized = normalizeUsernameInput(raw);
  if (!normalized) {
    return 'Masukkan username terlebih dahulu.';
  }
  if (normalized.length < 3) {
    return 'Username minimal 3 karakter.';
  }
  if (normalized.length > 24) {
    return 'Username maksimal 24 karakter.';
  }
  if (!USERNAME_REGEX.test(normalized)) {
    return 'Gunakan huruf kecil, angka, garis bawah (_), atau tanda hubung (-), dan awali dengan huruf atau angka.';
  }
  return null;
}

export function validatePinError(rawPin: string): string | null {
  const cleaned = rawPin.trim();
  if (!cleaned) return null;
  if (!PIN_REGEX.test(cleaned)) {
    return 'PIN harus berupa 4–6 angka.';
  }
  return null;
}

export async function hashSyncPin(username: string, rawPin: string): Promise<string> {
  const normalizedUser = normalizeUsernameInput(username);
  const cleanedPin = rawPin.trim();
  const encoded = new TextEncoder().encode(`alquran-tbk-pin-v1:${normalizedUser}:${cleanedPin}`);
  const digest = await crypto.subtle.digest('SHA-256', encoded);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function parsePinHash(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.trim().toLowerCase();
  return PIN_HASH_REGEX.test(cleaned) ? cleaned : null;
}

function sanitizePrefs(input: Partial<ReadingPreferences> | undefined): ReadingPreferences {
  const fontSizeRaw =
    typeof input?.arabicFontSize === 'number' && Number.isFinite(input.arabicFontSize)
      ? Math.round(input.arabicFontSize)
      : DEFAULT_PREFS.arabicFontSize;
  const arabicFontSize = Math.min(52, Math.max(24, fontSizeRaw));
  const qari = VALID_QARIS.includes(input?.qari as QariCode)
    ? (input?.qari as QariCode)
    : DEFAULT_PREFS.qari;
  const audioPlaybackRate = VALID_RATES.includes(input?.audioPlaybackRate as AudioPlaybackRate)
    ? (input?.audioPlaybackRate as AudioPlaybackRate)
    : DEFAULT_PREFS.audioPlaybackRate;

  return {
    showLatin: typeof input?.showLatin === 'boolean' ? input.showLatin : DEFAULT_PREFS.showLatin,
    showTranslation:
      typeof input?.showTranslation === 'boolean'
        ? input.showTranslation
        : DEFAULT_PREFS.showTranslation,
    enableTafsir:
      typeof input?.enableTafsir === 'boolean' ? input.enableTafsir : DEFAULT_PREFS.enableTafsir,
    enableTajwid:
      typeof input?.enableTajwid === 'boolean' ? input.enableTajwid : DEFAULT_PREFS.enableTajwid,
    tafsirType: input?.tafsirType === 'tahlili' ? 'tahlili' : 'wajiz',
    arabicFontSize,
    qari,
    audioPlaybackRate,
    audioAutoAdvance:
      typeof input?.audioAutoAdvance === 'boolean'
        ? input.audioAutoAdvance
        : DEFAULT_PREFS.audioAutoAdvance,
    theme: input?.theme === 'dark' ? 'dark' : 'light',
  };
}

function serializeLastRead(lastRead: LastReadState | null) {
  if (!lastRead) return null;
  const surahNomor = Math.round(lastRead.surahNomor);
  const ayatNomor = Math.round(lastRead.ayatNomor);
  if (surahNomor < 1 || surahNomor > 114 || ayatNomor < 1 || ayatNomor > 286) {
    return null;
  }
  const surahName = (lastRead.surahName || `Surah ${surahNomor}`).trim().slice(0, 40);
  const surahArabic = (lastRead.surahArabic || `${surahNomor}`).trim().slice(0, 60);
  const updatedAtMs =
    typeof lastRead.updatedAt === 'number' &&
    Number.isFinite(lastRead.updatedAt) &&
    lastRead.updatedAt > 0
      ? Math.min(9999999999999, Math.round(lastRead.updatedAt))
      : Date.now();

  if (!surahName || !surahArabic) return null;

  return {
    surahNomor,
    surahName,
    surahArabic,
    ayatNomor,
    updatedAtMs,
  };
}

function deserializeLastRead(raw: unknown): LastReadState | null {
  if (!raw || typeof raw !== 'object') return null;
  const data = raw as Record<string, unknown>;
  const surahNomor = typeof data.surahNomor === 'number' ? Math.round(data.surahNomor) : 0;
  const ayatNomor = typeof data.ayatNomor === 'number' ? Math.round(data.ayatNomor) : 0;
  const surahName = typeof data.surahName === 'string' ? data.surahName.trim().slice(0, 40) : '';
  const surahArabic =
    typeof data.surahArabic === 'string' ? data.surahArabic.trim().slice(0, 60) : '';
  const updatedAtMs =
    typeof data.updatedAtMs === 'number' && data.updatedAtMs > 0 ? data.updatedAtMs : Date.now();

  if (surahNomor < 1 || surahNomor > 114 || ayatNomor < 1 || ayatNomor > 286 || !surahName) {
    return null;
  }
  return {
    surahNomor,
    surahName,
    surahArabic: surahArabic || surahName,
    ayatNomor,
    updatedAt: updatedAtMs,
  };
}

export function extractBookmarkRefs(bookmarks: BookmarkItem[]): string[] {
  const unique: string[] = [];
  const seen = new Set<string>();
  for (const item of bookmarks) {
    const ref = `${Math.round(item.surahNomor)}:${Math.round(item.ayatNomor)}`;
    if (!BOOKMARK_REF_REGEX.test(ref) || seen.has(ref)) continue;
    seen.add(ref);
    unique.push(ref);
    if (unique.length >= MAX_SYNC_BOOKMARKS) break;
  }
  return unique;
}

function sanitizeBookmarkRefs(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const unique: string[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    const trimmed = item.trim();
    if (!BOOKMARK_REF_REGEX.test(trimmed) || seen.has(trimmed)) continue;
    seen.add(trimmed);
    unique.push(trimmed);
    if (unique.length >= MAX_SYNC_BOOKMARKS) break;
  }
  return unique;
}

export function computeSyncFingerprint(
  prefs: ReadingPreferences,
  lastRead: LastReadState | null,
  bookmarkRefs: string[]
): string {
  return JSON.stringify({
    prefs: sanitizePrefs(prefs),
    lastRead: serializeLastRead(lastRead),
    bookmarkRefs: sanitizeBookmarkRefs(bookmarkRefs),
  });
}

function parseRemoteDoc(raw: Record<string, unknown>): SyncPayload {
  return {
    prefs: sanitizePrefs(raw.prefs as Partial<ReadingPreferences> | undefined),
    lastRead: deserializeLastRead(raw.lastRead),
    bookmarkRefs: sanitizeBookmarkRefs(raw.bookmarkRefs),
  };
}

export function formatFriendlySyncError(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error);
  if (raw.includes('Quota exceeded')) {
    return 'Kuota gratis harian cloud sedang penuh. Data tetap aman di perangkat ini dan akan kembali tersedia besok.';
  }
  if (
    raw.includes('the client is offline') ||
    raw.includes('unavailable') ||
    raw.includes('Failed to fetch') ||
    raw.includes('network')
  ) {
    return 'Tidak ada koneksi internet. Pengaturan tetap tersimpan lokal di perangkat ini.';
  }
  if (raw.includes('permission-denied') || raw.includes('Missing or insufficient permissions')) {
    return 'Akses sinkronisasi ditolak. Pastikan username valid (3–24 karakter huruf kecil, angka, _ atau -).';
  }
  return 'Gagal menyambung ke penyimpanan cloud. Silakan coba lagi sebentar.';
}

export async function connectOrCreateSyncProfile(
  rawUsername: string,
  localPayload: SyncPayload,
  rawPin = ''
): Promise<ConnectResult> {
  const username = normalizeUsernameInput(rawUsername);
  const validationError = validateUsernameError(username);
  if (validationError) {
    throw new Error(validationError);
  }
  const pinError = validatePinError(rawPin);
  if (pinError) {
    throw new Error(pinError);
  }

  const path = `${SYNC_COLLECTION}/${username}`;
  const ref = doc(db, SYNC_COLLECTION, username);

  let snap;
  try {
    snap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  const cleanedPin = rawPin.trim();

  if (snap.exists()) {
    const rawData = snap.data() as Record<string, unknown>;
    const remotePinHash = parsePinHash(rawData.pinHash);
    if (remotePinHash) {
      if (!cleanedPin) {
        throw new Error('Username ini dilindungi PIN. Masukkan PIN 4–6 angka Anda.');
      }
      const enteredHash = await hashSyncPin(username, cleanedPin);
      if (enteredHash !== remotePinHash) {
        throw new Error('PIN tidak cocok untuk username ini.');
      }
    }
    return {
      mode: 'loaded',
      data: parseRemoteDoc(rawData),
      pinHash: remotePinHash,
    };
  }

  const safePrefs = sanitizePrefs(localPayload.prefs);
  const safeLastRead = serializeLastRead(localPayload.lastRead);
  const safeRefs = sanitizeBookmarkRefs(localPayload.bookmarkRefs);
  const pinHash = cleanedPin ? await hashSyncPin(username, cleanedPin) : null;

  try {
    await setDoc(ref, {
      username,
      prefs: safePrefs,
      lastRead: safeLastRead,
      bookmarkRefs: safeRefs,
      pinHash,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  return {
    mode: 'created',
    data: {
      prefs: safePrefs,
      lastRead: deserializeLastRead(safeLastRead),
      bookmarkRefs: safeRefs,
    },
    pinHash,
  };
}

export async function pullSyncProfile(rawUsername: string): Promise<RemoteSyncResult | null> {
  const username = normalizeUsernameInput(rawUsername);
  if (!isValidSyncUsername(username)) return null;

  const path = `${SYNC_COLLECTION}/${username}`;
  const ref = doc(db, SYNC_COLLECTION, username);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) return null;
    const rawData = snap.data() as Record<string, unknown>;
    return {
      ...parseRemoteDoc(rawData),
      pinHash: parsePinHash(rawData.pinHash),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function updateSyncProfilePin(
  rawUsername: string,
  expectedCurrentPinHash: string | null,
  newRawPin: string
): Promise<string | null> {
  const username = normalizeUsernameInput(rawUsername);
  if (!isValidSyncUsername(username)) {
    throw new Error('Username tidak valid.');
  }
  const pinError = validatePinError(newRawPin);
  if (pinError) {
    throw new Error(pinError);
  }

  const path = `${SYNC_COLLECTION}/${username}`;
  const ref = doc(db, SYNC_COLLECTION, username);
  let snap;
  try {
    snap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (!snap.exists()) {
    throw new Error('Profil cloud tidak ditemukan.');
  }

  const remotePinHash = parsePinHash((snap.data() as Record<string, unknown>).pinHash);
  if (remotePinHash && remotePinHash !== expectedCurrentPinHash) {
    throw new Error('PIN berubah di perangkat lain. Putuskan lalu hubungkan ulang dengan PIN terbaru.');
  }

  const cleanedNew = newRawPin.trim();
  const nextPinHash = cleanedNew ? await hashSyncPin(username, cleanedNew) : null;

  try {
    await updateDoc(ref, {
      pinHash: nextPinHash,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }

  return nextPinHash;
}

export async function pushSyncProfile(
  rawUsername: string,
  payload: SyncPayload
): Promise<void> {
  const username = normalizeUsernameInput(rawUsername);
  if (!isValidSyncUsername(username)) return;

  const path = `${SYNC_COLLECTION}/${username}`;
  const ref = doc(db, SYNC_COLLECTION, username);
  const safePrefs = sanitizePrefs(payload.prefs);
  const safeLastRead = serializeLastRead(payload.lastRead);
  const safeRefs = sanitizeBookmarkRefs(payload.bookmarkRefs);

  try {
    await updateDoc(ref, {
      prefs: safePrefs,
      lastRead: safeLastRead,
      bookmarkRefs: safeRefs,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.includes('not-found') || msg.includes('No document to update')) {
      try {
        await setDoc(ref, {
          username,
          prefs: safePrefs,
          lastRead: safeLastRead,
          bookmarkRefs: safeRefs,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        return;
      } catch (createErr) {
        handleFirestoreError(createErr, OperationType.CREATE, path);
      }
    }
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteSyncProfile(rawUsername: string): Promise<void> {
  const username = normalizeUsernameInput(rawUsername);
  if (!isValidSyncUsername(username)) return;

  const path = `${SYNC_COLLECTION}/${username}`;
  const ref = doc(db, SYNC_COLLECTION, username);
  try {
    await deleteDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

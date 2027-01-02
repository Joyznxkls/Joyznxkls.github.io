/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AudioPlayerBar, type ActiveAudioTrack } from './components/AudioPlayerBar';
import { BookmarksView } from './components/BookmarksView';
import { HomeScreen } from './components/HomeScreen';
import { JumpSurahAyatModal } from './components/JumpSurahAyatModal';
import { LastReadPopup } from './components/LastReadPopup';
import { OfflineIndicator } from './components/OfflineIndicator';
import { SettingsView } from './components/SettingsView';
import { SurahCatalogView } from './components/SurahCatalogView';
import { SurahReaderView } from './components/SurahReaderView';
import { TopBar, type ActivePage } from './components/TopBar';
import { getJuzForVerse, getSurahStartPage } from './utils/mushafMeta';
import {
  fetchSurahList,
  fetchSurahWithTafsir,
  getCachedSurahList,
  prefetchSurahWithTafsir,
} from './services/quranApi';
import type {
  AudioPlaybackRate,
  AyatItem,
  BookmarkItem,
  LastReadState,
  ReadingPreferences,
  SurahDetail,
  SurahSummary,
} from './types/quran';
import {
  clearLastRead,
  clearSyncPinHash,
  clearSyncUsername,
  DEFAULT_PREFS,
  loadBookmarks,
  loadLastRead,
  loadPreferences,
  loadSyncPinHash,
  loadSyncUsername,
  saveBookmarks,
  saveLastRead,
  savePreferences,
  saveSyncPinHash,
  saveSyncUsername,
} from './utils/storage';
import {
  computeSyncFingerprint,
  connectOrCreateSyncProfile,
  deleteSyncProfile,
  extractBookmarkRefs,
  formatFriendlySyncError,
  pullSyncProfile,
  pushSyncProfile,
  updateSyncProfilePin,
  type SyncPayload,
} from './services/syncService';
import { runSmartSurahSearch } from './utils/smartSearch';

export default function App() {
  const initialSurahList = getCachedSurahList();
  const [activePage, setActivePage] = useState<ActivePage>('home');
  const [selectedSurah, setSelectedSurah] = useState<number>(() => {
    const saved = loadLastRead();
    return saved?.surahNomor ?? 1;
  });
  const [targetAyat, setTargetAyat] = useState<number | null>(null);
  const [navigationTick, setNavigationTick] = useState(0);
  const [readerInitialized, setReaderInitialized] = useState(false);
  const readerScrollRef = useRef(0);

  const [surahs, setSurahs] = useState<SurahSummary[]>(() => initialSurahList ?? []);
  const [catalogLoading, setCatalogLoading] = useState<boolean>(() => !initialSurahList);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [catalogReloadTick, setCatalogReloadTick] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [lastReadOpen, setLastReadOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [jumpModalOpen, setJumpModalOpen] = useState(false);
  const [activePageJuz, setActivePageJuz] = useState<{ page: number; juz: number }>(() => {
    const saved = loadLastRead();
    const initialSurah = saved?.surahNomor ?? 1;
    return {
      page: getSurahStartPage(initialSurah),
      juz: getJuzForVerse(initialSurah, 1),
    };
  });

  const [prefs, setPrefs] = useState<ReadingPreferences>(() => loadPreferences());
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>(() => loadBookmarks());
  const [lastRead, setLastRead] = useState<LastReadState | null>(() => loadLastRead());

  // Featured username-only cloud sync state with optional PIN
  const [syncUsername, setSyncUsername] = useState<string | null>(() => loadSyncUsername());
  const [syncPinHash, setSyncPinHash] = useState<string | null>(() => loadSyncPinHash());
  const [syncBusy, setSyncBusy] = useState(false);
  const [syncMessage, setSyncMessage] = useState<{
    type: 'success' | 'error' | 'info';
    text: string;
  } | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null);
  const syncReadyRef = useRef(false);
  const lastSyncedFingerprintRef = useRef<string | null>(null);
  const syncTimerRef = useRef<number | null>(null);
  const activePageRef = useRef<ActivePage>(activePage);
  const prefsRef = useRef(prefs);
  const lastReadRef = useRef(lastRead);
  const bookmarksRef = useRef(bookmarks);
  activePageRef.current = activePage;
  prefsRef.current = prefs;
  lastReadRef.current = lastRead;
  bookmarksRef.current = bookmarks;

  // Audio playback state
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [activeTrack, setActiveTrack] = useState<ActiveAudioTrack | null>(null);
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const [audioProgress, setAudioProgress] = useState(0);
  const [audioDuration, setAudioDuration] = useState(0);

  // Sync Tailwind dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (prefs.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    savePreferences(prefs);
  }, [prefs]);

  const hydrateMissingBookmarkRefs = useCallback(async (refs: string[]) => {
    const existingIds = new Set(bookmarksRef.current.map((b) => b.id));
    const missingBySurah = new Map<number, number[]>();

    for (const ref of refs) {
      if (existingIds.has(ref)) continue;
      const [sStr, aStr] = ref.split(':');
      const surahNum = Number(sStr);
      const ayatNum = Number(aStr);
      if (
        !Number.isInteger(surahNum) ||
        surahNum < 1 ||
        surahNum > 114 ||
        !Number.isInteger(ayatNum) ||
        ayatNum < 1 ||
        ayatNum > 286
      ) {
        continue;
      }
      const list = missingBySurah.get(surahNum) ?? [];
      list.push(ayatNum);
      missingBySurah.set(surahNum, list);
    }

    if (missingBySurah.size === 0) return;

    const restored: BookmarkItem[] = [];
    for (const [surahNum, ayatNums] of missingBySurah.entries()) {
      try {
        const { surah } = await fetchSurahWithTafsir(surahNum);
        for (const ayatNum of ayatNums) {
          const ayat = surah.ayat.find((a) => a.nomorAyat === ayatNum);
          if (!ayat) continue;
          restored.push({
            id: `${surah.nomor}:${ayat.nomorAyat}`,
            surahNomor: surah.nomor,
            surahName: surah.namaLatin,
            surahArabic: surah.nama,
            ayatNomor: ayat.nomorAyat,
            teksArab: ayat.teksArab,
            teksLatin: ayat.teksLatin.trim(),
            teksIndonesia: ayat.teksIndonesia.trim(),
            savedAt: Date.now(),
          });
        }
      } catch {
        // Ignore individual surah fetch errors when offline
      }
    }

    if (restored.length === 0) return;
    setBookmarks((prev) => {
      const seen = new Set(prev.map((b) => b.id));
      const merged = [...prev];
      for (const item of restored) {
        if (!seen.has(item.id)) {
          seen.add(item.id);
          merged.push(item);
        }
      }
      saveBookmarks(merged);
      return merged;
    });
  }, []);

  const applyRemoteSyncData = useCallback(
    (remote: SyncPayload, mode: 'boot' | 'manual' | 'connect') => {
      setPrefs(remote.prefs);
      savePreferences(remote.prefs);

      const localLR = lastReadRef.current;
      let resolvedLR = localLR;
      if (mode === 'boot') {
        if (remote.lastRead && (!localLR || remote.lastRead.updatedAt >= localLR.updatedAt)) {
          resolvedLR = remote.lastRead;
          setLastRead(remote.lastRead);
          saveLastRead(remote.lastRead);
          if (activePageRef.current === 'catalog') {
            setSelectedSurah(remote.lastRead.surahNomor);
          }
        }
      } else if (remote.lastRead) {
        resolvedLR = remote.lastRead;
        setLastRead(remote.lastRead);
        saveLastRead(remote.lastRead);
        if (activePageRef.current !== 'reader') {
          setSelectedSurah(remote.lastRead.surahNomor);
        }
      }

      const localRefs = extractBookmarkRefs(bookmarksRef.current);
      const mergedRefs = Array.from(new Set([...remote.bookmarkRefs, ...localRefs])).slice(0, 40);
      lastSyncedFingerprintRef.current = computeSyncFingerprint(
        remote.prefs,
        resolvedLR,
        remote.bookmarkRefs
      );
      setLastSyncedAt(Date.now());
      void hydrateMissingBookmarkRefs(mergedRefs);
    },
    [hydrateMissingBookmarkRefs]
  );

  // Silent one-time cloud pull on boot if user previously enabled username sync
  useEffect(() => {
    const savedUser = loadSyncUsername();
    if (!savedUser) {
      syncReadyRef.current = true;
      return;
    }

    let cancelled = false;
    setSyncBusy(true);
    pullSyncProfile(savedUser)
      .then((remote) => {
        if (cancelled) return;
        if (remote) {
          const localHash = loadSyncPinHash();
          if (remote.pinHash && remote.pinHash !== localHash) {
            clearSyncUsername();
            clearSyncPinHash();
            setSyncUsername(null);
            setSyncPinHash(null);
            syncReadyRef.current = false;
            setSyncMessage({
              type: 'info',
              text: 'PIN untuk username ini berubah atau belum dimasukkan. Silakan hubungkan ulang dengan PIN terbaru.',
            });
            setSyncBusy(false);
            return;
          }
          if (remote.pinHash !== localHash) {
            saveSyncPinHash(remote.pinHash);
            setSyncPinHash(remote.pinHash);
          }
          applyRemoteSyncData(remote, 'boot');
        } else {
          lastSyncedFingerprintRef.current = null;
        }
        syncReadyRef.current = true;
        setSyncBusy(false);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        syncReadyRef.current = true;
        setSyncBusy(false);
        setSyncMessage({ type: 'error', text: formatFriendlySyncError(error) });
      });

    return () => {
      cancelled = true;
    };
  }, [applyRemoteSyncData]);

  // Debounced quota-efficient cloud push whenever prefs, lastRead, or bookmarks actually change
  useEffect(() => {
    if (!syncUsername || !syncReadyRef.current) return;
    const refs = extractBookmarkRefs(bookmarks);
    const fingerprint = computeSyncFingerprint(prefs, lastRead, refs);
    if (fingerprint === lastSyncedFingerprintRef.current) return;

    if (syncTimerRef.current !== null) {
      window.clearTimeout(syncTimerRef.current);
    }

    syncTimerRef.current = window.setTimeout(() => {
      syncTimerRef.current = null;
      const targetUser = syncUsername;
      const payload: SyncPayload = { prefs, lastRead, bookmarkRefs: refs };
      setSyncBusy(true);
      pushSyncProfile(targetUser, payload)
        .then(() => {
          lastSyncedFingerprintRef.current = fingerprint;
          setLastSyncedAt(Date.now());
          setSyncBusy(false);
        })
        .catch((error: unknown) => {
          setSyncBusy(false);
          setSyncMessage({ type: 'error', text: formatFriendlySyncError(error) });
        });
    }, 2500);

    return () => {
      if (syncTimerRef.current !== null) {
        window.clearTimeout(syncTimerRef.current);
        syncTimerRef.current = null;
      }
    };
  }, [syncUsername, prefs, lastRead, bookmarks]);

  const handleConnectSync = useCallback(
    async (rawUsername: string, rawPin = '') => {
      setSyncBusy(true);
      setSyncMessage(null);
      const localPayload: SyncPayload = {
        prefs: prefsRef.current,
        lastRead: lastReadRef.current,
        bookmarkRefs: extractBookmarkRefs(bookmarksRef.current),
      };
      try {
        const result = await connectOrCreateSyncProfile(rawUsername, localPayload, rawPin);
        const normalized = rawUsername.trim().toLowerCase().replace(/\s+/g, '_');
        saveSyncUsername(normalized);
        saveSyncPinHash(result.pinHash);
        syncReadyRef.current = true;
        setSyncUsername(normalized);
        setSyncPinHash(result.pinHash);
        if (result.mode === 'loaded') {
          applyRemoteSyncData(result.data, 'connect');
          setSyncMessage({
            type: 'success',
            text: `Berhasil terhubung ke @${normalized}. Pengaturan & bacaan terakhir dimuat dari cloud.`,
          });
        } else {
          lastSyncedFingerprintRef.current = computeSyncFingerprint(
            result.data.prefs,
            result.data.lastRead,
            result.data.bookmarkRefs
          );
          setLastSyncedAt(Date.now());
          setSyncMessage({
            type: 'success',
            text: result.pinHash
              ? `Username @${normalized} dibuat dengan PIN. Data Anda sekarang tersimpan di cloud.`
              : `Username @${normalized} dibuat. Data pengaturan & bacaan terakhir sekarang tersimpan di cloud.`,
          });
        }
      } catch (error: unknown) {
        const msg = error instanceof Error ? error.message : String(error);
        const isValidation =
          msg.includes('Username') ||
          msg.includes('PIN') ||
          msg.includes('Gunakan huruf kecil') ||
          msg.includes('Masukkan');
        setSyncMessage({
          type: 'error',
          text: isValidation ? msg : formatFriendlySyncError(error),
        });
      } finally {
        setSyncBusy(false);
      }
    },
    [applyRemoteSyncData]
  );

  const handlePullSync = useCallback(async () => {
    if (!syncUsername) return;
    setSyncBusy(true);
    setSyncMessage(null);
    try {
      const remote = await pullSyncProfile(syncUsername);
      if (remote) {
        if (remote.pinHash && remote.pinHash !== syncPinHash) {
          clearSyncUsername();
          clearSyncPinHash();
          setSyncUsername(null);
          setSyncPinHash(null);
          syncReadyRef.current = false;
          setSyncMessage({
            type: 'error',
            text: 'PIN berubah di perangkat lain. Silakan hubungkan ulang dengan PIN terbaru.',
          });
          return;
        }
        if (remote.pinHash !== syncPinHash) {
          saveSyncPinHash(remote.pinHash);
          setSyncPinHash(remote.pinHash);
        }
        applyRemoteSyncData(remote, 'manual');
        setSyncMessage({
          type: 'success',
          text: `Data terbaru dari @${syncUsername} berhasil dimuat.`,
        });
      } else {
        setSyncMessage({
          type: 'info',
          text: 'Data cloud untuk username ini belum ada atau sudah dihapus.',
        });
      }
    } catch (error: unknown) {
      setSyncMessage({ type: 'error', text: formatFriendlySyncError(error) });
    } finally {
      setSyncBusy(false);
    }
  }, [syncUsername, syncPinHash, applyRemoteSyncData]);

  const handleUpdateSyncPin = useCallback(
    async (newRawPin: string) => {
      if (!syncUsername) return;
      setSyncBusy(true);
      setSyncMessage(null);
      try {
        const nextHash = await updateSyncProfilePin(syncUsername, syncPinHash, newRawPin);
        saveSyncPinHash(nextHash);
        setSyncPinHash(nextHash);
        setLastSyncedAt(Date.now());
        setSyncMessage({
          type: 'success',
          text: nextHash
            ? 'PIN berhasil diperbarui untuk akun cloud ini.'
            : 'PIN berhasil dihapus. Username kini tanpa PIN.',
        });
      } catch (error: unknown) {
        const msg = error instanceof Error ? error.message : String(error);
        const isValidation = msg.includes('PIN') || msg.includes('Profil') || msg.includes('Username');
        setSyncMessage({
          type: 'error',
          text: isValidation ? msg : formatFriendlySyncError(error),
        });
      } finally {
        setSyncBusy(false);
      }
    },
    [syncUsername, syncPinHash]
  );

  const handleDisconnectSync = useCallback(() => {
    if (syncTimerRef.current !== null) {
      window.clearTimeout(syncTimerRef.current);
      syncTimerRef.current = null;
    }
    clearSyncUsername();
    clearSyncPinHash();
    setSyncUsername(null);
    setSyncPinHash(null);
    lastSyncedFingerprintRef.current = null;
    setLastSyncedAt(null);
    setSyncMessage({
      type: 'info',
      text: 'Tautan dilepas dari perangkat ini. Data di cloud tetap tersimpan jika ingin dihubungkan lagi.',
    });
  }, []);

  const handleDeleteCloudSync = useCallback(async () => {
    if (!syncUsername) return;
    setSyncBusy(true);
    setSyncMessage(null);
    try {
      if (syncTimerRef.current !== null) {
        window.clearTimeout(syncTimerRef.current);
        syncTimerRef.current = null;
      }
      await deleteSyncProfile(syncUsername);
      clearSyncUsername();
      clearSyncPinHash();
      setSyncUsername(null);
      setSyncPinHash(null);
      lastSyncedFingerprintRef.current = null;
      setLastSyncedAt(null);
      setSyncMessage({
        type: 'success',
        text: 'Data sinkronisasi di cloud berhasil dihapus permanen. Pengaturan lokal tetap aman.',
      });
    } catch (error: unknown) {
      setSyncMessage({ type: 'error', text: formatFriendlySyncError(error) });
    } finally {
      setSyncBusy(false);
    }
  }, [syncUsername]);

  // Fetch 114 surahs for catalog & prefetch Al-Fatihah + last read surah silently
  useEffect(() => {
    let cancelled = false;
    const cached = getCachedSurahList();
    if (cached) {
      setSurahs(cached);
      setCatalogLoading(false);
    } else {
      setCatalogLoading(true);
      setCatalogError(null);
      fetchSurahList()
        .then((list) => {
          if (cancelled) return;
          setSurahs(list);
          setCatalogLoading(false);
        })
        .catch((err: unknown) => {
          if (cancelled) return;
          setCatalogError(err instanceof Error ? err.message : 'Gagal memuat daftar surah.');
          setCatalogLoading(false);
        });
    }

    prefetchSurahWithTafsir(1);
    prefetchSurahWithTafsir(selectedSurah);

    return () => {
      cancelled = true;
    };
  }, [catalogReloadTick, selectedSurah]);

  const updatePrefs = useCallback((patch: Partial<ReadingPreferences>) => {
    setPrefs((prev) => ({ ...prev, ...patch }));
  }, []);

  const navigateToPage = useCallback(
    (nextPage: ActivePage) => {
      if (activePage === 'reader' && nextPage !== 'reader') {
        readerScrollRef.current = window.scrollY;
      }
      if (nextPage === 'reader') {
        setReaderInitialized(true);
        setActivePage('reader');
        requestAnimationFrame(() => {
          window.scrollTo({ top: readerScrollRef.current, behavior: 'auto' });
        });
        return;
      }
      setActivePage(nextPage);
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [activePage]
  );

  const handleSelectSurah = useCallback(
    (nomor: number, ayat?: number, options?: { fromPagerSwipe?: boolean }) => {
      setReaderInitialized(true);
      setSearchOpen(false);
      setSearchQuery('');
      setLastReadOpen(false);
      if (nomor !== selectedSurah) {
        readerScrollRef.current = 0;
      }
      setSelectedSurah(nomor);
      setTargetAyat(ayat ?? null);
      setNavigationTick((t) => t + 1);
      setActivePage('reader');
      if (!ayat && !options?.fromPagerSwipe) {
        readerScrollRef.current = 0;
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    },
    [selectedSurah]
  );

  const smartSearchOutput = useMemo(
    () => runSmartSurahSearch(surahs, searchQuery),
    [surahs, searchQuery]
  );

  const handleSearchChange = useCallback((value: string) => {
    setSearchQuery(value);
  }, []);

  const handleSubmitSearch = useCallback(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) return;

    if (smartSearchOutput.directShortcut) {
      handleSelectSurah(
        smartSearchOutput.directShortcut.surahNomor,
        smartSearchOutput.directShortcut.ayatNomor
      );
      return;
    }

    const first = smartSearchOutput.results[0];
    if (first && (first.targetAyat !== undefined || smartSearchOutput.results.length === 1)) {
      handleSelectSurah(first.surah.nomor, first.targetAyat);
      return;
    }

    setSearchOpen(false);
    setActivePage('catalog');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [searchQuery, smartSearchOutput, handleSelectSurah]);

  const handleCloseSearch = useCallback(() => {
    setSearchOpen(false);
    setSearchQuery('');
  }, []);

  const handleBackToCatalog = useCallback(() => {
    navigateToPage('catalog');
  }, [navigateToPage]);

  const handleClearSearch = useCallback(() => {
    setSearchQuery('');
  }, []);

  const handleRetryCatalog = useCallback(() => {
    setCatalogReloadTick((t) => t + 1);
  }, []);

  const handleSetLastRead = useCallback((surah: SurahDetail, ayatNomor: number) => {
    const next: LastReadState = {
      surahNomor: surah.nomor,
      surahName: surah.namaLatin,
      surahArabic: surah.nama,
      ayatNomor,
      updatedAt: Date.now(),
    };
    setLastRead(next);
    saveLastRead(next);
  }, []);

  const handleToggleBookmark = useCallback((surah: SurahDetail, ayat: AyatItem) => {
    const id = `${surah.nomor}:${ayat.nomorAyat}`;
    setBookmarks((prev) => {
      const exists = prev.some((item) => item.id === id);
      const next = exists
        ? prev.filter((item) => item.id !== id)
        : [
            {
              id,
              surahNomor: surah.nomor,
              surahName: surah.namaLatin,
              surahArabic: surah.nama,
              ayatNomor: ayat.nomorAyat,
              teksArab: ayat.teksArab,
              teksLatin: ayat.teksLatin.trim(),
              teksIndonesia: ayat.teksIndonesia.trim(),
              savedAt: Date.now(),
            },
            ...prev,
          ];
      saveBookmarks(next);
      return next;
    });
  }, []);

  const handleClearLastRead = useCallback(() => {
    setLastRead(null);
    clearLastRead();
  }, []);

  const handleRemoveBookmark = useCallback((id: string) => {
    setBookmarks((prev) => {
      const next = prev.filter((item) => item.id !== id);
      saveBookmarks(next);
      return next;
    });
  }, []);

  const handleClearAllBookmarks = useCallback(() => {
    setBookmarks([]);
    saveBookmarks([]);
  }, []);

  // Keep HTMLAudioElement playbackRate synchronized with persisted preference
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = prefs.audioPlaybackRate;
    }
  }, [prefs.audioPlaybackRate]);

  // Play specific audio source (always starts from beginning)
  const startAudioSource = useCallback(
    (track: ActiveAudioTrack) => {
      if (!audioRef.current) {
        audioRef.current = new Audio();
      }
      const audio = audioRef.current;
      audio.src = track.src;
      audio.currentTime = 0;
      audio.playbackRate = prefs.audioPlaybackRate;
      setActiveTrack(track);
      setAudioProgress(0);
      setAudioDuration(0);
      audio
        .play()
        .then(() => {
          audio.playbackRate = prefs.audioPlaybackRate;
          setIsAudioPlaying(true);
        })
        .catch(() => {
          setIsAudioPlaying(false);
        });
    },
    [prefs.audioPlaybackRate]
  );

  // Per-ayat menu action: always play/restart from 0:00 instead of toggling pause
  const handlePlayAyatAudio = useCallback(
    (surah: SurahDetail, ayat: AyatItem) => {
      const isSame =
        activeTrack?.surahNomor === surah.nomor && activeTrack?.ayatNomor === ayat.nomorAyat;

      if (isSame && audioRef.current) {
        audioRef.current.currentTime = 0;
        audioRef.current.playbackRate = prefs.audioPlaybackRate;
        setAudioProgress(0);
        audioRef.current
          .play()
          .then(() => {
            if (audioRef.current) {
              audioRef.current.playbackRate = prefs.audioPlaybackRate;
            }
            setIsAudioPlaying(true);
          })
          .catch(() => setIsAudioPlaying(false));
        return;
      }

      const src = ayat.audio[prefs.qari] || ayat.audio['05'];
      startAudioSource({
        surahNomor: surah.nomor,
        surahName: surah.namaLatin,
        ayatNomor: ayat.nomorAyat,
        totalAyat: surah.jumlahAyat,
        src,
        qari: prefs.qari,
      });
    },
    [activeTrack, prefs.audioPlaybackRate, prefs.qari, startAudioSource]
  );

  const playOffsetAyat = useCallback(
    async (delta: number) => {
      if (!activeTrack || activeTrack.ayatNomor === null) return;
      const nextAyatNum = activeTrack.ayatNomor + delta;
      if (nextAyatNum < 1 || nextAyatNum > activeTrack.totalAyat) {
        setIsAudioPlaying(false);
        return;
      }
      try {
        const { surah } = await fetchSurahWithTafsir(activeTrack.surahNomor);
        const nextAyat = surah.ayat.find((a) => a.nomorAyat === nextAyatNum);
        if (!nextAyat) {
          setIsAudioPlaying(false);
          return;
        }
        const src = nextAyat.audio[prefs.qari] || nextAyat.audio['05'];
        startAudioSource({
          surahNomor: surah.nomor,
          surahName: surah.namaLatin,
          ayatNomor: nextAyat.nomorAyat,
          totalAyat: surah.jumlahAyat,
          src,
          qari: prefs.qari,
        });
      } catch {
        setIsAudioPlaying(false);
      }
    },
    [activeTrack, prefs.qari, startAudioSource]
  );

  // Wire audio element events
  useEffect(() => {
    if (!audioRef.current) {
      audioRef.current = new Audio();
    }
    const audio = audioRef.current;

    const handleTimeUpdate = () => {
      setAudioProgress(audio.currentTime || 0);
      setAudioDuration(audio.duration || 0);
    };
    const handleLoadedMetadata = () => {
      audio.playbackRate = prefs.audioPlaybackRate;
      setAudioDuration(audio.duration || 0);
    };
    const handleEnded = () => {
      if (
        prefs.audioAutoAdvance &&
        activeTrack &&
        activeTrack.ayatNomor !== null &&
        activeTrack.ayatNomor < activeTrack.totalAyat
      ) {
        void playOffsetAyat(1);
      } else {
        setIsAudioPlaying(false);
      }
    };

    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('ended', handleEnded);

    return () => {
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('ended', handleEnded);
    };
  }, [activeTrack, prefs.audioPlaybackRate, prefs.audioAutoAdvance, playOffsetAyat]);

  // Cleanup audio on app unmount
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = '';
      }
    };
  }, []);

  const handleToggleAudioPlay = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !activeTrack) return;
    if (isAudioPlaying) {
      audio.pause();
      setIsAudioPlaying(false);
    } else {
      audio
        .play()
        .then(() => setIsAudioPlaying(true))
        .catch(() => setIsAudioPlaying(false));
    }
  }, [activeTrack, isAudioPlaying]);

  const handleSeekAudio = useCallback((time: number) => {
    if (audioRef.current) {
      audioRef.current.currentTime = time;
      setAudioProgress(time);
    }
  }, []);

  const handleCloseAudio = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = '';
    }
    setActiveTrack(null);
    setIsAudioPlaying(false);
    setAudioProgress(0);
    setAudioDuration(0);
  }, []);

  const handleChangePlaybackRate = useCallback(
    (rate: AudioPlaybackRate) => {
      updatePrefs({ audioPlaybackRate: rate });
    },
    [updatePrefs]
  );

  const handleToggleAutoAdvance = useCallback(() => {
    updatePrefs({ audioAutoAdvance: !prefs.audioAutoAdvance });
  }, [prefs.audioAutoAdvance, updatePrefs]);

  const handleOpenActiveTrack = useCallback(() => {
    if (!activeTrack) return;
    handleSelectSurah(activeTrack.surahNomor, activeTrack.ayatNomor ?? undefined);
  }, [activeTrack, handleSelectSurah]);

  const activeSurahSummary = surahs.find((s) => s.nomor === selectedSurah);
  const activeSurahName = activeSurahSummary?.namaLatin ?? 'Al-Fatihah';

  return (
    <div className="relative isolate min-h-screen flex flex-col text-[#1C1917] dark:text-[#EFECE6]">
      <div
        aria-hidden="true"
        className={`ios-ambient-layer${activePage === 'reader' ? ' ios-ambient-reader' : ''}`}
      />
      <TopBar
        activePage={activePage}
        activeSurahName={activeSurahName}
        activeMushafPage={activePageJuz.page}
        activeJuz={activePageJuz.juz}
        settingsOpen={settingsOpen}
        onNavigate={(page) => {
          setLastReadOpen(false);
          setSettingsOpen(false);
          navigateToPage(page);
        }}
        onOpenSettings={() => {
          setSearchOpen(false);
          setLastReadOpen(false);
          setJumpModalOpen(false);
          setSettingsOpen(true);
        }}
        onOpenJumpModal={() => {
          setSearchOpen(false);
          setLastReadOpen(false);
          setSettingsOpen(false);
          setJumpModalOpen(true);
        }}
        searchQuery={searchQuery}
        searchOpen={searchOpen}
        quickResults={smartSearchOutput.results.slice(0, 6)}
        onToggleSearch={() => {
          setLastReadOpen(false);
          setSettingsOpen(false);
          setSearchOpen((prev) => !prev);
        }}
        onCloseSearch={handleCloseSearch}
        onSearchChange={handleSearchChange}
        onSubmitSearch={handleSubmitSearch}
        onSelectQuickResult={handleSelectSurah}
      />

      <main className={`flex-1 ${activeTrack ? 'pb-24' : activePage === 'home' ? 'pb-2' : 'pb-10'}`}>
        {activePage === 'home' && (
          <HomeScreen
            lastRead={lastRead}
            bookmarksCount={bookmarks.length}
            syncUsername={syncUsername}
            onStartReading={() => navigateToPage('catalog')}
            onOpenLastRead={() => {
              setSearchOpen(false);
              setJumpModalOpen(false);
              setSettingsOpen(false);
              setLastReadOpen(true);
            }}
            onOpenBookmarks={() => navigateToPage('bookmarks')}
            onOpenSettings={() => {
              setSearchOpen(false);
              setLastReadOpen(false);
              setJumpModalOpen(false);
              setSettingsOpen(true);
            }}
          />
        )}

        {activePage === 'catalog' && (
          <SurahCatalogView
            smartMatches={smartSearchOutput.results}
            loading={catalogLoading}
            error={catalogError}
            searchQuery={searchQuery}
            onClearSearch={handleClearSearch}
            onRetry={handleRetryCatalog}
            onSelectSurah={handleSelectSurah}
          />
        )}

        {readerInitialized && (
          <div className={activePage === 'reader' ? 'block' : 'hidden'}>
            <SurahReaderView
              surahNomor={selectedSurah}
              targetAyat={targetAyat}
              navigationTick={navigationTick}
              prefs={prefs}
              onBackToCatalog={handleBackToCatalog}
              onSelectSurah={handleSelectSurah}
              bookmarks={bookmarks}
              onToggleBookmark={handleToggleBookmark}
              lastRead={lastRead}
              onSetLastRead={handleSetLastRead}
              onClearLastRead={handleClearLastRead}
              activeTrack={activeTrack}
              isAudioPlaying={isAudioPlaying}
              onPlayAyatAudio={handlePlayAyatAudio}
              onActivePageJuzChange={setActivePageJuz}
            />
          </div>
        )}

        {activePage === 'bookmarks' && (
          <BookmarksView
            bookmarks={bookmarks}
            prefs={prefs}
            syncUsername={syncUsername}
            onOpenCloudSync={() => setSettingsOpen(true)}
            onOpenAyat={(surahNum, ayatNum) => handleSelectSurah(surahNum, ayatNum)}
            onRemoveBookmark={handleRemoveBookmark}
            onClearAllBookmarks={handleClearAllBookmarks}
            onBrowseSurahs={() => navigateToPage('catalog')}
          />
        )}
      </main>

      <SettingsView
        open={settingsOpen}
        prefs={prefs}
        bookmarksCount={bookmarks.length}
        onUpdatePrefs={updatePrefs}
        onResetPrefs={() => setPrefs(DEFAULT_PREFS)}
        onClose={() => setSettingsOpen(false)}
        onOpenBookmarks={() => navigateToPage('bookmarks')}
        syncUsername={syncUsername}
        syncHasPin={Boolean(syncPinHash)}
        syncBusy={syncBusy}
        syncMessage={syncMessage}
        lastSyncedAt={lastSyncedAt}
        onConnectSync={(u, pin) => void handleConnectSync(u, pin)}
        onUpdateSyncPin={(newPin) => void handleUpdateSyncPin(newPin)}
        onPullSync={() => void handlePullSync()}
        onDisconnectSync={handleDisconnectSync}
        onDeleteCloudSync={() => void handleDeleteCloudSync()}
        onClearSyncMessage={() => setSyncMessage(null)}
      />

      <JumpSurahAyatModal
        open={jumpModalOpen}
        surahs={surahs}
        currentSurahNomor={selectedSurah}
        onClose={() => setJumpModalOpen(false)}
        onJump={(surahNomor, ayatNomor) => handleSelectSurah(surahNomor, ayatNomor)}
      />

      <AudioPlayerBar
        track={activeTrack}
        isPlaying={isAudioPlaying}
        progress={audioProgress}
        duration={audioDuration}
        autoAdvance={prefs.audioAutoAdvance}
        playbackRate={prefs.audioPlaybackRate}
        onChangePlaybackRate={handleChangePlaybackRate}
        onTogglePlay={handleToggleAudioPlay}
        onSeek={handleSeekAudio}
        onPrevAyat={() => void playOffsetAyat(-1)}
        onNextAyat={() => void playOffsetAyat(1)}
        onToggleAutoAdvance={handleToggleAutoAdvance}
        onOpenActiveTrack={handleOpenActiveTrack}
        onClose={handleCloseAudio}
      />

      <OfflineIndicator />

      <LastReadPopup
        open={lastReadOpen}
        lastRead={lastRead}
        onClose={() => setLastReadOpen(false)}
        onContinue={(surahNomor, ayatNomor) => handleSelectSurah(surahNomor, ayatNomor)}
        onBrowseSurahs={() => {
          setLastReadOpen(false);
          navigateToPage('catalog');
        }}
      />
    </div>
  );
}

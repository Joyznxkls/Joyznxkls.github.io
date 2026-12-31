/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AudioPlayerBar, type ActiveAudioTrack } from './components/AudioPlayerBar';
import { BookmarksView } from './components/BookmarksView';
import { LastReadPopup } from './components/LastReadPopup';
import { OfflineIndicator } from './components/OfflineIndicator';
import { SettingsView } from './components/SettingsView';
import { SurahCatalogView } from './components/SurahCatalogView';
import { SurahReaderView } from './components/SurahReaderView';
import { TopBar, type ActivePage } from './components/TopBar';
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
  DEFAULT_PREFS,
  loadBookmarks,
  loadLastRead,
  loadPreferences,
  saveBookmarks,
  saveLastRead,
  savePreferences,
} from './utils/storage';
import { runSmartSurahSearch } from './utils/smartSearch';

export default function App() {
  const initialSurahList = getCachedSurahList();
  const [activePage, setActivePage] = useState<ActivePage>('catalog');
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

  const [prefs, setPrefs] = useState<ReadingPreferences>(() => loadPreferences());
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>(() => loadBookmarks());
  const [lastRead, setLastRead] = useState<LastReadState | null>(() => loadLastRead());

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
    (nomor: number, ayat?: number) => {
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
      if (!ayat) {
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

  const handleRemoveBookmark = useCallback((id: string) => {
    setBookmarks((prev) => {
      const next = prev.filter((item) => item.id !== id);
      saveBookmarks(next);
      return next;
    });
  }, []);

  const handleRemoveSelectedBookmarks = useCallback((ids: string[]) => {
    const idSet = new Set(ids);
    setBookmarks((prev) => {
      const next = prev.filter((item) => !idSet.has(item.id));
      saveBookmarks(next);
      return next;
    });
  }, []);

  const handleClearAllBookmarks = useCallback(() => {
    setBookmarks([]);
    saveBookmarks([]);
  }, []);

  const handleClearLastRead = useCallback(() => {
    setLastRead(null);
    clearLastRead();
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

  const activeSurahName =
    surahs.find((s) => s.nomor === selectedSurah)?.namaLatin ?? 'Al-Fatihah';

  return (
    <div className="relative isolate min-h-screen flex flex-col text-[#1C1917] dark:text-[#EFECE6]">
      <div
        aria-hidden="true"
        className={`ios-ambient-layer${activePage === 'reader' ? ' ios-ambient-reader' : ''}`}
      />
      <TopBar
        activePage={activePage}
        activeSurahName={activeSurahName}
        lastReadOpen={lastReadOpen}
        onNavigate={(page) => {
          setLastReadOpen(false);
          navigateToPage(page);
        }}
        onOpenLastRead={() => {
          setSearchOpen(false);
          setLastReadOpen(true);
        }}
        searchQuery={searchQuery}
        searchOpen={searchOpen}
        quickResults={smartSearchOutput.results.slice(0, 6)}
        onToggleSearch={() => {
          setLastReadOpen(false);
          setSearchOpen((prev) => !prev);
        }}
        onCloseSearch={handleCloseSearch}
        onSearchChange={handleSearchChange}
        onSubmitSearch={handleSubmitSearch}
        onSelectQuickResult={handleSelectSurah}
      />

      <main className={`flex-1 ${activeTrack ? 'pb-24' : 'pb-10'}`}>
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
              activeTrack={activeTrack}
              isAudioPlaying={isAudioPlaying}
              onPlayAyatAudio={handlePlayAyatAudio}
            />
          </div>
        )}

        {activePage === 'bookmarks' && (
          <BookmarksView
            bookmarks={bookmarks}
            lastRead={lastRead}
            onOpenAyat={(surahNomor, ayatNomor) => handleSelectSurah(surahNomor, ayatNomor)}
            onRemoveBookmark={handleRemoveBookmark}
            onRemoveSelectedBookmarks={handleRemoveSelectedBookmarks}
            onClearAllBookmarks={handleClearAllBookmarks}
            onClearLastRead={handleClearLastRead}
            onBrowseSurahs={() => navigateToPage('catalog')}
          />
        )}

        {activePage === 'settings' && (
          <SettingsView
            prefs={prefs}
            activeSurahName={activeSurahName}
            onUpdatePrefs={updatePrefs}
            onResetPrefs={() => setPrefs(DEFAULT_PREFS)}
            onOpenReader={() => navigateToPage('reader')}
          />
        )}
      </main>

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
        onClearLastRead={handleClearLastRead}
        onBrowseSurahs={() => {
          setLastReadOpen(false);
          navigateToPage('catalog');
        }}
      />
    </div>
  );
}

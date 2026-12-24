import { memo, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookOpenText,
  Check,
  ChevronUp,
  Copy,
  MoreVertical,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import {
  cleanDescriptionParagraphs,
  fetchSurahWithTafsir,
  getCachedSurahWithTafsir,
  prefetchSurahWithTafsir,
  splitTafsirParagraphs,
  toArabicIndic,
} from '../services/quranApi';
import { TajwidText } from './TajwidText';
import type {
  AyatItem,
  BookmarkItem,
  LastReadState,
  ReadingPreferences,
  SurahDetail,
  TafsirType,
} from '../types/quran';
import type { ActiveAudioTrack } from './AudioPlayerBar';

interface SurahReaderViewProps {
  surahNomor: number;
  targetAyat: number | null;
  navigationTick: number;
  prefs: ReadingPreferences;
  onBackToCatalog: () => void;
  onSelectSurah: (nomor: number, ayat?: number) => void;
  bookmarks: BookmarkItem[];
  onToggleBookmark: (surah: SurahDetail, ayat: AyatItem) => void;
  lastRead: LastReadState | null;
  onSetLastRead: (surah: SurahDetail, ayatNomor: number) => void;
  activeTrack: ActiveAudioTrack | null;
  isAudioPlaying: boolean;
  onPlayAyatAudio: (surah: SurahDetail, ayat: AyatItem) => void;
}

export const SurahReaderView = memo(function SurahReaderView({
  surahNomor,
  targetAyat,
  navigationTick,
  prefs,
  onBackToCatalog,
  onSelectSurah,
  bookmarks,
  onToggleBookmark,
  lastRead,
  onSetLastRead,
  activeTrack,
  isAudioPlaying,
  onPlayAyatAudio,
}: SurahReaderViewProps) {
  const initialCached = getCachedSurahWithTafsir(surahNomor);
  const [surah, setSurah] = useState<SurahDetail | null>(() => initialCached?.surah ?? null);
  const [tafsirTahliliMap, setTafsirTahliliMap] = useState<Record<number, string>>(
    () => initialCached?.tafsirTahliliMap ?? {}
  );
  const [tafsirWajizMap, setTafsirWajizMap] = useState<Record<number, string>>(
    () => initialCached?.tafsirWajizMap ?? {}
  );
  const [loading, setLoading] = useState<boolean>(() => !initialCached);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const [showIntro, setShowIntro] = useState(false);
  const [expandedTafsir, setExpandedTafsir] = useState<Record<number, boolean>>({});
  const [ayatTafsirTab, setAyatTafsirTab] = useState<Record<number, TafsirType>>({});
  const [copiedAyat, setCopiedAyat] = useState<number | null>(null);
  const [openMenuAyat, setOpenMenuAyat] = useState<number | null>(null);

  const ayatRefs = useRef<Record<number, HTMLElement | null>>({});

  useEffect(() => {
    if (openMenuAyat === null) return;
    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && target.closest('[data-ayat-menu]')) return;
      setOpenMenuAyat(null);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpenMenuAyat(null);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [openMenuAyat]);

  useEffect(() => {
    let cancelled = false;
    const cached = getCachedSurahWithTafsir(surahNomor);
    setOpenMenuAyat(null);

    if (cached) {
      setSurah(cached.surah);
      setTafsirTahliliMap(cached.tafsirTahliliMap);
      setTafsirWajizMap(cached.tafsirWajizMap);
      setLoading(false);
      setError(null);
      setShowIntro(false);
      setExpandedTafsir({});
      setAyatTafsirTab({});
      if (cached.surah.suratSelanjutnya) {
        prefetchSurahWithTafsir(cached.surah.suratSelanjutnya.nomor);
      }
      if (cached.surah.suratSebelumnya) {
        prefetchSurahWithTafsir(cached.surah.suratSebelumnya.nomor);
      }
      return;
    }

    setLoading(true);
    setError(null);
    setShowIntro(false);
    setExpandedTafsir({});
    setAyatTafsirTab({});

    fetchSurahWithTafsir(surahNomor)
      .then((result) => {
        if (cancelled) return;
        setSurah(result.surah);
        setTafsirTahliliMap(result.tafsirTahliliMap);
        setTafsirWajizMap(result.tafsirWajizMap);
        setLoading(false);
        if (result.surah.suratSelanjutnya) {
          prefetchSurahWithTafsir(result.surah.suratSelanjutnya.nomor);
        }
        if (result.surah.suratSebelumnya) {
          prefetchSurahWithTafsir(result.surah.suratSebelumnya.nomor);
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'Gagal memuat surah.');
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [surahNomor, reloadTick]);

  // Scroll to requested targetAyat only when explicitly navigated
  useEffect(() => {
    if (!loading && surah && targetAyat && targetAyat >= 1) {
      const el = ayatRefs.current[targetAyat];
      if (el) {
        const timer = window.setTimeout(() => {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 60);
        return () => window.clearTimeout(timer);
      }
    }
  }, [loading, surah, targetAyat, navigationTick]);

  // Auto-scroll to currently playing ayat if inside this surah
  useEffect(() => {
    if (
      activeTrack &&
      activeTrack.surahNomor === surahNomor &&
      activeTrack.ayatNomor !== null &&
      isAudioPlaying
    ) {
      const el = ayatRefs.current[activeTrack.ayatNomor];
      if (el) {
        const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        el.scrollIntoView({
          behavior: prefersReduced ? 'auto' : 'smooth',
          block: 'center',
        });
      }
    }
  }, [activeTrack, surahNomor, isAudioPlaying]);

  const bookmarkedIds = useMemo(() => new Set(bookmarks.map((b) => b.id)), [bookmarks]);

  const introParagraphs = useMemo(
    () => (surah ? cleanDescriptionParagraphs(surah.deskripsi) : []),
    [surah]
  );

  const handleToggleTafsir = (ayatNomor: number) => {
    setExpandedTafsir((prev) => ({
      ...prev,
      [ayatNomor]: !prev[ayatNomor],
    }));
  };

  const handleSelectAyatTafsirTab = (ayatNomor: number, tab: TafsirType) => {
    setAyatTafsirTab((prev) => ({
      ...prev,
      [ayatNomor]: tab,
    }));
  };

  const handleCopyAyat = async (currentSurah: SurahDetail, ayat: AyatItem) => {
    const formatted = `${ayat.teksArab}\n\n${ayat.teksLatin.trim()}\n\n"${ayat.teksIndonesia.trim()}"\n(QS. ${currentSurah.namaLatin} : ${ayat.nomorAyat})`;
    try {
      await navigator.clipboard.writeText(formatted);
      setCopiedAyat(ayat.nomorAyat);
      window.setTimeout(() => {
        setCopiedAyat((curr) => (curr === ayat.nomorAyat ? null : curr));
      }, 1800);
    } catch {
      // Clipboard API unavailable in restricted contexts
    }
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-5" aria-busy="true">
        <div className="h-9 w-44 ios-glass rounded-xl animate-pulse" />
        <div className="h-44 rounded-[26px] ios-glass p-8 animate-pulse" />
        {Array.from({ length: 4 }).map((_, idx) => (
          <div key={idx} className="h-48 rounded-[24px] ios-glass p-8 animate-pulse" />
        ))}
      </div>
    );
  }

  if (error || !surah) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16">
        <div className="rounded-[26px] ios-glass p-8 text-center space-y-4">
          <p className="text-xl font-bold text-red-900 dark:text-red-200">
            Gagal memuat surah
          </p>
          <p className="text-sm text-red-700 dark:text-red-300">
            {error || 'Terjadi kesalahan saat mengambil ayat dan tafsir.'}
          </p>
          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={onBackToCatalog}
              className="px-4 py-2.5 min-h-[42px] ios-glass ios-glass-interactive text-sm font-medium rounded-xl"
            >
              Kembali ke Daftar Surah
            </button>
            <button
              type="button"
              onClick={() => setReloadTick((t) => t + 1)}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] bg-[#6B4423] hover:bg-[#54341A] dark:bg-emerald-700 dark:hover:bg-emerald-600 text-white text-sm font-medium rounded-xl transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              Coba Lagi
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Full-width Sticky Surah Switcher matching TopBar frosted glass */}
      <nav
        aria-label="Navigasi surah"
        className="sticky top-14 sm:top-16 z-20 ios-glass-bar border-b"
      >
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 h-12 flex items-center justify-between gap-3">
          <div className="flex min-w-0">
            {surah.suratSebelumnya ? (
              <button
                type="button"
                onClick={() => onSelectSurah(surah.suratSebelumnya ? surah.suratSebelumnya.nomor : 1)}
                className="inline-flex items-center justify-start gap-2 px-2.5 py-1.5 min-h-[36px] max-w-[44vw] sm:max-w-[260px] text-xs sm:text-sm font-medium rounded-xl text-[#1C1917] dark:text-[#EFECE6] hover:bg-black/5 dark:hover:bg-white/10 transition-colors active:scale-[0.98]"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-[#6B4423] dark:text-emerald-300 shrink-0" />
                <span className="truncate">{surah.suratSebelumnya.namaLatin}</span>
              </button>
            ) : (
              <div aria-hidden="true" />
            )}
          </div>

          <div className="flex justify-end min-w-0">
            {surah.suratSelanjutnya ? (
              <button
                type="button"
                onClick={() => onSelectSurah(surah.suratSelanjutnya ? surah.suratSelanjutnya.nomor : 1)}
                className="inline-flex items-center justify-end gap-2 px-2.5 py-1.5 min-h-[36px] max-w-[44vw] sm:max-w-[260px] text-xs sm:text-sm font-medium rounded-xl text-[#1C1917] dark:text-[#EFECE6] hover:bg-black/5 dark:hover:bg-white/10 transition-colors active:scale-[0.98]"
              >
                <span className="truncate">{surah.suratSelanjutnya.namaLatin}</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#6B4423] dark:text-emerald-300 shrink-0" />
              </button>
            ) : (
              <div aria-hidden="true" />
            )}
          </div>
        </div>
      </nav>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 pb-20 space-y-5">

      {/* Surah Masthead (flat, no glass) */}
      <section className="px-2 pt-3 pb-1 sm:pt-5 sm:pb-2 text-center">
        <p
          aria-label={surah.nama}
          dir="ltr"
          className="font-surah-name text-[52px] sm:text-[64px] text-[#6B4423] dark:text-emerald-300 leading-[1.2] select-none"
        >
          {String(surah.nomor).padStart(3, '0')}
        </p>

        <h1 className="mt-1.5 text-xl sm:text-2xl font-bold text-[#1C1917] dark:text-[#F5F2EB] tracking-tight text-balance">
          {surah.namaLatin}
        </h1>

        <div className="mt-1.5 text-[11px] sm:text-xs text-[#6B6257] dark:text-[#9C968B] flex items-center justify-center flex-wrap gap-x-1.5 gap-y-1 tabular-nums">
          <span className="font-medium text-[#4A443C] dark:text-[#C8C2B8]">{surah.arti}</span>
          <span aria-hidden="true">·</span>
          <span>{surah.tempatTurun}</span>
          <span aria-hidden="true">·</span>
          <span>{surah.jumlahAyat} Ayat</span>

          {introParagraphs.length > 0 && (
            <span className="relative inline-flex items-center group ml-0.5">
              <button
                type="button"
                onClick={() => setShowIntro((prev) => !prev)}
                aria-expanded={showIntro}
                aria-label="Mukadimah dan keterangan surah"
                className={`inline-flex items-center justify-center w-6 h-6 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B4423] dark:focus-visible:ring-emerald-400 ${
                  showIntro
                    ? 'text-[#6B4423] dark:text-emerald-300 bg-black/5 dark:bg-white/10'
                    : 'text-[#787066] dark:text-[#9C968B] hover:text-[#6B4423] dark:hover:text-emerald-300 hover:bg-black/5 dark:hover:bg-white/10'
                }`}
              >
                <AlertCircle className="w-3.5 h-3.5" />
              </button>
              <span
                role="tooltip"
                className="pointer-events-none opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity duration-150 absolute bottom-full right-0 sm:right-auto sm:left-1/2 sm:-translate-x-1/2 mb-2 px-2.5 py-1 rounded-lg bg-[#292524] dark:bg-[#EFECE6] text-[#F8F4EC] dark:text-[#1C1917] text-[11px] font-medium whitespace-nowrap shadow-md z-20"
              >
                Mukadimah dan keterangan surah
              </span>
            </span>
          )}
        </div>

        {/* Expandable Mukadimah Surah Dropdown */}
        {introParagraphs.length > 0 && showIntro && (
          <div className="mt-5 text-left rounded-xl bg-[#E7DFCF]/55 dark:bg-white/[0.04] border border-[#D6CEBE]/70 dark:border-white/10 px-4 py-4 sm:px-6 sm:py-5 max-w-prose mx-auto space-y-4">
            <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#D6CEBE]/60 dark:border-white/10">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1C1917] dark:text-[#EFECE6]">
                <AlertCircle className="w-3.5 h-3.5 text-[#6B4423] dark:text-emerald-300 shrink-0" />
                Mukadimah &amp; Keterangan Surah
              </span>
              <button
                type="button"
                onClick={() => setShowIntro(false)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#6B4423] dark:text-emerald-300 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B4423] rounded shrink-0"
              >
                <span>Tutup</span>
                <ChevronUp className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-4 text-[14.5px] sm:text-[15px] text-[#292524] dark:text-[#DDD8CE] leading-[1.85]">
              {introParagraphs.map((para, idx) => (
                <p key={idx}>{para}</p>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Basmalah banner for all surahs except Al-Fatihah (1) and At-Taubah (9) */}
      {surah.nomor !== 1 && surah.nomor !== 9 && (
        <div className="no-select-ayat px-4 pt-2 pb-5 sm:pt-3 sm:pb-6 text-center space-y-2">
          <p
            lang="ar"
            dir="rtl"
            className="font-arabic text-3xl sm:text-4xl text-[#1C1917] dark:text-[#EFECE6] leading-loose"
          >
            بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ
          </p>
          {prefs.showLatin && (
            <p className="text-xs italic text-[#6B4423] dark:text-emerald-300">
              Bismillāhir-raḥmānir-raḥīm(i).
            </p>
          )}
          {prefs.showTranslation && (
            <p className="text-xs text-[#6B6257] dark:text-[#9C968B]">
              Dengan nama Allah Yang Maha Pengasih lagi Maha Penyayang.
            </p>
          )}
        </div>
      )}

      {/* Ayah List (line-separated, no glass card effect) */}
      <div className="divide-y divide-[#D6CEBE]/80 dark:divide-white/10 border-y border-[#D6CEBE]/80 dark:border-white/10">
        {surah.ayat.map((ayat) => {
          const bookmarkId = `${surah.nomor}:${ayat.nomorAyat}`;
          const isBookmarked = bookmarkedIds.has(bookmarkId);
          const isLastRead =
            lastRead?.surahNomor === surah.nomor && lastRead?.ayatNomor === ayat.nomorAyat;
          const isTafsirOpen = Boolean(expandedTafsir[ayat.nomorAyat]);
          const activeTab: TafsirType = ayatTafsirTab[ayat.nomorAyat] ?? prefs.tafsirType;
          const isThisAyatActive =
            activeTrack?.surahNomor === surah.nomor && activeTrack?.ayatNomor === ayat.nomorAyat;
          const isThisAyatPlaying = isThisAyatActive && isAudioPlaying;

          const wajizText = tafsirWajizMap[ayat.nomorAyat] || '';
          const tahliliText = tafsirTahliliMap[ayat.nomorAyat] || '';
          const selectedTafsirText = activeTab === 'wajiz' ? wajizText : tahliliText;
          const tafsirParagraphs = selectedTafsirText
            ? splitTafsirParagraphs(selectedTafsirText)
            : [];

          return (
            <article
              key={ayat.nomorAyat}
              id={`ayat-${ayat.nomorAyat}`}
              ref={(el) => {
                ayatRefs.current[ayat.nomorAyat] = el;
              }}
              className={`py-5 sm:py-6 transition-colors duration-200 scroll-mt-32 scroll-mb-28 ${
                isThisAyatActive
                  ? 'bg-[#6B4423]/[0.055] dark:bg-emerald-400/[0.06] -mx-2 px-3 sm:-mx-3 sm:px-6'
                  : 'px-1 sm:px-3'
              }`}
            >
              {/* Verse content (non-selectable; menu opened via three-dot button only) */}
              <div className="no-select-ayat">
                {/* Compact Verse Row: Three-Dot Menu (left) + Arabic Text (right) */}
                <div className="flex items-start justify-between gap-2 sm:gap-4">
                  <div className="relative -ml-2 mt-1 shrink-0" data-ayat-menu>
                    <button
                      type="button"
                      onClick={() =>
                        setOpenMenuAyat((curr) => (curr === ayat.nomorAyat ? null : ayat.nomorAyat))
                      }
                      aria-label={`Menu ayat ${ayat.nomorAyat}`}
                      aria-haspopup="menu"
                      aria-expanded={openMenuAyat === ayat.nomorAyat}
                      className="inline-flex items-center justify-center w-9 h-9 rounded-full text-[#575047] dark:text-[#A8A298] hover:text-[#1C1917] dark:hover:text-[#EFECE6] hover:bg-black/5 dark:hover:bg-white/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B4423]"
                    >
                      <MoreVertical className="w-4 h-4" />
                    </button>

                    {openMenuAyat === ayat.nomorAyat && (
                      <div
                        role="menu"
                        aria-label={`Pilihan untuk Ayat ${ayat.nomorAyat}`}
                        className="absolute left-0 mt-1 w-48 rounded-2xl ios-glass-bar border py-1.5 z-30"
                      >
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            onPlayAyatAudio(surah, ayat);
                            setOpenMenuAyat(null);
                          }}
                          className="w-full flex items-center gap-2.5 px-3.5 py-2.5 min-h-[40px] text-left text-sm font-medium text-[#1C1917] dark:text-[#EFECE6] hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
                        >
                          {isThisAyatPlaying ? (
                            <Pause className="w-4 h-4 text-[#6B4423] dark:text-emerald-300 shrink-0" />
                          ) : (
                            <Play className="w-4 h-4 text-[#6B4423] dark:text-emerald-300 shrink-0" />
                          )}
                          <span>{isThisAyatPlaying ? 'Jeda Audio' : 'Putar Audio'}</span>
                        </button>

                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            onToggleBookmark(surah, ayat);
                            onSetLastRead(surah, ayat.nomorAyat);
                            setOpenMenuAyat(null);
                          }}
                          className="w-full flex items-center gap-2.5 px-3.5 py-2.5 min-h-[40px] text-left text-sm font-medium text-[#1C1917] dark:text-[#EFECE6] hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
                        >
                          <Bookmark
                            className={`w-4 h-4 text-[#855E2A] dark:text-amber-400 shrink-0 ${
                              isBookmarked ? 'fill-current' : ''
                            }`}
                          />
                          <span>{isBookmarked ? 'Hapus Penanda' : 'Tandai Ayat'}</span>
                        </button>

                        {prefs.enableTafsir && (
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              handleToggleTafsir(ayat.nomorAyat);
                              setOpenMenuAyat(null);
                            }}
                            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 min-h-[40px] text-left text-sm font-medium text-[#1C1917] dark:text-[#EFECE6] hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
                          >
                            <BookOpenText className="w-4 h-4 text-[#6B4423] dark:text-emerald-300 shrink-0" />
                            <span>{isTafsirOpen ? 'Tutup Tafsir' : 'Lihat Tafsir'}</span>
                          </button>
                        )}

                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            handleCopyAyat(surah, ayat);
                            setOpenMenuAyat(null);
                          }}
                          className="w-full flex items-center gap-2.5 px-3.5 py-2.5 min-h-[40px] text-left text-sm font-medium text-[#1C1917] dark:text-[#EFECE6] hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
                        >
                          <Copy className="w-4 h-4 text-[#575047] dark:text-[#A8A298] shrink-0" />
                          <span>Salin Ayat</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Layer 1: Teks Arab (dengan warna Tajwid jika diaktifkan) */}
                  <p
                    lang="ar"
                    dir="rtl"
                    style={{ fontSize: `${prefs.arabicFontSize}px` }}
                    className="flex-1 min-w-0 font-arabic text-right text-[#1C1917] dark:text-[#F5F2EB] leading-[2.25]"
                  >
                    <TajwidText text={ayat.teksArab} enabled={prefs.enableTajwid} />{' '}
                    <span
                      aria-label={`Ayat ${ayat.nomorAyat}`}
                      className="inline-block text-[#855E2A] dark:text-amber-400 select-none text-[0.82em] mx-1"
                    >
                      ﴿{toArabicIndic(ayat.nomorAyat)}﴾
                    </span>
                  </p>
                </div>

                {(isBookmarked || isThisAyatPlaying || isLastRead || copiedAyat === ayat.nomorAyat) && (
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] leading-tight">
                    {isBookmarked && (
                      <span className="inline-flex items-center gap-1 font-medium text-[#855E2A] dark:text-amber-400">
                        <Bookmark className="w-3 h-3 fill-current" />
                        Ditandai
                      </span>
                    )}
                    {isThisAyatPlaying && (
                      <span className="font-medium text-[#6B4423] dark:text-emerald-300">
                        Sedang diputar
                      </span>
                    )}
                    {isLastRead && (
                      <span className="font-medium text-[#855E2A] dark:text-amber-400">
                        Terakhir Dibaca
                      </span>
                    )}
                    {copiedAyat === ayat.nomorAyat && (
                      <span className="inline-flex items-center gap-1 font-medium text-[#6B4423] dark:text-emerald-400">
                        <Check className="w-3 h-3" />
                        Tersalin
                      </span>
                    )}
                  </div>
                )}

                {/* Layer 2: Transliterasi Latin */}
                {prefs.showLatin && (
                  <p className="mt-3 sm:mt-4 mb-2 max-w-3xl text-sm sm:text-[15px] italic text-[#6B4423] dark:text-emerald-300 leading-relaxed">
                    {ayat.teksLatin.trim()}
                  </p>
                )}

                {/* Layer 3: Terjemahan Bahasa Indonesia */}
                {prefs.showTranslation && (
                  <p
                    className={`max-w-3xl text-[15px] sm:text-base text-[#1C1917] dark:text-[#EFECE6] leading-[1.7] ${
                      prefs.showLatin ? '' : 'mt-3 sm:mt-4'
                    }`}
                  >
                    {ayat.teksIndonesia.trim()}
                  </p>
                )}
              </div>

              {/* Layer 4: Collapsible Per-Ayat Tafsir Dropdown (toggled via 3-dot menu) */}
              {prefs.enableTafsir && isTafsirOpen && (
                <div
                  data-tafsir-panel
                  className="mt-6 rounded-xl bg-[#E7DFCF]/55 dark:bg-white/[0.04] border border-[#D6CEBE]/70 dark:border-white/10 px-4 py-4 sm:px-6 sm:py-5 space-y-4"
                >
                  {/* Tafsir Header + Tabs */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#D6CEBE]/60 dark:border-white/10">
                    <div className="flex flex-wrap items-center gap-3 min-w-0">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1C1917] dark:text-[#EFECE6] whitespace-nowrap">
                        <BookOpenText className="w-3.5 h-3.5 text-[#6B4423] dark:text-emerald-300 shrink-0" />
                        Tafsir Ayat {ayat.nomorAyat}
                      </span>

                      <div
                        role="tablist"
                        aria-label={`Pilih jenis tafsir ayat ${ayat.nomorAyat}`}
                        className="inline-flex items-center p-0.5 rounded-lg bg-[#DED5C4]/75 dark:bg-white/10"
                      >
                        <button
                          type="button"
                          role="tab"
                          aria-selected={activeTab === 'wajiz'}
                          onClick={() => handleSelectAyatTafsirTab(ayat.nomorAyat, 'wajiz')}
                          className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                            activeTab === 'wajiz'
                              ? 'bg-[#F8F4EC] dark:bg-white/15 text-[#1C1917] dark:text-[#EFECE6] shadow-xs'
                              : 'text-[#575047] dark:text-[#9C968B] hover:text-[#1C1917] dark:hover:text-[#EFECE6]'
                          }`}
                        >
                          Wajiz
                        </button>
                        <button
                          type="button"
                          role="tab"
                          aria-selected={activeTab === 'tahlili'}
                          onClick={() => handleSelectAyatTafsirTab(ayat.nomorAyat, 'tahlili')}
                          className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                            activeTab === 'tahlili'
                              ? 'bg-[#F8F4EC] dark:bg-white/15 text-[#1C1917] dark:text-[#EFECE6] shadow-xs'
                              : 'text-[#575047] dark:text-[#9C968B] hover:text-[#1C1917] dark:hover:text-[#EFECE6]'
                          }`}
                        >
                          Tahlili
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span className="hidden sm:inline text-xs text-[#6B6257] dark:text-[#9C968B]">
                        {activeTab === 'wajiz' ? 'Tafsir Ringkas' : 'Tafsir Lengkap'}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleToggleTafsir(ayat.nomorAyat)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#6B4423] dark:text-emerald-300 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B4423] rounded"
                      >
                        <span>Tutup</span>
                        <ChevronUp className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {tafsirParagraphs.length > 0 ? (
                    <div className="space-y-4 text-[14.5px] sm:text-[15.5px] text-[#24201C] dark:text-[#E2DDD3] leading-[1.9] max-w-prose">
                      {tafsirParagraphs.map((paragraph, pIdx) => (
                        <p key={pIdx}>{paragraph}</p>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-[#6B6257] dark:text-[#9C968B]">
                      {activeTab === 'wajiz'
                        ? 'Tafsir Wajiz untuk ayat ini sedang tidak tersedia. Silakan beralih ke tab Tahlili.'
                        : 'Tafsir untuk ayat ini belum tersedia.'}
                    </p>
                  )}
                </div>
              )}
            </article>
          );
        })}
      </div>
      </div>
    </>
  );
});

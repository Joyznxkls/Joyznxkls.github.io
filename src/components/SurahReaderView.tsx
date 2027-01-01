import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState, type TouchEvent } from 'react';
import {
  AlertCircle,
  Bookmark,
  BookOpenText,
  Check,
  ChevronUp,
  Copy,
  MoreVertical,
  Play,
  RotateCcw,
  X,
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
  SurahRef,
  TafsirType,
} from '../types/quran';
import type { ActiveAudioTrack } from './AudioPlayerBar';

const SLIDE_EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
const PREVIEW_AYAT_LIMIT = 10;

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

const SurahPreviewSheet = memo(function SurahPreviewSheet({
  neighbor,
  detail,
  prefs,
}: {
  neighbor: SurahRef;
  detail: SurahDetail | null;
  prefs: ReadingPreferences;
}) {
  const previewAyat = detail ? detail.ayat.slice(0, PREVIEW_AYAT_LIMIT) : [];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
      <section className="px-2 pt-3 pb-1 sm:pt-5 sm:pb-2 text-center">
        <p
          aria-label={neighbor.nama}
          dir="ltr"
          className="font-surah-name text-[52px] sm:text-[64px] text-[#6B4423] dark:text-emerald-300 leading-[1.2] select-none"
        >
          {String(neighbor.nomor).padStart(3, '0')}
        </p>
        <h2 className="mt-1.5 text-xl sm:text-2xl font-bold text-[#1C1917] dark:text-[#F5F2EB] tracking-tight text-balance">
          {neighbor.namaLatin}
        </h2>
        <div className="mt-1.5 text-[11px] sm:text-xs text-[#6B6257] dark:text-[#9C968B] flex items-center justify-center flex-wrap gap-x-1.5 gap-y-1 tabular-nums">
          {detail ? (
            <>
              <span className="font-medium text-[#4A443C] dark:text-[#C8C2B8]">{detail.arti}</span>
              <span aria-hidden="true">·</span>
              <span>{detail.tempatTurun}</span>
              <span aria-hidden="true">·</span>
            </>
          ) : null}
          <span>{neighbor.jumlahAyat} Ayat</span>
        </div>
      </section>

      {neighbor.nomor !== 1 && neighbor.nomor !== 9 && (
        <div className="px-4 pt-2 pb-5 sm:pt-3 sm:pb-6 text-center space-y-2">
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

      {previewAyat.length > 0 ? (
        <div className="divide-y divide-[#D6CEBE]/80 dark:divide-white/10 border-y border-[#D6CEBE]/80 dark:border-white/10">
          {previewAyat.map((ayat) => (
            <div key={ayat.nomorAyat} className="py-5 sm:py-6 px-1 sm:px-3">
              <div className="flex items-start justify-between gap-2 sm:gap-4">
                <div className="w-9 h-9 -ml-2 mt-1 shrink-0 flex items-center justify-center text-[#575047]/60 dark:text-[#A8A298]/60">
                  <MoreVertical className="w-4 h-4" />
                </div>
                <p
                  lang="ar"
                  dir="rtl"
                  style={{ fontSize: `${prefs.arabicFontSize}px` }}
                  className="flex-1 min-w-0 font-arabic text-right text-[#1C1917] dark:text-[#F5F2EB] leading-[2.25]"
                >
                  <TajwidText text={ayat.teksArab} enabled={prefs.enableTajwid} />{' '}
                  <span className="inline-block text-[#855E2A] dark:text-amber-400 select-none text-[0.82em] mx-1">
                    ﴿{toArabicIndic(ayat.nomorAyat)}﴾
                  </span>
                </p>
              </div>
              {prefs.showLatin && (
                <p className="mt-3 sm:mt-4 mb-2 max-w-3xl text-sm sm:text-[15px] italic text-[#6B4423] dark:text-emerald-300 leading-relaxed">
                  {ayat.teksLatin.trim()}
                </p>
              )}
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
          ))}
        </div>
      ) : (
        <div className="space-y-4 py-4">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} className="h-28 rounded-2xl bg-[#E4DDD0]/45 dark:bg-white/[0.05]" />
          ))}
        </div>
      )}
    </div>
  );
});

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
  const [switcherVisible, setSwitcherVisible] = useState(true);
  const [nextDetail, setNextDetail] = useState<SurahDetail | null>(() => {
    const nextRef = initialCached?.surah.suratSelanjutnya;
    return nextRef ? getCachedSurahWithTafsir(nextRef.nomor)?.surah ?? null : null;
  });
  const [prevDetail, setPrevDetail] = useState<SurahDetail | null>(() => {
    const prevRef = initialCached?.surah.suratSebelumnya;
    return prevRef ? getCachedSurahWithTafsir(prevRef.nomor)?.surah ?? null : null;
  });

  const ayatRefs = useRef<Record<number, HTMLElement | null>>({});
  const lastScrollYRef = useRef(0);
  const pointerDownPosRef = useRef<{ x: number; y: number } | null>(null);
  const programmaticScrollUntilRef = useRef(0);
  const currentPageRef = useRef<HTMLDivElement | null>(null);
  const nextPanelRef = useRef<HTMLDivElement | null>(null);
  const prevPanelRef = useRef<HTMLDivElement | null>(null);
  const switcherTrackRef = useRef<HTMLDivElement | null>(null);
  const transitionTimerRef = useRef<number | null>(null);
  const isCommittingRef = useRef(false);
  const didSwipeRef = useRef(false);
  const swipeStateRef = useRef<{
    startX: number;
    startY: number;
    startTime: number;
    lastX: number;
    width: number;
    locked: 'none' | 'horizontal' | 'vertical';
  } | null>(null);

  const loadNeighborPreviews = (current: SurahDetail) => {
    const nextRef = current.suratSelanjutnya;
    const prevRef = current.suratSebelumnya;

    if (nextRef) {
      const cachedNext = getCachedSurahWithTafsir(nextRef.nomor);
      if (cachedNext) {
        setNextDetail(cachedNext.surah);
      } else {
        setNextDetail(null);
        prefetchSurahWithTafsir(nextRef.nomor);
        fetchSurahWithTafsir(nextRef.nomor)
          .then((res) => {
            setNextDetail((curr) => (res.surah.nomor === nextRef.nomor ? res.surah : curr));
          })
          .catch(() => {
            // Leave lightweight masthead preview intact
          });
      }
    } else {
      setNextDetail(null);
    }

    if (prevRef) {
      const cachedPrev = getCachedSurahWithTafsir(prevRef.nomor);
      if (cachedPrev) {
        setPrevDetail(cachedPrev.surah);
      } else {
        setPrevDetail(null);
        prefetchSurahWithTafsir(prevRef.nomor);
        fetchSurahWithTafsir(prevRef.nomor)
          .then((res) => {
            setPrevDetail((curr) => (res.surah.nomor === prevRef.nomor ? res.surah : curr));
          })
          .catch(() => {
            // Leave lightweight masthead preview intact
          });
      }
    } else {
      setPrevDetail(null);
    }
  };

  // Escape closes bottom sheet & lock background scroll when bottom sheet is open
  useEffect(() => {
    if (openMenuAyat === null) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpenMenuAyat(null);
      }
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [openMenuAyat]);

  // Hide sticky surah switcher on scroll down, show on scroll up
  useEffect(() => {
    lastScrollYRef.current = window.scrollY;
    setSwitcherVisible(true);
    let ticking = false;

    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        const currentY = window.scrollY;
        const delta = currentY - lastScrollYRef.current;

        if (Date.now() < programmaticScrollUntilRef.current) {
          setSwitcherVisible(true);
        } else if (currentY < 56) {
          setSwitcherVisible(true);
        } else if (delta > 8) {
          setSwitcherVisible(false);
        } else if (delta < -8) {
          setSwitcherVisible(true);
        }

        lastScrollYRef.current = currentY;
        ticking = false;
      });
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [surahNomor]);

  const clearTransitionTimer = () => {
    if (transitionTimerRef.current !== null) {
      window.clearTimeout(transitionTimerRef.current);
      transitionTimerRef.current = null;
    }
  };

  const resetPagerLayersInstant = () => {
    clearTransitionTimer();
    isCommittingRef.current = false;

    const currentEl = currentPageRef.current;
    if (currentEl) {
      currentEl.style.transition = 'none';
      currentEl.style.transform = 'translate3d(0, 0, 0)';
    }
    const nextEl = nextPanelRef.current;
    if (nextEl) {
      nextEl.style.transition = 'none';
      nextEl.style.transform = 'translate3d(-100%, 0, 0)';
      nextEl.style.visibility = 'hidden';
    }
    const prevEl = prevPanelRef.current;
    if (prevEl) {
      prevEl.style.transition = 'none';
      prevEl.style.transform = 'translate3d(100%, 0, 0)';
      prevEl.style.visibility = 'hidden';
    }
    const trackEl = switcherTrackRef.current;
    if (trackEl) {
      trackEl.style.transition = 'none';
      trackEl.style.transform = 'translate3d(0, 0, 0)';
    }
  };

  // Reset pager transform atomically before browser paint whenever active surah swaps
  useLayoutEffect(() => {
    resetPagerLayersInstant();
  }, [surah?.nomor]);

  useEffect(() => {
    return () => clearTransitionTimer();
  }, []);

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
      loadNeighborPreviews(cached.surah);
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
        loadNeighborPreviews(result.surah);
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

  const scrollAyatBelowBars = (el: HTMLElement) => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const headerEl = document.querySelector('header');
    const switcherEl = document.querySelector('[data-surah-switcher]');
    const headerHeight = headerEl ? headerEl.getBoundingClientRect().height : 64;
    const switcherHeight = switcherEl ? switcherEl.getBoundingClientRect().height : 40;
    const topOffset = Math.ceil(headerHeight + switcherHeight + 14);
    const targetTop = Math.max(0, window.scrollY + el.getBoundingClientRect().top - topOffset);

    programmaticScrollUntilRef.current = Date.now() + 800;
    setSwitcherVisible(true);
    window.scrollTo({
      top: targetTop,
      behavior: prefersReduced ? 'auto' : 'smooth',
    });
  };

  // Scroll to requested targetAyat cleanly below floating bars when explicitly navigated
  useEffect(() => {
    if (!loading && surah && targetAyat && targetAyat >= 1) {
      const el = ayatRefs.current[targetAyat];
      if (el) {
        const timer = window.setTimeout(() => {
          scrollAyatBelowBars(el);
        }, 60);
        return () => window.clearTimeout(timer);
      }
    }
  }, [loading, surah, targetAyat, navigationTick]);

  // Auto-scroll to currently playing ayat so it always stays visible below floating header/switcher
  useEffect(() => {
    if (
      !loading &&
      surah &&
      activeTrack &&
      activeTrack.surahNomor === surahNomor &&
      activeTrack.ayatNomor !== null &&
      isAudioPlaying
    ) {
      const el = ayatRefs.current[activeTrack.ayatNomor];
      if (el) {
        const timer = window.setTimeout(() => {
          scrollAyatBelowBars(el);
        }, 80);
        return () => window.clearTimeout(timer);
      }
    }
  }, [loading, surah, activeTrack, surahNomor, isAudioPlaying]);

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

  const syncPanelTopPadding = () => {
    const headerEl = document.querySelector('header');
    const switcherEl = document.querySelector('[data-surah-switcher]');
    const headerHeight = headerEl ? headerEl.getBoundingClientRect().height : 56;
    const switcherHeight =
      switcherVisible && switcherEl ? switcherEl.getBoundingClientRect().height : 0;
    const extraPad = window.innerWidth >= 640 ? 32 : 24;
    const padTop = `${Math.ceil(headerHeight + switcherHeight + extraPad)}px`;
    if (nextPanelRef.current) nextPanelRef.current.style.paddingTop = padTop;
    if (prevPanelRef.current) prevPanelRef.current.style.paddingTop = padTop;
  };

  const applyPagerFrame = (effectiveDx: number, width: number) => {
    const currentEl = currentPageRef.current;
    const nextEl = nextPanelRef.current;
    const prevEl = prevPanelRef.current;
    const trackEl = switcherTrackRef.current;

    if (currentEl) {
      currentEl.style.transition = 'none';
      currentEl.style.transform = `translate3d(${effectiveDx}px, 0, 0)`;
    }
    if (nextEl) {
      nextEl.style.transition = 'none';
      nextEl.style.visibility = effectiveDx > 0 ? 'visible' : 'hidden';
      nextEl.style.transform = `translate3d(${effectiveDx - width}px, 0, 0)`;
    }
    if (prevEl) {
      prevEl.style.transition = 'none';
      prevEl.style.visibility = effectiveDx < 0 ? 'visible' : 'hidden';
      prevEl.style.transform = `translate3d(${effectiveDx + width}px, 0, 0)`;
    }
    if (trackEl) {
      const progress = width > 0 ? effectiveDx / width : 0;
      trackEl.style.transition = 'none';
      trackEl.style.transform = `translate3d(${progress * 33.333}%, 0, 0)`;
    }
  };

  const cancelPagerGlide = (width: number) => {
    clearTransitionTimer();
    const transition = `transform 240ms ${SLIDE_EASE}`;
    if (currentPageRef.current) {
      currentPageRef.current.style.transition = transition;
      currentPageRef.current.style.transform = 'translate3d(0, 0, 0)';
    }
    if (nextPanelRef.current) {
      nextPanelRef.current.style.transition = transition;
      nextPanelRef.current.style.transform = `translate3d(${-width}px, 0, 0)`;
    }
    if (prevPanelRef.current) {
      prevPanelRef.current.style.transition = transition;
      prevPanelRef.current.style.transform = `translate3d(${width}px, 0, 0)`;
    }
    if (switcherTrackRef.current) {
      switcherTrackRef.current.style.transition = transition;
      switcherTrackRef.current.style.transform = 'translate3d(0, 0, 0)';
    }
    transitionTimerRef.current = window.setTimeout(() => {
      if (nextPanelRef.current) nextPanelRef.current.style.visibility = 'hidden';
      if (prevPanelRef.current) prevPanelRef.current.style.visibility = 'hidden';
      transitionTimerRef.current = null;
    }, 250);
  };

  const commitPagerSlide = (direction: 'next' | 'prev', targetNomor: number, width: number) => {
    clearTransitionTimer();
    isCommittingRef.current = true;
    syncPanelTopPadding();

    const targetCurrentX = direction === 'next' ? width : -width;
    const transition = `transform 280ms ${SLIDE_EASE}`;

    if (currentPageRef.current) {
      currentPageRef.current.style.transition = transition;
      currentPageRef.current.style.transform = `translate3d(${targetCurrentX}px, 0, 0)`;
    }
    if (direction === 'next' && nextPanelRef.current) {
      nextPanelRef.current.style.visibility = 'visible';
      nextPanelRef.current.style.transition = transition;
      nextPanelRef.current.style.transform = 'translate3d(0, 0, 0)';
    }
    if (direction === 'prev' && prevPanelRef.current) {
      prevPanelRef.current.style.visibility = 'visible';
      prevPanelRef.current.style.transition = transition;
      prevPanelRef.current.style.transform = 'translate3d(0, 0, 0)';
    }
    if (switcherTrackRef.current) {
      switcherTrackRef.current.style.transition = transition;
      switcherTrackRef.current.style.transform = `translate3d(${direction === 'next' ? 33.333 : -33.333}%, 0, 0)`;
    }

    transitionTimerRef.current = window.setTimeout(() => {
      transitionTimerRef.current = null;
      onSelectSurah(targetNomor);
    }, 275);
  };

  const handleTouchStart = (event: TouchEvent<HTMLDivElement>) => {
    if (!surah || openMenuAyat !== null || isCommittingRef.current || event.touches.length !== 1) {
      swipeStateRef.current = null;
      return;
    }
    const target = event.target as HTMLElement | null;
    if (
      target?.closest(
        'button, a, input, select, textarea, [data-tafsir-panel], [data-ayat-menu], [data-surah-switcher]'
      )
    ) {
      swipeStateRef.current = null;
      return;
    }
    const touch = event.touches[0];
    didSwipeRef.current = false;
    swipeStateRef.current = {
      startX: touch.clientX,
      startY: touch.clientY,
      startTime: Date.now(),
      lastX: touch.clientX,
      width: window.innerWidth,
      locked: 'none',
    };
  };

  const handleTouchMove = (event: TouchEvent<HTMLDivElement>) => {
    const state = swipeStateRef.current;
    if (!state || !surah || isCommittingRef.current || event.touches.length !== 1) return;

    const touch = event.touches[0];
    const dx = touch.clientX - state.startX;
    const dy = touch.clientY - state.startY;
    state.lastX = touch.clientX;

    if (state.locked === 'vertical') return;
    if (state.locked === 'none') {
      if (Math.abs(dy) > 10 && Math.abs(dy) >= Math.abs(dx)) {
        state.locked = 'vertical';
        return;
      }
      if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.25) {
        state.locked = 'horizontal';
        didSwipeRef.current = true;
        syncPanelTopPadding();
      } else {
        return;
      }
    }

    // Mushaf direction: swipe right (dx > 0) pulls in LEFT next surah; swipe left (dx < 0) pulls in RIGHT prev surah
    const hasTarget = dx > 0 ? Boolean(surah.suratSelanjutnya) : Boolean(surah.suratSebelumnya);
    const effectiveDx = hasTarget
      ? Math.max(-state.width, Math.min(state.width, dx))
      : Math.max(-72, Math.min(72, dx * 0.22));

    applyPagerFrame(effectiveDx, state.width);
  };

  const handleTouchEnd = () => {
    const state = swipeStateRef.current;
    swipeStateRef.current = null;
    if (!state || !surah || state.locked !== 'horizontal' || isCommittingRef.current) {
      return;
    }

    const dx = state.lastX - state.startX;
    const elapsed = Math.max(1, Date.now() - state.startTime);
    const velocity = Math.abs(dx) / elapsed;
    const direction: 'next' | 'prev' = dx > 0 ? 'next' : 'prev';
    const neighbor = direction === 'next' ? surah.suratSelanjutnya : surah.suratSebelumnya;

    const shouldNavigate =
      Boolean(neighbor) &&
      (Math.abs(dx) >= state.width * 0.25 || (Math.abs(dx) >= 36 && velocity >= 0.35));

    window.setTimeout(() => {
      didSwipeRef.current = false;
    }, 80);

    if (shouldNavigate && neighbor) {
      commitPagerSlide(direction, neighbor.nomor, state.width);
    } else {
      cancelPagerGlide(state.width);
    }
  };

  const handleSwitchSurahAnimated = (direction: 'next' | 'prev', targetNomor: number) => {
    if (isCommittingRef.current) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      onSelectSurah(targetNomor);
      return;
    }
    const width = window.innerWidth;
    if (direction === 'next' && nextPanelRef.current) {
      nextPanelRef.current.style.transition = 'none';
      nextPanelRef.current.style.transform = `translate3d(${-width}px, 0, 0)`;
    } else if (direction === 'prev' && prevPanelRef.current) {
      prevPanelRef.current.style.transition = 'none';
      prevPanelRef.current.style.transform = `translate3d(${width}px, 0, 0)`;
    }
    // Force reflow once before animated glide on button tap
    void currentPageRef.current?.offsetWidth;
    commitPagerSlide(direction, targetNomor, width);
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

  const activeMenuAyat =
    openMenuAyat !== null ? surah.ayat.find((a) => a.nomorAyat === openMenuAyat) ?? null : null;
  const isActiveMenuBookmarked = activeMenuAyat
    ? bookmarkedIds.has(`${surah.nomor}:${activeMenuAyat.nomorAyat}`)
    : false;
  const isActiveMenuTafsirOpen = activeMenuAyat
    ? Boolean(expandedTafsir[activeMenuAyat.nomorAyat])
    : false;

  return (
    <>
      {/* Slim Auto-Hiding 3-Slot Sliding Surah Switcher (Next · Current · Previous) */}
      <nav
        aria-label="Navigasi surah"
        data-surah-switcher
        className={`sticky top-14 sm:top-16 z-20 ios-glass-bar border-b overflow-hidden transition-[transform,opacity] duration-200 ease-out will-change-transform ${
          switcherVisible
            ? 'translate-y-0 opacity-100'
            : '-translate-y-full opacity-0 pointer-events-none'
        }`}
      >
        <div className="relative max-w-5xl mx-auto h-9 sm:h-10 overflow-hidden">
          {/* Center Active Indicator Underline */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 left-1/2 -translate-x-1/2 w-24 sm:w-28 h-[2px] rounded-full bg-[#6B4423] dark:bg-emerald-400"
          />

          <div
            ref={switcherTrackRef}
            className="h-full flex items-center will-change-transform"
          >
            {/* Left Slot: Surah Setelahnya (Next) */}
            <div className="w-1/3 flex justify-center px-1.5 min-w-0">
              {surah.suratSelanjutnya ? (
                <button
                  type="button"
                  aria-label={`Surah selanjutnya: ${surah.suratSelanjutnya.namaLatin}`}
                  onClick={() =>
                    handleSwitchSurahAnimated(
                      'next',
                      surah.suratSelanjutnya ? surah.suratSelanjutnya.nomor : 1
                    )
                  }
                  className="max-w-full px-2 py-1 text-[11px] sm:text-xs font-medium rounded-lg text-[#6B6257] dark:text-[#9C968B] hover:text-[#1C1917] dark:hover:text-[#EFECE6] hover:bg-black/5 dark:hover:bg-white/10 transition-colors truncate tabular-nums"
                >
                  {surah.suratSelanjutnya.nomor}. {surah.suratSelanjutnya.namaLatin}
                </button>
              ) : (
                <div aria-hidden="true" />
              )}
            </div>

            {/* Center Slot: Surah Aktif (Current) */}
            <div className="w-1/3 flex justify-center px-1.5 min-w-0">
              <span className="max-w-full px-1.5 py-1 text-[11px] sm:text-xs font-bold text-[#6B4423] dark:text-emerald-300 truncate tabular-nums">
                {surah.nomor}. {surah.namaLatin}
              </span>
            </div>

            {/* Right Slot: Surah Sebelumnya (Previous) */}
            <div className="w-1/3 flex justify-center px-1.5 min-w-0">
              {surah.suratSebelumnya ? (
                <button
                  type="button"
                  aria-label={`Surah sebelumnya: ${surah.suratSebelumnya.namaLatin}`}
                  onClick={() =>
                    handleSwitchSurahAnimated(
                      'prev',
                      surah.suratSebelumnya ? surah.suratSebelumnya.nomor : 1
                    )
                  }
                  className="max-w-full px-2 py-1 text-[11px] sm:text-xs font-medium rounded-lg text-[#6B6257] dark:text-[#9C968B] hover:text-[#1C1917] dark:hover:text-[#EFECE6] hover:bg-black/5 dark:hover:bg-white/10 transition-colors truncate tabular-nums"
                >
                  {surah.suratSebelumnya.nomor}. {surah.suratSebelumnya.namaLatin}
                </button>
              ) : (
                <div aria-hidden="true" />
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Side-by-Side Incoming Surah Preview Panels (Offscreen & hidden until dragged/clicked) */}
      <div
        ref={nextPanelRef}
        aria-hidden="true"
        style={{ visibility: 'hidden', transform: 'translate3d(-100%, 0, 0)' }}
        className="fixed inset-x-0 top-0 bottom-0 z-10 overflow-hidden pointer-events-none ios-ambient-reader border-r border-[#D6CEBE]/70 dark:border-white/10 shadow-2xl will-change-transform"
      >
        {surah.suratSelanjutnya && (
          <SurahPreviewSheet
            neighbor={surah.suratSelanjutnya}
            detail={nextDetail}
            prefs={prefs}
          />
        )}
      </div>

      <div
        ref={prevPanelRef}
        aria-hidden="true"
        style={{ visibility: 'hidden', transform: 'translate3d(100%, 0, 0)' }}
        className="fixed inset-x-0 top-0 bottom-0 z-10 overflow-hidden pointer-events-none ios-ambient-reader border-l border-[#D6CEBE]/70 dark:border-white/10 shadow-2xl will-change-transform"
      >
        {surah.suratSebelumnya && (
          <SurahPreviewSheet
            neighbor={surah.suratSebelumnya}
            detail={prevDetail}
            prefs={prefs}
          />
        )}
      </div>

      <div
        ref={currentPageRef}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
        className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 pb-20 space-y-5 will-change-transform"
      >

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
              {/* Verse content (non-selectable; tap verse or 3-dot button to open bottom sheet menu) */}
              <div
                className="no-select-ayat cursor-pointer"
                onPointerDown={(e) => {
                  pointerDownPosRef.current = { x: e.clientX, y: e.clientY };
                }}
                onClick={(e) => {
                  if (didSwipeRef.current) return;
                  const target = e.target as HTMLElement | null;
                  if (target && target.closest('button, a, [data-ayat-menu], [data-tafsir-panel]')) {
                    return;
                  }
                  const start = pointerDownPosRef.current;
                  if (start) {
                    const dx = Math.abs(e.clientX - start.x);
                    const dy = Math.abs(e.clientY - start.y);
                    if (dx > 10 || dy > 10) return;
                  }
                  setOpenMenuAyat(ayat.nomorAyat);
                }}
              >
                {/* Compact Verse Row: Three-Dot Menu (left) + Arabic Text (right) */}
                <div className="flex items-start justify-between gap-2 sm:gap-4">
                  <div className="relative -ml-2 mt-1 shrink-0" data-ayat-menu>
                    <button
                      type="button"
                      onClick={() => setOpenMenuAyat(ayat.nomorAyat)}
                      aria-label={`Menu ayat ${ayat.nomorAyat}`}
                      aria-haspopup="dialog"
                      aria-expanded={openMenuAyat === ayat.nomorAyat}
                      className="inline-flex items-center justify-center w-9 h-9 rounded-full text-[#575047] dark:text-[#A8A298] hover:text-[#1C1917] dark:hover:text-[#EFECE6] hover:bg-black/5 dark:hover:bg-white/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B4423]"
                    >
                      <MoreVertical className="w-4 h-4" />
                    </button>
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

      {/* Compact Bottom Sheet Menu for Selected Ayat */}
      {activeMenuAyat && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/25 dark:bg-black/45 backdrop-blur-[2px] bottom-sheet-backdrop-enter"
          onClick={() => setOpenMenuAyat(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="ayat-sheet-title"
            data-ayat-menu
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-sm rounded-t-[22px] ios-glass-bar border-t sm:border-x shadow-2xl px-3 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] bottom-sheet-enter"
          >
            {/* Slim Grab Handle */}
            <div
              aria-hidden="true"
              className="w-8 h-1 rounded-full bg-[#B5AA98]/75 dark:bg-white/25 mx-auto mb-1.5"
            />

            {/* Compact Sheet Header */}
            <div className="flex items-center justify-between gap-2 px-1.5 pb-1.5 border-b border-[#D6CEBE]/55 dark:border-white/10">
              <h2
                id="ayat-sheet-title"
                className="text-xs sm:text-sm font-semibold text-[#575047] dark:text-[#C8C2B8] tabular-nums truncate"
              >
                QS. {surah.namaLatin} · Ayat {activeMenuAyat.nomorAyat}
              </h2>
              <button
                type="button"
                onClick={() => setOpenMenuAyat(null)}
                aria-label="Tutup menu ayat"
                className="inline-flex items-center justify-center w-7 h-7 rounded-full text-[#575047] dark:text-[#A8A298] hover:text-[#1C1917] dark:hover:text-[#EFECE6] hover:bg-black/5 dark:hover:bg-white/10 transition-colors shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Compact Action Rows */}
            <div className="mt-1 space-y-0.5">
              <button
                type="button"
                onClick={() => {
                  onPlayAyatAudio(surah, activeMenuAyat);
                  setOpenMenuAyat(null);
                }}
                className="w-full flex items-center gap-2.5 px-2.5 py-2 min-h-[40px] sm:min-h-[42px] text-left text-[13.5px] sm:text-sm font-semibold text-[#1C1917] dark:text-[#F5F2EB] hover:bg-black/5 dark:hover:bg-white/10 rounded-xl transition-colors active:scale-[0.99]"
              >
                <Play className="w-4 h-4 text-[#6B4423] dark:text-emerald-300 shrink-0" />
                <span>Jalankan Audio</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onToggleBookmark(surah, activeMenuAyat);
                  onSetLastRead(surah, activeMenuAyat.nomorAyat);
                  setOpenMenuAyat(null);
                }}
                className="w-full flex items-center gap-2.5 px-2.5 py-2 min-h-[40px] sm:min-h-[42px] text-left text-[13.5px] sm:text-sm font-medium text-[#1C1917] dark:text-[#F5F2EB] hover:bg-black/5 dark:hover:bg-white/10 rounded-xl transition-colors active:scale-[0.99]"
              >
                <Bookmark
                  className={`w-4 h-4 text-[#855E2A] dark:text-amber-400 shrink-0 ${
                    isActiveMenuBookmarked ? 'fill-current' : ''
                  }`}
                />
                <span>{isActiveMenuBookmarked ? 'Hapus Penanda' : 'Tandai Ayat'}</span>
              </button>

              {prefs.enableTafsir && (
                <button
                  type="button"
                  onClick={() => {
                    handleToggleTafsir(activeMenuAyat.nomorAyat);
                    setOpenMenuAyat(null);
                  }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 min-h-[40px] sm:min-h-[42px] text-left text-[13.5px] sm:text-sm font-medium text-[#1C1917] dark:text-[#F5F2EB] hover:bg-black/5 dark:hover:bg-white/10 rounded-xl transition-colors active:scale-[0.99]"
                >
                  <BookOpenText className="w-4 h-4 text-[#6B4423] dark:text-emerald-300 shrink-0" />
                  <span>{isActiveMenuTafsirOpen ? 'Tutup Tafsir' : 'Lihat Tafsir'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  handleCopyAyat(surah, activeMenuAyat);
                  setOpenMenuAyat(null);
                }}
                className="w-full flex items-center gap-2.5 px-2.5 py-2 min-h-[40px] sm:min-h-[42px] text-left text-[13.5px] sm:text-sm font-medium text-[#1C1917] dark:text-[#F5F2EB] hover:bg-black/5 dark:hover:bg-white/10 rounded-xl transition-colors active:scale-[0.99]"
              >
                <Copy className="w-4 h-4 text-[#575047] dark:text-[#A8A298] shrink-0" />
                <span>Salin Ayat</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
});

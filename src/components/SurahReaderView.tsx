import {
  memo,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type TouchEvent,
} from 'react';
import {
  AlertCircle,
  Bookmark,
  BookOpenText,
  Check,
  ChevronUp,
  Copy,
  Flag,
  Play,
  RotateCcw,
  Share2,
  X,
} from 'lucide-react';
import {
  cleanDescriptionParagraphs,
  fetchSurahWithTafsir,
  getCachedSurahList,
  getCachedSurahWithTafsir,
  prefetchSurahWithTafsir,
  splitTafsirParagraphs,
  toArabicIndic,
  type VerseMeta,
} from '../services/quranApi';
import { getJuzForVerse, getSurahStartPage } from '../utils/mushafMeta';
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

const SLIDE_DURATION_MS = 260;
const SLIDE_EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
const PREVIEW_AYAT_LIMIT = 4;

interface SurahReaderViewProps {
  surahNomor: number;
  targetAyat: number | null;
  navigationTick: number;
  prefs: ReadingPreferences;
  onBackToCatalog: () => void;
  onSelectSurah: (nomor: number, ayat?: number, options?: { fromPagerSwipe?: boolean }) => void;
  bookmarks: BookmarkItem[];
  onToggleBookmark: (surah: SurahDetail, ayat: AyatItem) => void;
  lastRead: LastReadState | null;
  onSetLastRead: (surah: SurahDetail, ayatNomor: number) => void;
  onClearLastRead: () => void;
  activeTrack: ActiveAudioTrack | null;
  isAudioPlaying: boolean;
  onPlayAyatAudio: (surah: SurahDetail, ayat: AyatItem) => void;
  onActivePageJuzChange?: (info: { page: number; juz: number }) => void;
}

const VerseNumberBadge = memo(function VerseNumberBadge({
  nomor,
  muted = false,
}: {
  nomor: number;
  muted?: boolean;
}) {
  const digits = String(nomor).length;
  return (
    <span
      className={`relative inline-flex items-center justify-center w-8 h-8 shrink-0 select-none ${
        muted
          ? 'text-[#6B4423]/70 dark:text-emerald-300/70'
          : 'text-[#6B4423] dark:text-emerald-300'
      }`}
    >
      <svg
        viewBox="0 0 36 36"
        className="w-full h-full"
        fill="none"
        aria-hidden="true"
      >
        {/* Outer rotated square + inner square (classic 8-point Islamic rub al-hizb ornament) */}
        <rect
          x="7.5"
          y="7.5"
          width="21"
          height="21"
          rx="2.5"
          stroke="currentColor"
          strokeOpacity="0.48"
          strokeWidth="1.25"
        />
        <rect
          x="7.5"
          y="7.5"
          width="21"
          height="21"
          rx="2.5"
          transform="rotate(45 18 18)"
          stroke="currentColor"
          strokeOpacity="0.48"
          strokeWidth="1.25"
        />
        <circle
          cx="18"
          cy="18"
          r="9.8"
          fill="currentColor"
          fillOpacity="0.07"
        />
      </svg>
      <span
        className={`absolute inset-0 flex items-center justify-center font-bold tabular-nums leading-none ${
          digits >= 3 ? 'text-[9.5px]' : 'text-[10.5px]'
        }`}
      >
        {nomor}
      </span>
    </span>
  );
});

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
  const summary = detail ?? getCachedSurahList()?.find((s) => s.nomor === neighbor.nomor) ?? null;
  const hasIntro = Boolean(summary?.deskripsi?.trim());

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-2.5">
      <section className="px-2 pt-0.5 pb-0.5 sm:pt-1 sm:pb-1 text-center">
        <p
          aria-label={neighbor.nama}
          dir="ltr"
          className="font-surah-name text-[46px] sm:text-[56px] text-[#6B4423] dark:text-emerald-300 leading-[1.14] pt-0.5 select-none"
        >
          {String(neighbor.nomor).padStart(3, '0')}
        </p>
        <h2 className="mt-0 text-lg sm:text-xl font-bold text-[#1C1917] dark:text-[#F5F2EB] tracking-tight text-balance leading-tight">
          {neighbor.namaLatin}
        </h2>
        <div className="mt-0.5 min-h-5 text-[11px] sm:text-xs text-[#6B6257] dark:text-[#9C968B] flex items-center justify-center flex-wrap gap-x-1.5 gap-y-0.5 tabular-nums">
          {summary ? (
            <>
              <span className="font-medium text-[#4A443C] dark:text-[#C8C2B8]">{summary.arti}</span>
              <span aria-hidden="true">·</span>
              <span>{summary.tempatTurun}</span>
              <span aria-hidden="true">·</span>
            </>
          ) : null}
          <span>{neighbor.jumlahAyat} Ayat</span>
          {hasIntro && (
            <span className="relative inline-flex items-center ml-0.5">
              <span className="inline-flex items-center justify-center w-5 h-5 rounded-full text-[#787066] dark:text-[#9C968B]">
                <AlertCircle className="w-3.5 h-3.5" />
              </span>
            </span>
          )}
        </div>
      </section>

      {neighbor.nomor !== 1 && neighbor.nomor !== 9 && (
        <div className="px-1 sm:px-4 pt-1 pb-2 sm:pb-2.5 text-center space-y-1">
          <p
            lang="ar"
            dir="rtl"
            className="font-arabic text-2xl sm:text-3xl text-[#1C1917] dark:text-[#EFECE6] leading-[2.15] pt-0.5"
          >
            بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ
          </p>
          {prefs.showLatin && (
            <p className="font-reading text-[11px] min-[375px]:text-[11.5px] sm:text-[12.5px] italic text-[#6B4423] dark:text-emerald-300 whitespace-nowrap">
              Bismillāhir-raḥmānir-raḥīm(i).
            </p>
          )}
          {prefs.showTranslation && (
            <p className="font-reading text-[10px] min-[375px]:text-[10.5px] min-[410px]:text-[11px] sm:text-[12.5px] tracking-[-0.01em] sm:tracking-normal text-[#6B6257] dark:text-[#9C968B] whitespace-nowrap">
              Dengan nama Allah Yang Maha Pengasih lagi Maha Penyayang.
            </p>
          )}
        </div>
      )}

      {previewAyat.length > 0 ? (
        <div className="divide-y divide-[#D6CEBE]/80 dark:divide-white/10 border-y border-[#D6CEBE]/80 dark:border-white/10">
          {previewAyat.map((ayat) => (
            <div key={ayat.nomorAyat} className="pt-3 pb-2.5 sm:pt-3.5 sm:pb-3 px-1 sm:px-3">
              <div className="flex items-start justify-between gap-2.5 sm:gap-3.5">
                <div className="mt-2.5 sm:mt-3 shrink-0">
                  <VerseNumberBadge nomor={ayat.nomorAyat} muted />
                </div>
                <p
                  lang="ar"
                  dir="rtl"
                  style={{ fontSize: `${prefs.arabicFontSize}px` }}
                  className="flex-1 min-w-0 font-arabic text-right text-[#1C1917] dark:text-[#F5F2EB] leading-[2.35] pt-1 pb-0.5"
                >
                  <TajwidText text={ayat.teksArab} enabled={prefs.enableTajwid} />{' '}
                  <span className="inline-block text-[#855E2A] dark:text-amber-400 select-none text-[0.82em] mx-1">
                    ﴿{toArabicIndic(ayat.nomorAyat)}﴾
                  </span>
                </p>
              </div>
              {prefs.showLatin && (
                <p className="font-reading mt-0.5 mb-0.5 max-w-3xl text-[14.5px] sm:text-[15.5px] italic text-[#6B4423] dark:text-emerald-300/95 leading-[1.52]">
                  {ayat.teksLatin.trim()}
                </p>
              )}
              {prefs.showTranslation && (
                <p
                  className={`font-reading max-w-3xl text-[15px] sm:text-[16px] text-[#1C1917] dark:text-[#E2DED5] leading-[1.56] ${
                    prefs.showLatin ? '' : 'mt-0.5'
                  }`}
                >
                  {ayat.teksIndonesia.trim()}
                </p>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-3 py-2">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} className="h-24 rounded-2xl bg-[#E4DDD0]/45 dark:bg-white/[0.05]" />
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
  onClearLastRead,
  activeTrack,
  isAudioPlaying,
  onPlayAyatAudio,
  onActivePageJuzChange,
}: SurahReaderViewProps) {
  const initialCached = getCachedSurahWithTafsir(surahNomor);
  const [surah, setSurah] = useState<SurahDetail | null>(() => initialCached?.surah ?? null);
  const [tafsirTahliliMap, setTafsirTahliliMap] = useState<Record<number, string>>(
    () => initialCached?.tafsirTahliliMap ?? {}
  );
  const [tafsirWajizMap, setTafsirWajizMap] = useState<Record<number, string>>(
    () => initialCached?.tafsirWajizMap ?? {}
  );
  const [metaMap, setMetaMap] = useState<Record<number, VerseMeta>>(
    () => initialCached?.metaMap ?? {}
  );
  const [loading, setLoading] = useState<boolean>(() => !initialCached);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const [showIntro, setShowIntro] = useState(false);
  const [expandedTafsir, setExpandedTafsir] = useState<Record<number, boolean>>({});
  const [ayatTafsirTab, setAyatTafsirTab] = useState<Record<number, TafsirType>>({});
  const [statusBadge, setStatusBadge] = useState<{ ayat: number; label: string } | null>(null);
  const [openMenuAyat, setOpenMenuAyat] = useState<number | null>(null);
  const [nextDetail, setNextDetail] = useState<SurahDetail | null>(() => {
    const nextRef = initialCached?.surah.suratSelanjutnya;
    return nextRef ? getCachedSurahWithTafsir(nextRef.nomor)?.surah ?? null : null;
  });
  const [prevDetail, setPrevDetail] = useState<SurahDetail | null>(() => {
    const prevRef = initialCached?.surah.suratSebelumnya;
    return prevRef ? getCachedSurahWithTafsir(prevRef.nomor)?.surah ?? null : null;
  });

  const ayatRefs = useRef<Record<number, HTMLElement | null>>({});
  const tafsirRefs = useRef<Record<number, HTMLDivElement | null>>({});
  const pendingTafsirScrollRef = useRef<number | null>(null);
  const lastReportedPageJuzRef = useRef<string>('');
  const pointerDownPosRef = useRef<{ x: number; y: number } | null>(null);
  const currentPageRef = useRef<HTMLDivElement | null>(null);
  const nextPanelRef = useRef<HTMLDivElement | null>(null);
  const prevPanelRef = useRef<HTMLDivElement | null>(null);
  const switcherTrackRef = useRef<HTMLDivElement | null>(null);
  const transitionTimerRef = useRef<number | null>(null);
  const rafMoveRef = useRef<number | null>(null);
  const pendingDxRef = useRef<number | null>(null);
  const isCommittingRef = useRef(false);
  const isPagerSwapRef = useRef(false);
  const isHoldingCoverRef = useRef(false);
  const coverHideRafRef = useRef<number | null>(null);
  const coverHideRaf2Ref = useRef<number | null>(null);
  const lastCommittedSurahRef = useRef<number | null>(initialCached?.surah.nomor ?? null);
  const didSwipeRef = useRef(false);
  const sheetPanelRef = useRef<HTMLDivElement | null>(null);
  const sheetBackdropRef = useRef<HTMLDivElement | null>(null);
  const sheetCloseTimerRef = useRef<number | null>(null);
  const sheetClosingRef = useRef(false);
  const sheetDidDragRef = useRef(false);
  const sheetDragRef = useRef<{
    pointerId: number;
    startY: number;
    startTime: number;
    lastY: number;
    height: number;
    dragged: boolean;
  } | null>(null);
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

  const clearSheetCloseTimer = () => {
    if (sheetCloseTimerRef.current !== null) {
      window.clearTimeout(sheetCloseTimerRef.current);
      sheetCloseTimerRef.current = null;
    }
  };

  const dismissBottomSheetSmooth = () => {
    if (sheetClosingRef.current) return;
    sheetClosingRef.current = true;
    clearSheetCloseTimer();

    const panel = sheetPanelRef.current;
    const backdrop = sheetBackdropRef.current;
    if (panel) {
      panel.style.animation = 'none';
      panel.style.transition = `transform 220ms ${SLIDE_EASE}`;
      panel.style.transform = 'translate3d(0, 100%, 0)';
    }
    if (backdrop) {
      backdrop.style.animation = 'none';
      backdrop.style.transition = 'opacity 200ms ease-out';
      backdrop.style.opacity = '0';
    }

    sheetCloseTimerRef.current = window.setTimeout(() => {
      sheetCloseTimerRef.current = null;
      sheetClosingRef.current = false;
      setOpenMenuAyat(null);
    }, 225);
  };

  const handleSheetPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (sheetClosingRef.current) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    const target = event.target as HTMLElement | null;
    if (target?.closest('[data-sheet-close]')) return;

    sheetDidDragRef.current = false;
    sheetDragRef.current = {
      pointerId: event.pointerId,
      startY: event.clientY,
      startTime: Date.now(),
      lastY: event.clientY,
      height: sheetPanelRef.current?.getBoundingClientRect().height ?? 240,
      dragged: false,
    };
  };

  const handleSheetPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = sheetDragRef.current;
    if (!drag || drag.pointerId !== event.pointerId || sheetClosingRef.current) return;

    const dy = event.clientY - drag.startY;
    drag.lastY = event.clientY;

    if (!drag.dragged) {
      if (Math.abs(dy) < 6) return;
      drag.dragged = true;
      sheetDidDragRef.current = true;
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        // Pointer capture unavailable
      }
      if (sheetPanelRef.current) sheetPanelRef.current.style.animation = 'none';
      if (sheetBackdropRef.current) sheetBackdropRef.current.style.animation = 'none';
    }

    const offset = dy >= 0 ? dy : Math.max(-18, dy * 0.16);
    const panel = sheetPanelRef.current;
    const backdrop = sheetBackdropRef.current;
    if (panel) {
      panel.style.transition = 'none';
      panel.style.transform = `translate3d(0, ${offset}px, 0)`;
    }
    if (backdrop) {
      backdrop.style.transition = 'none';
      const progress = Math.max(0, Math.min(1, offset / Math.max(150, drag.height)));
      backdrop.style.opacity = String(1 - progress);
    }
  };

  const handleSheetPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = sheetDragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    sheetDragRef.current = null;

    if (!drag.dragged) return;
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      // Ignore if not captured
    }

    const dy = drag.lastY - drag.startY;
    const elapsed = Math.max(1, Date.now() - drag.startTime);
    const velocity = dy / elapsed;
    const shouldClose = dy >= Math.max(60, drag.height * 0.28) || (dy >= 28 && velocity >= 0.35);

    window.setTimeout(() => {
      sheetDidDragRef.current = false;
    }, 60);

    if (shouldClose) {
      dismissBottomSheetSmooth();
    } else {
      if (sheetPanelRef.current) {
        sheetPanelRef.current.style.transition = `transform 220ms ${SLIDE_EASE}`;
        sheetPanelRef.current.style.transform = 'translate3d(0, 0, 0)';
      }
      if (sheetBackdropRef.current) {
        sheetBackdropRef.current.style.transition = 'opacity 200ms ease-out';
        sheetBackdropRef.current.style.opacity = '1';
      }
    }
  };

  // Escape closes bottom sheet & lock background scroll when bottom sheet is open
  useEffect(() => {
    if (openMenuAyat === null) {
      sheetClosingRef.current = false;
      sheetDragRef.current = null;
      clearSheetCloseTimer();
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        dismissBottomSheetSmooth();
      }
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      clearSheetCloseTimer();
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [openMenuAyat]);

  // Keep Hal/Juz indicator in unified TopBar synced with visible verse on scroll
  useEffect(() => {
    if (!surah || !onActivePageJuzChange) return;

    const reportForAyat = (ayatNum: number) => {
      const liveMeta = metaMap[ayatNum];
      const page = liveMeta?.page ?? getSurahStartPage(surah.nomor);
      const juz = liveMeta?.juz ?? getJuzForVerse(surah.nomor, ayatNum);
      const key = `${page}:${juz}`;
      if (lastReportedPageJuzRef.current !== key) {
        lastReportedPageJuzRef.current = key;
        onActivePageJuzChange({ page, juz });
      }
    };

    reportForAyat(1);

    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        ticking = false;
        const headerEl = document.querySelector('header');
        const switcherEl = document.querySelector('[data-surah-switcher]');
        const threshold =
          (switcherEl?.getBoundingClientRect().bottom ??
            headerEl?.getBoundingClientRect().bottom ??
            84) + 28;

        let chosen = 1;
        for (const a of surah.ayat) {
          const el = ayatRefs.current[a.nomorAyat];
          if (!el) continue;
          const rect = el.getBoundingClientRect();
          if (rect.bottom > threshold) {
            chosen = a.nomorAyat;
            break;
          }
          chosen = a.nomorAyat;
        }
        reportForAyat(chosen);
      });
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [surah, metaMap, onActivePageJuzChange]);

  const clearCoverHandoff = () => {
    if (coverHideRafRef.current !== null) {
      window.cancelAnimationFrame(coverHideRafRef.current);
      coverHideRafRef.current = null;
    }
    if (coverHideRaf2Ref.current !== null) {
      window.cancelAnimationFrame(coverHideRaf2Ref.current);
      coverHideRaf2Ref.current = null;
    }
  };

  const clearTransitionTimer = () => {
    if (transitionTimerRef.current !== null) {
      window.clearTimeout(transitionTimerRef.current);
      transitionTimerRef.current = null;
    }
    if (rafMoveRef.current !== null) {
      window.cancelAnimationFrame(rafMoveRef.current);
      rafMoveRef.current = null;
    }
    clearCoverHandoff();
    pendingDxRef.current = null;
  };

  const setLayersWillChange = (active: boolean) => {
    const value = active ? 'transform' : 'auto';
    if (currentPageRef.current) currentPageRef.current.style.willChange = value;
    if (nextPanelRef.current) nextPanelRef.current.style.willChange = value;
    if (prevPanelRef.current) prevPanelRef.current.style.willChange = value;
    if (switcherTrackRef.current) switcherTrackRef.current.style.willChange = value;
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
    setLayersWillChange(false);
  };

  // Reset pager layers & scroll position atomically behind the opaque overlay curtain on surah swap
  useLayoutEffect(() => {
    if (isPagerSwapRef.current) {
      isPagerSwapRef.current = false;
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });

      if (isHoldingCoverRef.current) {
        // Keep the incoming opaque panel covering the viewport while currentPageRef resets to scrollY=0 behind it
        const currentEl = currentPageRef.current;
        if (currentEl) {
          currentEl.style.transition = 'none';
          currentEl.style.transform = 'translate3d(0, 0, 0)';
        }
        clearCoverHandoff();
        coverHideRafRef.current = window.requestAnimationFrame(() => {
          coverHideRafRef.current = null;
          if (window.scrollY > 0) {
            window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
          }
          coverHideRaf2Ref.current = window.requestAnimationFrame(() => {
            coverHideRaf2Ref.current = null;
            isHoldingCoverRef.current = false;
            resetPagerLayersInstant();
          });
        });
        return;
      }
    }
    resetPagerLayersInstant();
  }, [surah?.nomor]);

  useEffect(() => {
    return () => clearTransitionTimer();
  }, []);

  useEffect(() => {
    let cancelled = false;

    // Skip redundant state churn when commitPagerSlide already swapped synchronously
    if (lastCommittedSurahRef.current === surahNomor && surah?.nomor === surahNomor) {
      loadNeighborPreviews(surah);
      return;
    }

    const cached = getCachedSurahWithTafsir(surahNomor);
    setOpenMenuAyat(null);

    if (cached) {
      lastCommittedSurahRef.current = cached.surah.nomor;
      setSurah(cached.surah);
      setTafsirTahliliMap(cached.tafsirTahliliMap);
      setTafsirWajizMap(cached.tafsirWajizMap);
      setMetaMap(cached.metaMap);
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
        lastCommittedSurahRef.current = result.surah.nomor;
        setSurah(result.surah);
        setTafsirTahliliMap(result.tafsirTahliliMap);
        setTafsirWajizMap(result.tafsirWajizMap);
        setMetaMap(result.metaMap);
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
    const barBottom =
      switcherEl?.getBoundingClientRect().bottom ??
      headerEl?.getBoundingClientRect().bottom ??
      84;
    const topOffset = Math.ceil(barBottom + 10);
    const targetTop = Math.max(0, window.scrollY + el.getBoundingClientRect().top - topOffset);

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

  // Auto-scroll smoothly to a newly opened tafsir panel once the bottom sheet unlocks body scroll
  useEffect(() => {
    const targetAyatNomor = pendingTafsirScrollRef.current;
    if (targetAyatNomor === null) return;
    if (!expandedTafsir[targetAyatNomor]) {
      pendingTafsirScrollRef.current = null;
      return;
    }
    if (loading || !surah || openMenuAyat !== null) return;

    const panelEl = tafsirRefs.current[targetAyatNomor];
    if (!panelEl) return;

    pendingTafsirScrollRef.current = null;
    const timer = window.setTimeout(() => {
      scrollAyatBelowBars(panelEl);
    }, 40);
    return () => window.clearTimeout(timer);
  }, [expandedTafsir, openMenuAyat, loading, surah]);

  const handleToggleTafsir = (ayatNomor: number) => {
    const willOpen = !expandedTafsir[ayatNomor];
    if (willOpen) {
      pendingTafsirScrollRef.current = ayatNomor;
    } else if (pendingTafsirScrollRef.current === ayatNomor) {
      pendingTafsirScrollRef.current = null;
    }
    setExpandedTafsir((prev) => ({
      ...prev,
      [ayatNomor]: willOpen,
    }));
  };

  const handleSelectAyatTafsirTab = (ayatNomor: number, tab: TafsirType) => {
    setAyatTafsirTab((prev) => ({
      ...prev,
      [ayatNomor]: tab,
    }));
  };

  const flashStatusBadge = (ayatNomor: number, label: string) => {
    setStatusBadge({ ayat: ayatNomor, label });
    window.setTimeout(() => {
      setStatusBadge((curr) => (curr?.ayat === ayatNomor && curr.label === label ? null : curr));
    }, 1800);
  };

  const formatAyatShareText = (currentSurah: SurahDetail, ayat: AyatItem) =>
    `${ayat.teksArab}\n\n${ayat.teksLatin.trim()}\n\n"${ayat.teksIndonesia.trim()}"\n(QS. ${currentSurah.namaLatin} : ${ayat.nomorAyat})`;

  const handleCopyAyat = async (currentSurah: SurahDetail, ayat: AyatItem) => {
    const formatted = formatAyatShareText(currentSurah, ayat);
    try {
      await navigator.clipboard.writeText(formatted);
      flashStatusBadge(ayat.nomorAyat, 'Tersalin');
    } catch {
      // Clipboard API unavailable in restricted contexts
    }
  };

  const handleShareAyat = async (currentSurah: SurahDetail, ayat: AyatItem) => {
    const shareText = `${formatAyatShareText(currentSurah, ayat)}\n— AL-Quran Tenda Berbagi Kasih`;
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: `QS. ${currentSurah.namaLatin} Ayat ${ayat.nomorAyat}`,
          text: shareText,
        });
        flashStatusBadge(ayat.nomorAyat, 'Dibagikan');
        return;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(shareText);
      flashStatusBadge(ayat.nomorAyat, 'Tersalin untuk dibagikan');
    } catch {
      // Ignore unavailable clipboard
    }
  };

  const syncPanelTopPadding = () => {
    const headerEl = document.querySelector('header');
    const switcherEl = document.querySelector('[data-surah-switcher]');
    const barBottom =
      switcherEl?.getBoundingClientRect().bottom ??
      headerEl?.getBoundingClientRect().bottom ??
      80;
    const extraPad = window.innerWidth >= 640 ? 12 : 8;
    const padTop = `${barBottom + extraPad}px`;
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
      trackEl.style.transform = `translate3d(${progress * 20}%, 0, 0)`;
    }
  };

  const cancelPagerGlide = (width: number) => {
    clearTransitionTimer();
    const transition = `transform ${SLIDE_DURATION_MS - 30}ms ${SLIDE_EASE}`;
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
      setLayersWillChange(false);
      transitionTimerRef.current = null;
    }, SLIDE_DURATION_MS - 10);
  };

  const commitPagerSlide = (direction: 'next' | 'prev', targetNomor: number, width: number) => {
    clearTransitionTimer();
    isCommittingRef.current = true;
    setLayersWillChange(true);
    syncPanelTopPadding();

    const targetCurrentX = direction === 'next' ? width : -width;
    const transition = `transform ${SLIDE_DURATION_MS}ms ${SLIDE_EASE}`;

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
      switcherTrackRef.current.style.transform = `translate3d(${direction === 'next' ? 20 : -20}%, 0, 0)`;
    }

    // Wait until glide fully completes and the incoming panel covers 100% of the screen,
    // then swap surah + scroll to top BEHIND the opaque curtain before hiding it.
    transitionTimerRef.current = window.setTimeout(() => {
      transitionTimerRef.current = null;
      const nextBundle = getCachedSurahWithTafsir(targetNomor);
      isPagerSwapRef.current = true;
      isHoldingCoverRef.current = Boolean(nextBundle);

      if (nextBundle) {
        lastCommittedSurahRef.current = nextBundle.surah.nomor;
        setSurah(nextBundle.surah);
        setTafsirTahliliMap(nextBundle.tafsirTahliliMap);
        setTafsirWajizMap(nextBundle.tafsirWajizMap);
        setMetaMap(nextBundle.metaMap);
        setLoading(false);
        setError(null);
        setShowIntro(false);
        setExpandedTafsir({});
        setAyatTafsirTab({});
        setOpenMenuAyat(null);
        const nRef = nextBundle.surah.suratSelanjutnya;
        const pRef = nextBundle.surah.suratSebelumnya;
        setNextDetail(nRef ? getCachedSurahWithTafsir(nRef.nomor)?.surah ?? null : null);
        setPrevDetail(pRef ? getCachedSurahWithTafsir(pRef.nomor)?.surah ?? null : null);
      }
      onSelectSurah(targetNomor, undefined, { fromPagerSwipe: true });
    }, SLIDE_DURATION_MS + 24);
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
        setLayersWillChange(true);
        syncPanelTopPadding();
      } else {
        return;
      }
    }

    // Mushaf direction: swipe right (dx > 0) pulls in LEFT next surah; swipe left (dx < 0) pulls in RIGHT prev surah
    const hasTarget = dx > 0 ? Boolean(surah.suratSelanjutnya) : Boolean(surah.suratSebelumnya);
    pendingDxRef.current = hasTarget
      ? Math.max(-state.width, Math.min(state.width, dx))
      : Math.max(-64, Math.min(64, dx * 0.22));

    if (rafMoveRef.current === null) {
      rafMoveRef.current = window.requestAnimationFrame(() => {
        rafMoveRef.current = null;
        if (pendingDxRef.current !== null) {
          applyPagerFrame(pendingDxRef.current, state.width);
        }
      });
    }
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
  const isActiveMenuLastRead = activeMenuAyat
    ? lastRead?.surahNomor === surah.nomor && lastRead?.ayatNomor === activeMenuAyat.nomorAyat
    : false;
  const isActiveMenuTafsirOpen = activeMenuAyat
    ? Boolean(expandedTafsir[activeMenuAyat.nomorAyat])
    : false;

  const cachedList = getCachedSurahList();
  const findSurahLabel = (nomor: number) => {
    const item = cachedList?.find((s) => s.nomor === nomor);
    return item ? `${item.nomor}. ${item.namaLatin}` : null;
  };
  const next2Label = surah.nomor + 2 <= 114 ? findSurahLabel(surah.nomor + 2) : null;
  const prev2Label = surah.nomor - 2 >= 1 ? findSurahLabel(surah.nomor - 2) : null;

  return (
    <>
      {/* Persistent Slim 5-Slot Sliding Surah Ribbon seamlessly fused beneath TopBar */}
      <nav
        aria-label="Navigasi surah"
        data-surah-switcher
        className="sticky top-12 sm:top-[52px] z-20 ios-glass-bar-flat border-b shadow-[0_6px_20px_-14px_rgba(72,50,28,0.28)] dark:shadow-[0_8px_22px_-14px_rgba(0,0,0,0.75)] overflow-hidden"
      >
        <div className="relative max-w-5xl mx-auto h-7 sm:h-8 overflow-hidden">
          {/* Center Active Indicator Underline */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 left-1/2 -translate-x-1/2 w-20 sm:w-24 h-[2px] rounded-full bg-[#6B4423] dark:bg-emerald-400 z-10"
          />

          <div
            ref={switcherTrackRef}
            className="relative left-[-33.3333%] w-[166.6667%] h-full flex items-center"
          >
            {/* Slot 0 (offscreen left): Surah +2 */}
            <div className="w-1/5 flex justify-center px-1 min-w-0">
              {next2Label ? (
                <span
                  aria-hidden="true"
                  className="max-w-full px-1 py-0.5 text-[10.5px] sm:text-[11px] font-medium text-[#6B6257] dark:text-[#9C968B] truncate tabular-nums select-none"
                >
                  {next2Label}
                </span>
              ) : null}
            </div>

            {/* Slot 1 (visible left): Surah Setelahnya (+1) */}
            <div className="w-1/5 flex justify-center px-1 min-w-0">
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
                  className="max-w-full px-1 py-0.5 text-[10.5px] sm:text-[11px] font-medium text-[#6B6257] dark:text-[#9C968B] hover:text-[#1C1917] dark:hover:text-[#EFECE6] transition-colors truncate tabular-nums"
                >
                  {surah.suratSelanjutnya.nomor}. {surah.suratSelanjutnya.namaLatin}
                </button>
              ) : null}
            </div>

            {/* Slot 2 (visible center): Surah Aktif */}
            <div className="w-1/5 flex justify-center px-1 min-w-0">
              <span className="max-w-full px-1 py-0.5 text-[10.5px] sm:text-[11px] font-semibold text-[#6B4423] dark:text-emerald-300 truncate tabular-nums">
                {surah.nomor}. {surah.namaLatin}
              </span>
            </div>

            {/* Slot 3 (visible right): Surah Sebelumnya (-1) */}
            <div className="w-1/5 flex justify-center px-1 min-w-0">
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
                  className="max-w-full px-1 py-0.5 text-[10.5px] sm:text-[11px] font-medium text-[#6B6257] dark:text-[#9C968B] hover:text-[#1C1917] dark:hover:text-[#EFECE6] transition-colors truncate tabular-nums"
                >
                  {surah.suratSebelumnya.nomor}. {surah.suratSebelumnya.namaLatin}
                </button>
              ) : null}
            </div>

            {/* Slot 4 (offscreen right): Surah -2 */}
            <div className="w-1/5 flex justify-center px-1 min-w-0">
              {prev2Label ? (
                <span
                  aria-hidden="true"
                  className="max-w-full px-1 py-0.5 text-[10.5px] sm:text-[11px] font-medium text-[#6B6257] dark:text-[#9C968B] truncate tabular-nums select-none"
                >
                  {prev2Label}
                </span>
              ) : null}
            </div>
          </div>
        </div>
      </nav>

      {/* Side-by-Side Incoming Surah Preview Panels (lightweight, offscreen until dragged/clicked) */}
      <div
        ref={nextPanelRef}
        aria-hidden="true"
        style={{
          visibility: 'hidden',
          transform: 'translate3d(-100%, 0, 0)',
          contain: 'layout style paint',
        }}
        className="fixed inset-x-0 top-0 bottom-0 z-[15] overflow-hidden pointer-events-none ios-ambient-reader border-r border-[#D6CEBE]/70 dark:border-white/10"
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
        style={{
          visibility: 'hidden',
          transform: 'translate3d(100%, 0, 0)',
          contain: 'layout style paint',
        }}
        className="fixed inset-x-0 top-0 bottom-0 z-[15] overflow-hidden pointer-events-none ios-ambient-reader border-l border-[#D6CEBE]/70 dark:border-white/10"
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
        className="relative z-0 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-2 sm:pt-3 pb-16 space-y-2.5"
      >

      {/* Compact Surah Masthead (flat, no extra gap above calligraphy) */}
      <section className="px-2 pt-0.5 pb-0.5 sm:pt-1 sm:pb-1 text-center">
        <p
          aria-label={surah.nama}
          dir="ltr"
          className="font-surah-name text-[46px] sm:text-[56px] text-[#6B4423] dark:text-emerald-300 leading-[1.14] pt-0.5 select-none"
        >
          {String(surah.nomor).padStart(3, '0')}
        </p>

        <h1 className="mt-0 text-lg sm:text-xl font-bold text-[#1C1917] dark:text-[#F5F2EB] tracking-tight text-balance leading-tight">
          {surah.namaLatin}
        </h1>

        <div className="mt-0.5 min-h-5 text-[11px] sm:text-xs text-[#6B6257] dark:text-[#9C968B] flex items-center justify-center flex-wrap gap-x-1.5 gap-y-0.5 tabular-nums">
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
                className={`inline-flex items-center justify-center w-5 h-5 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B4423] dark:focus-visible:ring-emerald-400 ${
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
          <div className="mt-3 text-left rounded-xl bg-[#E7DFCF]/55 dark:bg-white/[0.04] border border-[#D6CEBE]/70 dark:border-white/10 px-4 py-3 sm:px-5 sm:py-4 max-w-prose mx-auto space-y-3">
            <div className="flex items-center justify-between gap-3 pb-2 border-b border-[#D6CEBE]/60 dark:border-white/10">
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

            <div className="font-reading space-y-3 text-[15px] sm:text-[15.5px] text-[#292524] dark:text-[#DDD8CE] leading-[1.75]">
              {introParagraphs.map((para, idx) => (
                <p key={idx}>{para}</p>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Basmalah banner for all surahs except Al-Fatihah (1) and At-Taubah (9) */}
      {surah.nomor !== 1 && surah.nomor !== 9 && (
        <div className="no-select-ayat px-1 sm:px-4 pt-1 pb-2 sm:pb-2.5 text-center space-y-1">
          <p
            lang="ar"
            dir="rtl"
            className="font-arabic text-2xl sm:text-3xl text-[#1C1917] dark:text-[#EFECE6] leading-[2.15] pt-0.5"
          >
            بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ
          </p>
          {prefs.showLatin && (
            <p className="font-reading text-[11px] min-[375px]:text-[11.5px] sm:text-[12.5px] italic text-[#6B4423] dark:text-emerald-300 whitespace-nowrap">
              Bismillāhir-raḥmānir-raḥīm(i).
            </p>
          )}
          {prefs.showTranslation && (
            <p className="font-reading text-[10px] min-[375px]:text-[10.5px] min-[410px]:text-[11px] sm:text-[12.5px] tracking-[-0.01em] sm:tracking-normal text-[#6B6257] dark:text-[#9C968B] whitespace-nowrap">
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
              className={`pt-3 pb-2.5 sm:pt-3.5 sm:pb-3 transition-colors duration-200 scroll-mt-24 scroll-mb-24 ${
                isThisAyatActive
                  ? 'bg-[#6B4423]/[0.055] dark:bg-emerald-400/[0.06] -mx-2 px-3 sm:-mx-3 sm:px-5'
                  : 'px-1 sm:px-3'
              }`}
            >
              {/* Verse content (tap verse or ornamental number badge to open bottom sheet menu) */}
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
                {/* Compact Verse Row: Ornamental Latin Number (left) + Arabic Text (right) */}
                <div className="flex items-start justify-between gap-2.5 sm:gap-3.5">
                  <div className="relative mt-2.5 sm:mt-3 shrink-0" data-ayat-menu>
                    <button
                      type="button"
                      onClick={() => setOpenMenuAyat(ayat.nomorAyat)}
                      aria-label={`Ayat ${ayat.nomorAyat}, buka menu ayat`}
                      aria-haspopup="dialog"
                      aria-expanded={openMenuAyat === ayat.nomorAyat}
                      className="inline-flex items-center justify-center rounded-full transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B4423] dark:focus-visible:ring-emerald-400"
                    >
                      <VerseNumberBadge nomor={ayat.nomorAyat} />
                    </button>
                  </div>

                  {/* Layer 1: Teks Arab (dengan warna Tajwid jika diaktifkan) */}
                  <p
                    lang="ar"
                    dir="rtl"
                    style={{ fontSize: `${prefs.arabicFontSize}px` }}
                    className="flex-1 min-w-0 font-arabic text-right text-[#1C1917] dark:text-[#F5F2EB] leading-[2.35] pt-1 pb-0.5"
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

                {(isBookmarked ||
                  isThisAyatPlaying ||
                  isLastRead ||
                  statusBadge?.ayat === ayat.nomorAyat) && (
                  <div className="mt-1.5 flex flex-wrap items-center gap-2.5 text-[11px] leading-tight">
                    {isBookmarked && (
                      <span className="inline-flex items-center gap-1 font-medium text-[#855E2A] dark:text-amber-400">
                        <Bookmark className="w-3 h-3 fill-current" />
                        Tersimpan
                      </span>
                    )}
                    {isThisAyatPlaying && (
                      <span className="font-medium text-[#6B4423] dark:text-emerald-300">
                        Sedang diputar
                      </span>
                    )}
                    {isLastRead && (
                      <span className="inline-flex items-center gap-1 font-medium text-[#6B4423] dark:text-emerald-300">
                        <Flag className="w-3 h-3 fill-current" />
                        Terakhir Dibaca
                      </span>
                    )}
                    {statusBadge?.ayat === ayat.nomorAyat && (
                      <span className="inline-flex items-center gap-1 font-medium text-[#6B4423] dark:text-emerald-400">
                        <Check className="w-3 h-3" />
                        {statusBadge.label}
                      </span>
                    )}
                  </div>
                )}

                {/* Layer 2: Transliterasi Latin */}
                {prefs.showLatin && (
                  <p className="font-reading mt-0.5 mb-0.5 max-w-3xl text-[14.5px] sm:text-[15.5px] italic text-[#6B4423] dark:text-emerald-300/95 leading-[1.52]">
                    {ayat.teksLatin.trim()}
                  </p>
                )}

                {/* Layer 3: Terjemahan Bahasa Indonesia */}
                {prefs.showTranslation && (
                  <p
                    className={`font-reading max-w-3xl text-[15px] sm:text-[16px] text-[#1C1917] dark:text-[#E2DED5] leading-[1.56] ${
                      prefs.showLatin ? '' : 'mt-0.5'
                    }`}
                  >
                    {ayat.teksIndonesia.trim()}
                  </p>
                )}
              </div>

              {/* Layer 4: Collapsible Per-Ayat Tafsir Dropdown (toggled via 3-dot menu) */}
              {prefs.enableTafsir && isTafsirOpen && (
                <div
                  ref={(el) => {
                    tafsirRefs.current[ayat.nomorAyat] = el;
                  }}
                  data-tafsir-panel
                  className="mt-6 rounded-xl bg-[#E7DFCF]/55 dark:bg-white/[0.04] border border-[#D6CEBE]/70 dark:border-white/10 px-4 py-4 sm:px-6 sm:py-5 space-y-4 scroll-mt-24"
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
                    <div className="font-reading space-y-4 text-[15.5px] sm:text-[16.5px] text-[#24201C] dark:text-[#DFDBD2] leading-[1.85] max-w-prose">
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

      {/* Compact Bottom Sheet Menu for Selected Ayat (drag down with touch or mouse to dismiss) */}
      {activeMenuAyat && (
        <div
          ref={sheetBackdropRef}
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/25 dark:bg-black/45 backdrop-blur-[2px] bottom-sheet-backdrop-enter"
          onClick={dismissBottomSheetSmooth}
        >
          <div
            ref={sheetPanelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="ayat-sheet-title"
            data-ayat-menu
            onPointerDown={handleSheetPointerDown}
            onPointerMove={handleSheetPointerMove}
            onPointerUp={handleSheetPointerUp}
            onPointerCancel={handleSheetPointerUp}
            onClick={(e) => {
              e.stopPropagation();
              if (sheetDidDragRef.current) {
                e.preventDefault();
              }
            }}
            className="w-full sm:max-w-sm rounded-t-[22px] ios-glass-bar border-t sm:border-x shadow-2xl px-3 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] bottom-sheet-enter touch-none select-none"
          >
            {/* Slim Grab Handle */}
            <div
              aria-hidden="true"
              className="py-1 -mt-1 mb-0.5 cursor-grab active:cursor-grabbing"
            >
              <div className="w-9 h-1 rounded-full bg-[#B5AA98]/80 dark:bg-white/25 mx-auto" />
            </div>

            {/* Compact Sheet Header */}
            <div className="flex items-center justify-between gap-2 px-1.5 pb-1.5 border-b border-[#D6CEBE]/55 dark:border-white/10 cursor-grab active:cursor-grabbing">
              <h2
                id="ayat-sheet-title"
                className="text-xs sm:text-sm font-semibold text-[#575047] dark:text-[#C8C2B8] tabular-nums truncate"
              >
                QS. {surah.namaLatin} · Ayat {activeMenuAyat.nomorAyat}
              </h2>
              <button
                type="button"
                data-sheet-close
                onClick={dismissBottomSheetSmooth}
                aria-label="Tutup menu ayat"
                className="inline-flex items-center justify-center w-7 h-7 rounded-full text-[#575047] dark:text-[#A8A298] hover:text-[#1C1917] dark:hover:text-[#EFECE6] hover:bg-black/5 dark:hover:bg-white/10 transition-colors shrink-0 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Compact Action Rows */}
            <div className="mt-1 space-y-0.5">
              <button
                type="button"
                onClick={() => {
                  if (sheetDidDragRef.current) return;
                  onPlayAyatAudio(surah, activeMenuAyat);
                  dismissBottomSheetSmooth();
                }}
                className="w-full flex items-center gap-2.5 px-2.5 py-2 min-h-[40px] sm:min-h-[42px] text-left text-[13.5px] sm:text-sm font-semibold text-[#1C1917] dark:text-[#F5F2EB] hover:bg-black/5 dark:hover:bg-white/10 rounded-xl transition-colors active:scale-[0.99]"
              >
                <Play className="w-4 h-4 text-[#6B4423] dark:text-emerald-300 shrink-0" />
                <span>Jalankan Audio</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (sheetDidDragRef.current) return;
                  onToggleBookmark(surah, activeMenuAyat);
                  flashStatusBadge(
                    activeMenuAyat.nomorAyat,
                    isActiveMenuBookmarked ? 'Dihapus dari tersimpan' : 'Disimpan'
                  );
                  dismissBottomSheetSmooth();
                }}
                className="w-full flex items-center gap-2.5 px-2.5 py-2 min-h-[40px] sm:min-h-[42px] text-left text-[13.5px] sm:text-sm font-medium text-[#1C1917] dark:text-[#F5F2EB] hover:bg-black/5 dark:hover:bg-white/10 rounded-xl transition-colors active:scale-[0.99]"
              >
                <Bookmark
                  className={`w-4 h-4 text-[#855E2A] dark:text-amber-400 shrink-0 ${
                    isActiveMenuBookmarked ? 'fill-current' : ''
                  }`}
                />
                <span>{isActiveMenuBookmarked ? 'Hapus dari Tersimpan' : 'Simpan Ayat'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (sheetDidDragRef.current) return;
                  if (isActiveMenuLastRead) {
                    onClearLastRead();
                    flashStatusBadge(activeMenuAyat.nomorAyat, 'Tanda dihapus');
                  } else {
                    onSetLastRead(surah, activeMenuAyat.nomorAyat);
                    flashStatusBadge(activeMenuAyat.nomorAyat, 'Ditandai terakhir dibaca');
                  }
                  dismissBottomSheetSmooth();
                }}
                className="w-full flex items-center gap-2.5 px-2.5 py-2 min-h-[40px] sm:min-h-[42px] text-left text-[13.5px] sm:text-sm font-medium text-[#1C1917] dark:text-[#F5F2EB] hover:bg-black/5 dark:hover:bg-white/10 rounded-xl transition-colors active:scale-[0.99]"
              >
                <Flag
                  className={`w-4 h-4 shrink-0 ${
                    isActiveMenuLastRead
                      ? 'text-red-600 dark:text-red-400 fill-current'
                      : 'text-[#6B4423] dark:text-emerald-300'
                  }`}
                />
                <span>
                  {isActiveMenuLastRead ? 'Hapus Terakhir Dibaca' : 'Tandai Terakhir Dibaca'}
                </span>
              </button>

              {prefs.enableTafsir && (
                <button
                  type="button"
                  onClick={() => {
                    if (sheetDidDragRef.current) return;
                    handleToggleTafsir(activeMenuAyat.nomorAyat);
                    dismissBottomSheetSmooth();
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
                  if (sheetDidDragRef.current) return;
                  void handleCopyAyat(surah, activeMenuAyat);
                  dismissBottomSheetSmooth();
                }}
                className="w-full flex items-center gap-2.5 px-2.5 py-2 min-h-[40px] sm:min-h-[42px] text-left text-[13.5px] sm:text-sm font-medium text-[#1C1917] dark:text-[#F5F2EB] hover:bg-black/5 dark:hover:bg-white/10 rounded-xl transition-colors active:scale-[0.99]"
              >
                <Copy className="w-4 h-4 text-[#575047] dark:text-[#A8A298] shrink-0" />
                <span>Salin Ayat</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (sheetDidDragRef.current) return;
                  void handleShareAyat(surah, activeMenuAyat);
                  dismissBottomSheetSmooth();
                }}
                className="w-full flex items-center gap-2.5 px-2.5 py-2 min-h-[40px] sm:min-h-[42px] text-left text-[13.5px] sm:text-sm font-medium text-[#1C1917] dark:text-[#F5F2EB] hover:bg-black/5 dark:hover:bg-white/10 rounded-xl transition-colors active:scale-[0.99]"
              >
                <Share2 className="w-4 h-4 text-[#575047] dark:text-[#A8A298] shrink-0" />
                <span>Bagikan Ayat</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
});

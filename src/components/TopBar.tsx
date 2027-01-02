import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { ArrowRight, ChevronLeft, Search, Settings } from 'lucide-react';
import type { SmartSearchMatch } from '../utils/smartSearch';

export type ActivePage = 'home' | 'catalog' | 'reader' | 'bookmarks';

interface TopBarProps {
  activePage: ActivePage;
  activeSurahName?: string;
  activeMushafPage?: number;
  activeJuz?: number;
  settingsOpen: boolean;
  onNavigate: (page: ActivePage) => void;
  onOpenSettings: () => void;
  onOpenJumpModal: () => void;
  searchQuery: string;
  searchOpen: boolean;
  quickResults: SmartSearchMatch[];
  onToggleSearch: () => void;
  onCloseSearch: () => void;
  onSearchChange: (value: string) => void;
  onSubmitSearch: () => void;
  onSelectQuickResult: (surahNomor: number, ayatNomor?: number) => void;
}

// Custom 3 horizontal lines with downward arrow anchored at top line pointing to bottom line
function JumpAyatLinesIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M4 6h16" />
      <path d="M4 12h9" />
      <path d="M4 18h9" />
      <path d="M17.5 6v12" />
      <path d="m14.5 15 3 3 3-3" />
    </svg>
  );
}

export function TopBar({
  activePage,
  activeSurahName,
  activeMushafPage,
  activeJuz,
  settingsOpen,
  onNavigate,
  onOpenSettings,
  onOpenJumpModal,
  searchQuery,
  searchOpen,
  quickResults,
  onToggleSearch,
  onCloseSearch,
  onSearchChange,
  onSubmitSearch,
  onSelectQuickResult,
}: TopBarProps) {
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const searchContainerRef = useRef<HTMLDivElement | null>(null);
  const searchToggleBtnRef = useRef<HTMLButtonElement | null>(null);

  const isHome = activePage === 'home';
  const isReadingSurah = activePage === 'reader' && Boolean(activeSurahName);

  useEffect(() => {
    if (searchOpen && !isReadingSurah) {
      const timer = window.setTimeout(() => {
        searchInputRef.current?.focus();
      }, 20);
      return () => window.clearTimeout(timer);
    }
    setHighlightedIndex(-1);
  }, [searchOpen, isReadingSurah]);

  useEffect(() => {
    setHighlightedIndex(-1);
  }, [searchQuery]);

  useEffect(() => {
    if (!searchOpen || isReadingSurah) return;
    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        onCloseSearch();
      }
    };
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (
        searchContainerRef.current?.contains(target) ||
        searchToggleBtnRef.current?.contains(target)
      ) {
        return;
      }
      onCloseSearch();
    };
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('pointerdown', handlePointerDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [searchOpen, isReadingSurah, onCloseSearch]);

  const handleFormSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!searchQuery.trim()) return;

    if (highlightedIndex >= 0 && highlightedIndex < quickResults.length) {
      const chosen = quickResults[highlightedIndex];
      searchInputRef.current?.blur();
      onSelectQuickResult(chosen.surah.nomor, chosen.targetAyat);
      return;
    }

    searchInputRef.current?.blur();
    onSubmitSearch();
  };

  const handleInputKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (quickResults.length === 0) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setHighlightedIndex((prev) => (prev + 1) % quickResults.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setHighlightedIndex((prev) => (prev <= 0 ? quickResults.length - 1 : prev - 1));
    }
  };

  const hasQuery = searchQuery.trim().length > 0;
  const pageTitle = activePage === 'bookmarks' ? 'Ayat Tersimpan' : 'Daftar Surah';

  return (
    <header
      className={`z-30 ${
        isReadingSurah
          ? 'sticky top-0 ios-glass-bar-flat border-b border-[#D6CEBE]/35 dark:border-white/[0.07]'
          : isHome
            ? `fixed inset-x-0 top-0 ${searchOpen ? 'ios-glass-bar border-b' : 'bg-transparent border-b border-transparent'}`
            : 'sticky top-0 ios-glass-bar border-b'
      }`}
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-12 sm:h-[52px] flex items-center justify-between gap-2">
        {/* Left side */}
        {isHome ? (
          <div className="w-9 h-9 shrink-0" aria-hidden="true" />
        ) : (
          <button
            type="button"
            onClick={() => onNavigate(isReadingSurah ? 'catalog' : 'home')}
            aria-label={
              isReadingSurah
                ? `Kembali ke daftar surah dari QS. ${activeSurahName}`
                : 'Kembali ke beranda'
            }
            className="inline-flex items-center gap-1 min-w-0 flex-1 max-w-[270px] sm:max-w-[320px] text-left rounded-lg py-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B4423] dark:focus-visible:ring-emerald-400"
          >
            <ChevronLeft
              aria-hidden="true"
              className="w-5 h-5 -ml-1 shrink-0 text-[#6B4423] dark:text-emerald-300"
            />
            {isReadingSurah ? (
              <span className="min-w-0 flex flex-col leading-tight">
                <span className="truncate text-[14px] sm:text-[15.5px] font-bold tracking-tight text-[#6B4423] dark:text-emerald-300">
                  {activeSurahName}
                </span>
                {(activeMushafPage || activeJuz) && (
                  <span className="truncate text-[10.5px] sm:text-[11px] font-medium text-[#6B6257] dark:text-[#9C968B] tabular-nums">
                    {activeMushafPage ? `Halaman ${activeMushafPage}` : ''}
                    {activeMushafPage && activeJuz ? ' · ' : ''}
                    {activeJuz ? `Juz ${activeJuz}` : ''}
                  </span>
                )}
              </span>
            ) : (
              <span className="truncate text-[15px] sm:text-base font-bold tracking-tight text-[#6B4423] dark:text-emerald-300">
                {pageTitle}
              </span>
            )}
          </button>
        )}

        {/* Right side: ONLY search on home; Search + Settings on catalog/bookmarks; Jump Ayat + Settings on reader */}
        <div className="flex items-center gap-0.5 shrink-0">
          {isReadingSurah ? (
            <>
              <button
                type="button"
                onClick={onOpenJumpModal}
                aria-label="Lompat ayat"
                title="Lompat ayat"
                className="inline-flex items-center justify-center w-9 h-9 rounded-full text-[#1C1917] sm:text-[#575047] hover:text-[#1C1917] hover:bg-black/5 dark:text-[#EFECE6] sm:dark:text-[#A8A298] dark:hover:text-[#EFECE6] dark:hover:bg-white/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B4423]"
              >
                <JumpAyatLinesIcon className="w-[19px] h-[19px]" />
              </button>

              <button
                type="button"
                onClick={onOpenSettings}
                aria-label="Pengaturan"
                title="Pengaturan"
                aria-expanded={settingsOpen}
                className={`inline-flex items-center justify-center w-9 h-9 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B4423] ${
                  settingsOpen
                    ? 'ios-glass-inset text-[#6B4423] dark:text-emerald-300'
                    : 'text-[#1C1917] sm:text-[#575047] hover:text-[#1C1917] hover:bg-black/5 dark:text-[#EFECE6] sm:dark:text-[#A8A298] dark:hover:text-[#EFECE6] dark:hover:bg-white/10'
                }`}
              >
                <Settings className="w-[19px] h-[19px]" />
              </button>
            </>
          ) : (
            <>
              <button
                ref={searchToggleBtnRef}
                type="button"
                onClick={onToggleSearch}
                aria-expanded={searchOpen}
                aria-label={searchOpen ? 'Tutup pencarian surah' : 'Cari surah'}
                className={`inline-flex items-center justify-center w-9 h-9 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B4423] ${
                  searchOpen
                    ? 'ios-glass-inset text-[#6B4423] dark:text-emerald-300'
                    : 'text-[#3F2A17] hover:text-[#1C1917] hover:bg-black/5 dark:text-[#EFECE6] dark:hover:bg-white/10'
                }`}
              >
                <Search className="w-[19px] h-[19px]" />
              </button>

              {!isHome && (
                <button
                  type="button"
                  onClick={onOpenSettings}
                  aria-label="Pengaturan"
                  title="Pengaturan"
                  aria-expanded={settingsOpen}
                  className={`inline-flex items-center justify-center w-9 h-9 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B4423] ${
                    settingsOpen
                      ? 'ios-glass-inset text-[#6B4423] dark:text-emerald-300'
                      : 'text-[#3F2A17] hover:text-[#1C1917] hover:bg-black/5 dark:text-[#EFECE6] dark:hover:bg-white/10'
                  }`}
                >
                  <Settings className="w-[19px] h-[19px]" />
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Minimalist Expandable Glass Smart Search Bar (Home / Catalog / Bookmarks mode) */}
      {searchOpen && !isReadingSurah && (
        <div ref={searchContainerRef} className="px-3 sm:px-6 pb-2.5 pt-1">
          <div className="relative max-w-lg mx-auto">
            <form onSubmit={handleFormSubmit} className="relative">
              <Search
                aria-hidden="true"
                className="w-3.5 h-3.5 text-[#787066] dark:text-[#9C968B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              />
              <input
                ref={searchInputRef}
                type="text"
                inputMode="search"
                enterKeyHint="search"
                autoComplete="off"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                onKeyDown={handleInputKeyDown}
                placeholder="Cari surah, arti, atau 2:255..."
                aria-label="Cari surah atau ayat"
                className="w-full pl-9 pr-4 py-2 min-h-[38px] text-[13.5px] font-medium ios-glass-inset text-[#1C1917] dark:text-[#EFECE6] placeholder:text-[#8A8176] dark:placeholder:text-[#7E786E] rounded-full focus:outline-none focus:ring-1.5 focus:ring-[#6B4423]/60 dark:focus:ring-emerald-400/60"
              />
            </form>

            {hasQuery && quickResults.length > 0 && (
              <div
                role="listbox"
                aria-label="Saran pencarian cepat"
                className="mt-1.5 rounded-2xl ios-glass-bar border divide-y divide-[#D6CEBE]/35 dark:divide-white/[0.07] overflow-hidden shadow-lg"
              >
                {quickResults.map((match, idx) => {
                  const isHighlighted = idx === highlightedIndex;
                  return (
                    <button
                      key={`${match.surah.nomor}-${match.targetAyat ?? 'surah'}`}
                      type="button"
                      role="option"
                      aria-selected={isHighlighted}
                      onClick={() => {
                        searchInputRef.current?.blur();
                        onSelectQuickResult(match.surah.nomor, match.targetAyat);
                      }}
                      className={`w-full px-3.5 py-2 flex items-center justify-between gap-2.5 text-left transition-colors ${
                        isHighlighted
                          ? 'bg-[#6B4423]/12 dark:bg-emerald-900/35'
                          : 'hover:bg-black/[0.04] dark:hover:bg-white/[0.05]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-6 text-[11px] font-semibold text-[#8A8176] dark:text-[#8E887E] tabular-nums text-right shrink-0">
                          {match.surah.nomor}
                        </span>
                        <div className="min-w-0">
                          <p className="text-[13px] font-semibold text-[#1C1917] dark:text-[#EFECE6] truncate tabular-nums leading-tight">
                            {match.surah.namaLatin}
                            {match.targetAyat ? ` · Ayat ${match.targetAyat}` : ''}
                          </p>
                          <p className="text-[11px] text-[#6B6257] dark:text-[#9C968B] truncate leading-snug">
                            {match.matchHint ?? `${match.surah.arti} · ${match.surah.jumlahAyat} ayat`}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <span
                          aria-label={match.surah.nama}
                          dir="ltr"
                          className="font-surah-name text-[22px] text-[#6B4423] dark:text-emerald-300 leading-none select-none"
                        >
                          {String(match.surah.nomor).padStart(3, '0')}
                        </span>
                        <ArrowRight className="w-3 h-3 text-[#8A8176] dark:text-[#8E887E]" />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

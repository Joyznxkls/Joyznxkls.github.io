import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  MoreVertical,
  Search,
  Settings,
  X,
} from 'lucide-react';
import type { SmartSearchMatch } from '../utils/smartSearch';

export type ActivePage = 'catalog' | 'reader' | 'bookmarks';

interface TopBarProps {
  activePage: ActivePage;
  activeSurahName?: string;
  activeMushafPage?: number;
  activeJuz?: number;
  bookmarksCount: number;
  lastReadOpen: boolean;
  settingsOpen: boolean;
  onNavigate: (page: ActivePage) => void;
  onOpenLastRead: () => void;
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

const BRAND_PHRASES = ['AL-Quran', 'Terjemahan Indonesia', 'Tafsir'] as const;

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
  bookmarksCount,
  lastReadOpen,
  settingsOpen,
  onNavigate,
  onOpenLastRead,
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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const [phraseIndex, setPhraseIndex] = useState(0);
  const [charCount, setCharCount] = useState<number>(BRAND_PHRASES[0].length);
  const [isDeleting, setIsDeleting] = useState(false);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const isReadingSurah = activePage === 'reader' && Boolean(activeSurahName);

  const navItems: { id: 'catalog' | 'bookmarks' | 'last-read'; label: string }[] = [
    { id: 'catalog', label: 'Daftar Surah' },
    {
      id: 'bookmarks',
      label: bookmarksCount > 0 ? `Tersimpan (${bookmarksCount})` : 'Tersimpan',
    },
    { id: 'last-read', label: 'Terakhir Dibaca' },
  ];

  const activePhrase = BRAND_PHRASES[phraseIndex] ?? BRAND_PHRASES[0];

  useEffect(() => {
    if (isReadingSurah || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    const currentPhrase = BRAND_PHRASES[phraseIndex] ?? BRAND_PHRASES[0];
    let delay = 92;

    if (!isDeleting && charCount === currentPhrase.length) {
      delay = 2400;
    } else if (isDeleting && charCount === 0) {
      delay = 360;
    } else if (isDeleting) {
      delay = 48;
    }

    const timer = window.setTimeout(() => {
      if (!isDeleting && charCount === currentPhrase.length) {
        setIsDeleting(true);
      } else if (isDeleting && charCount === 0) {
        setIsDeleting(false);
        setPhraseIndex((prev) => (prev + 1) % BRAND_PHRASES.length);
      } else {
        setCharCount((prev) => prev + (isDeleting ? -1 : 1));
      }
    }, delay);

    return () => window.clearTimeout(timer);
  }, [isReadingSurah, phraseIndex, charCount, isDeleting]);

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
    if (!searchOpen) return;
    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        onCloseSearch();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [searchOpen, onCloseSearch]);

  const handleNavClick = (id: 'catalog' | 'bookmarks' | 'last-read') => {
    if (id === 'last-read') {
      onOpenLastRead();
      setMobileMenuOpen(false);
      return;
    }
    onNavigate(id);
    setMobileMenuOpen(false);
  };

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

  return (
    <header
      className={`sticky top-0 z-30 ${
        isReadingSurah
          ? 'ios-glass-bar-flat border-b border-[#D6CEBE]/35 dark:border-white/[0.07]'
          : 'ios-glass-bar border-b'
      }`}
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-12 sm:h-[52px] flex items-center justify-between gap-2 sm:gap-5">
        {/* Left: Back arrow + Surah Name + Hal/Juz (when reading) OR Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNavClick('catalog')}
          aria-label={
            isReadingSurah
              ? `Kembali ke daftar surah dari QS. ${activeSurahName}`
              : 'AL-Quran, Terjemahan Indonesia, Tafsir — kembali ke daftar surah'
          }
          className="inline-flex items-center gap-1 min-w-0 flex-1 max-w-[260px] sm:flex-none sm:max-w-[290px] text-left rounded-lg py-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B4423] dark:focus-visible:ring-emerald-400"
        >
          {isReadingSurah ? (
            <>
              <ChevronLeft
                aria-hidden="true"
                className="w-5 h-5 -ml-1 shrink-0 text-[#6B4423] dark:text-emerald-300"
              />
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
            </>
          ) : (
            <span
              aria-hidden="true"
              className="inline-flex items-center max-w-full whitespace-nowrap text-[15px] sm:text-lg font-bold tracking-tight text-[#6B4423] dark:text-emerald-300"
            >
              <span className="truncate">{activePhrase.slice(0, charCount)}</span>
              <span className="inline-block w-[2px] h-[1.05em] ml-0.5 rounded-xs bg-[#6B4423] dark:bg-emerald-300 animate-pulse shrink-0" />
            </span>
          )}
        </button>

        {/* Desktop Nav + Triggers */}
        <div className="hidden md:flex items-center gap-5">
          {!isReadingSurah && (
            <nav aria-label="Navigasi utama" className="flex items-center gap-5">
              {navItems.map((item) => {
                const isActive =
                  item.id === 'last-read'
                    ? lastReadOpen
                    : !lastReadOpen && !settingsOpen && activePage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavClick(item.id)}
                    className={`text-sm font-medium whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B4423] ${
                      isActive
                        ? 'border-[#6B4423] text-[#6B4423] dark:border-emerald-400 dark:text-emerald-300'
                        : 'border-transparent text-[#575047] hover:text-[#1C1917] dark:text-[#A8A298] dark:hover:text-[#EFECE6]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </nav>
          )}

          <div className="flex items-center gap-1">
            {isReadingSurah ? (
              <button
                type="button"
                onClick={onOpenJumpModal}
                aria-label="Lompat ayat"
                title="Lompat ayat"
                className="inline-flex items-center justify-center w-9 h-9 rounded-full text-[#575047] hover:text-[#1C1917] hover:bg-[#EFEAE0]/60 dark:text-[#A8A298] dark:hover:text-[#EFECE6] dark:hover:bg-white/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B4423]"
              >
                <JumpAyatLinesIcon className="w-[18px] h-[18px]" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onToggleSearch}
                aria-expanded={searchOpen}
                aria-label={searchOpen ? 'Tutup pencarian surah' : 'Cari surah'}
                className={`inline-flex items-center justify-center w-9 h-9 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B4423] ${
                  searchOpen
                    ? 'ios-glass-inset text-[#6B4423] dark:text-emerald-300'
                    : 'text-[#575047] hover:text-[#1C1917] hover:bg-[#EFEAE0]/60 dark:text-[#A8A298] dark:hover:text-[#EFECE6] dark:hover:bg-white/10'
                }`}
              >
                <Search className="w-4 h-4" />
              </button>
            )}

            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Pengaturan"
              title="Pengaturan"
              aria-expanded={settingsOpen}
              className={`inline-flex items-center justify-center w-9 h-9 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B4423] ${
                settingsOpen
                  ? 'ios-glass-inset text-[#6B4423] dark:text-emerald-300'
                  : 'text-[#575047] hover:text-[#1C1917] hover:bg-[#EFEAE0]/60 dark:text-[#A8A298] dark:hover:text-[#EFECE6] dark:hover:bg-white/10'
              }`}
            >
              <Settings className="w-[18px] h-[18px]" />
            </button>
          </div>
        </div>

        {/* Mobile Triggers */}
        <div className="flex md:hidden items-center gap-0.5 shrink-0">
          {isReadingSurah ? (
            <button
              type="button"
              onClick={onOpenJumpModal}
              aria-label="Lompat ayat"
              className="inline-flex items-center justify-center w-9 h-9 rounded-full text-[#1C1917] dark:text-[#EFECE6] hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
            >
              <JumpAyatLinesIcon className="w-5 h-5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onToggleSearch();
              }}
              aria-expanded={searchOpen}
              aria-label={searchOpen ? 'Tutup pencarian surah' : 'Cari surah'}
              className={`inline-flex items-center justify-center w-9 h-9 rounded-full transition-colors ${
                searchOpen
                  ? 'ios-glass-inset text-[#6B4423] dark:text-emerald-300'
                  : 'text-[#1C1917] dark:text-[#EFECE6] hover:bg-black/5 dark:hover:bg-white/10'
              }`}
            >
              <Search className="w-[19px] h-[19px]" />
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onOpenSettings();
            }}
            aria-label="Pengaturan"
            aria-expanded={settingsOpen}
            className={`inline-flex items-center justify-center w-9 h-9 rounded-full transition-colors ${
              settingsOpen
                ? 'ios-glass-inset text-[#6B4423] dark:text-emerald-300'
                : 'text-[#1C1917] dark:text-[#EFECE6] hover:bg-black/5 dark:hover:bg-white/10'
            }`}
          >
            <Settings className="w-[19px] h-[19px]" />
          </button>

          {/* Remove top-right three-dot menu when actively reading a surah */}
          {!isReadingSurah && (
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? 'Tutup menu' : 'Buka menu'}
              className={`inline-flex items-center justify-center w-9 h-9 rounded-full transition-colors ${
                mobileMenuOpen
                  ? 'ios-glass-inset text-[#6B4423] dark:text-emerald-300'
                  : 'text-[#1C1917] dark:text-[#EFECE6] hover:bg-black/5 dark:hover:bg-white/10'
              }`}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <MoreVertical className="w-5 h-5" />}
            </button>
          )}
        </div>
      </div>

      {/* Expandable Glass Smart Search Bar (Catalog / Bookmarks mode) */}
      {searchOpen && !isReadingSurah && (
        <div className="border-t border-[#D6CEBE]/50 dark:border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2">
            <div className="relative max-w-2xl mx-auto">
              <div className="flex items-center gap-1.5">
                <form onSubmit={handleFormSubmit} className="relative flex-1 min-w-0">
                  <Search
                    aria-hidden="true"
                    className="w-4 h-4 text-[#575047] dark:text-[#A8A298] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  />
                  <input
                    ref={searchInputRef}
                    type="search"
                    enterKeyHint="search"
                    value={searchQuery}
                    onChange={(e) => onSearchChange(e.target.value)}
                    onKeyDown={handleInputKeyDown}
                    placeholder="Cari surah, arti, topik, atau 2:255"
                    aria-label="Cari surah atau ayat"
                    className="w-full pl-9 pr-8 py-1.5 min-h-[38px] text-sm font-medium ios-glass-inset text-[#1C1917] dark:text-[#EFECE6] placeholder:text-[#787066] dark:placeholder:text-[#8E887E] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6B4423] dark:focus:ring-emerald-500"
                  />
                  {hasQuery && (
                    <button
                      type="button"
                      onClick={() => {
                        onSearchChange('');
                        searchInputRef.current?.focus();
                      }}
                      aria-label="Hapus kata kunci"
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[#6B6257] hover:text-[#1C1917] dark:text-[#9C968B] dark:hover:text-[#EFECE6]"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </form>

                <button
                  type="button"
                  onClick={() => {
                    searchInputRef.current?.blur();
                    onSubmitSearch();
                  }}
                  className="px-3.5 py-1.5 min-h-[38px] text-xs font-semibold text-white bg-[#6B4423] hover:bg-[#54341A] dark:bg-emerald-700 dark:hover:bg-emerald-600 rounded-xl shadow-xs transition-all active:scale-[0.985] whitespace-nowrap shrink-0"
                >
                  Cari
                </button>

                <button
                  type="button"
                  onClick={onCloseSearch}
                  aria-label="Tutup kolom pencarian"
                  title="Tutup"
                  className="inline-flex items-center justify-center w-8 min-h-[38px] text-[#575047] dark:text-[#A8A298] hover:text-[#1C1917] dark:hover:text-[#EFECE6] rounded-xl transition-colors shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {hasQuery && quickResults.length > 0 && (
                <div
                  role="listbox"
                  aria-label="Saran pencarian cepat"
                  className="mt-2 rounded-2xl ios-glass-bar border divide-y divide-[#D6CEBE]/40 dark:divide-white/10 overflow-hidden"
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
                        className={`w-full px-4 py-2.5 min-h-[42px] flex items-center justify-between gap-3 text-left transition-colors ${
                          isHighlighted
                            ? 'bg-[#6B4423]/12 dark:bg-emerald-900/35'
                            : 'hover:bg-black/5 dark:hover:bg-white/5'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#1C1917] dark:text-[#EFECE6] truncate tabular-nums">
                            {match.surah.nomor}. {match.surah.namaLatin}
                            {match.targetAyat ? ` · Ayat ${match.targetAyat}` : ''}
                          </p>
                          <p className="text-xs text-[#6B6257] dark:text-[#9C968B] truncate">
                            {match.matchHint ?? `${match.surah.arti} · ${match.surah.jumlahAyat} Ayat`}
                          </p>
                        </div>

                        <div className="flex items-center gap-2.5 shrink-0">
                          <span
                            aria-label={match.surah.nama}
                            dir="ltr"
                            className="font-surah-name text-[28px] text-[#6B4423] dark:text-emerald-300 leading-[1.15] select-none"
                          >
                            {String(match.surah.nomor).padStart(3, '0')}
                          </span>
                          <ArrowRight className="w-3.5 h-3.5 text-[#787066] dark:text-[#8E887E]" />
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Mobile Frosted Glass Drawer (only outside reading view) */}
      {mobileMenuOpen && !isReadingSurah && (
        <div className="md:hidden border-t border-[#D6CEBE]/50 dark:border-white/10 px-4 py-2.5 space-y-1">
          {navItems.map((item) => {
            const isActive =
              item.id === 'last-read'
                ? lastReadOpen
                : !lastReadOpen && !settingsOpen && activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`w-full text-left px-3.5 py-2 rounded-xl text-sm font-medium transition-colors ${
                  isActive
                    ? 'ios-glass-inset text-[#6B4423] dark:text-emerald-300'
                    : 'text-[#575047] dark:text-[#A8A298] hover:bg-black/5 dark:hover:bg-white/5'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      )}
    </header>
  );
}

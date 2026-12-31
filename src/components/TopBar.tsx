import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { ArrowRight, MoreVertical, Search, Settings, X } from 'lucide-react';
import type { SmartSearchMatch } from '../utils/smartSearch';

export type ActivePage = 'catalog' | 'reader' | 'bookmarks' | 'settings';

interface TopBarProps {
  activePage: ActivePage;
  activeSurahName?: string;
  lastReadOpen: boolean;
  onNavigate: (page: ActivePage) => void;
  onOpenLastRead: () => void;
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

export function TopBar({
  activePage,
  activeSurahName,
  lastReadOpen,
  onNavigate,
  onOpenLastRead,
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

  const navItems: { id: ActivePage; label: string }[] = [
    { id: 'catalog', label: 'Daftar Surah' },
    { id: 'bookmarks', label: 'Terakhir Dibaca' },
  ];

  const brandPhrases = useMemo(() => {
    if (activePage === 'reader' && activeSurahName) {
      return [`QS. ${activeSurahName}`, ...BRAND_PHRASES];
    }
    return [...BRAND_PHRASES];
  }, [activePage, activeSurahName]);

  const activePhrase = brandPhrases[phraseIndex] ?? brandPhrases[0];

  useEffect(() => {
    setPhraseIndex(0);
    setCharCount(brandPhrases[0].length);
    setIsDeleting(false);
  }, [brandPhrases]);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    const currentPhrase = brandPhrases[phraseIndex] ?? brandPhrases[0];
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
        setPhraseIndex((prev) => (prev + 1) % brandPhrases.length);
      } else {
        setCharCount((prev) => prev + (isDeleting ? -1 : 1));
      }
    }, delay);

    return () => window.clearTimeout(timer);
  }, [brandPhrases, phraseIndex, charCount, isDeleting]);

  useEffect(() => {
    if (searchOpen) {
      const timer = window.setTimeout(() => {
        searchInputRef.current?.focus();
      }, 20);
      return () => window.clearTimeout(timer);
    }
    setHighlightedIndex(-1);
  }, [searchOpen]);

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

  const handleNavClick = (page: ActivePage) => {
    if (page === 'bookmarks') {
      onOpenLastRead();
      setMobileMenuOpen(false);
      return;
    }
    onNavigate(page);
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
    <header className="sticky top-0 z-30 ios-glass-bar border-b">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-6">
        {/* Typewriter Wordmark */}
        <button
          type="button"
          onClick={() => handleNavClick('catalog')}
          aria-label="AL-Quran, Terjemahan Indonesia, Tafsir — kembali ke daftar surah"
          className="inline-flex items-center h-9 flex-1 min-w-0 max-w-[250px] sm:flex-none sm:w-[250px] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B4423] dark:focus-visible:ring-emerald-400 rounded-lg"
        >
          <span className="sr-only">
            {activePage === 'reader' && activeSurahName
              ? `QS. ${activeSurahName}, AL-Quran, Terjemahan Indonesia, Tafsir`
              : 'AL-Quran, Terjemahan Indonesia, Tafsir'}
          </span>
          <span
            aria-hidden="true"
            className="inline-flex items-center max-w-full whitespace-nowrap text-[15px] sm:text-lg font-bold tracking-tight text-[#6B4423] dark:text-emerald-300"
          >
            <span className="truncate">{activePhrase.slice(0, charCount)}</span>
            <span className="inline-block w-[2px] h-[1.05em] ml-0.5 rounded-xs bg-[#6B4423] dark:bg-emerald-300 animate-pulse shrink-0" />
          </span>
        </button>

        {/* Desktop Nav + Glass Search Trigger */}
        <div className="hidden md:flex items-center gap-6">
          <nav aria-label="Navigasi utama" className="flex items-center gap-6">
            {navItems.map((item) => {
              const isActive = item.id === 'bookmarks' ? lastReadOpen : !lastReadOpen && activePage === item.id;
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

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleSearch}
              aria-expanded={searchOpen}
              aria-label={searchOpen ? 'Tutup pencarian surah' : 'Cari surah'}
              className={`inline-flex items-center justify-center w-10 h-10 rounded-full transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B4423] ${
                searchOpen
                  ? 'ios-glass-inset text-[#6B4423] dark:text-emerald-300'
                  : 'text-[#575047] hover:text-[#1C1917] hover:bg-[#EFEAE0]/60 dark:text-[#A8A298] dark:hover:text-[#EFECE6] dark:hover:bg-white/10'
              }`}
            >
              <Search className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => handleNavClick('settings')}
              aria-label="Pengaturan"
              title="Pengaturan"
              aria-current={activePage === 'settings' ? 'page' : undefined}
              className={`inline-flex items-center justify-center w-10 h-10 rounded-full transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B4423] ${
                activePage === 'settings'
                  ? 'ios-glass-inset text-[#6B4423] dark:text-emerald-300'
                  : 'text-[#575047] hover:text-[#1C1917] hover:bg-[#EFEAE0]/60 dark:text-[#A8A298] dark:hover:text-[#EFECE6] dark:hover:bg-white/10'
              }`}
            >
              <Settings className="w-[18px] h-[18px]" />
            </button>
          </div>
        </div>

        {/* Mobile Triggers: Search, Settings (gear), Menu (three dots) */}
        <div className="flex md:hidden items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onToggleSearch();
            }}
            aria-expanded={searchOpen}
            aria-label={searchOpen ? 'Tutup pencarian surah' : 'Cari surah'}
            className={`inline-flex items-center justify-center w-10 h-10 rounded-full transition-colors ${
              searchOpen
                ? 'ios-glass-inset text-[#6B4423] dark:text-emerald-300'
                : 'text-[#1C1917] dark:text-[#EFECE6] hover:bg-black/5 dark:hover:bg-white/10'
            }`}
          >
            <Search className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => handleNavClick('settings')}
            aria-label="Pengaturan"
            aria-current={activePage === 'settings' ? 'page' : undefined}
            className={`inline-flex items-center justify-center w-10 h-10 rounded-full transition-colors ${
              activePage === 'settings'
                ? 'ios-glass-inset text-[#6B4423] dark:text-emerald-300'
                : 'text-[#1C1917] dark:text-[#EFECE6] hover:bg-black/5 dark:hover:bg-white/10'
            }`}
          >
            <Settings className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? 'Tutup menu' : 'Buka menu'}
            className={`inline-flex items-center justify-center w-10 h-10 rounded-full transition-colors ${
              mobileMenuOpen
                ? 'ios-glass-inset text-[#6B4423] dark:text-emerald-300'
                : 'text-[#1C1917] dark:text-[#EFECE6] hover:bg-black/5 dark:hover:bg-white/10'
            }`}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <MoreVertical className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Expandable Glass Smart Search Bar with Enter Submit + Live Suggestions */}
      {searchOpen && (
        <div className="border-t border-[#D6CEBE]/50 dark:border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5">
            <div className="relative max-w-2xl mx-auto">
              <form onSubmit={handleFormSubmit} className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search
                    aria-hidden="true"
                    className="w-4 h-4 text-[#575047] dark:text-[#A8A298] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  />
                  <input
                    ref={searchInputRef}
                    type="search"
                    enterKeyHint="search"
                    value={searchQuery}
                    onChange={(e) => onSearchChange(e.target.value)}
                    onKeyDown={handleInputKeyDown}
                    placeholder="Cari surah, arti, topik, atau ayat (mis. gua, rezeki, 2:255)"
                    aria-label="Cari surah atau ayat"
                    className="w-full pl-10 pr-10 py-2 min-h-[42px] text-sm font-medium ios-glass-inset text-[#1C1917] dark:text-[#EFECE6] placeholder:text-[#787066] dark:placeholder:text-[#8E887E] rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#6B4423] dark:focus:ring-emerald-500"
                  />
                  {hasQuery && (
                    <button
                      type="button"
                      onClick={() => {
                        onSearchChange('');
                        searchInputRef.current?.focus();
                      }}
                      aria-label="Hapus kata kunci"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#6B6257] hover:text-[#1C1917] dark:text-[#9C968B] dark:hover:text-[#EFECE6]"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <button
                  type="submit"
                  className="px-4 py-2 min-h-[42px] text-xs font-semibold text-white bg-[#6B4423] hover:bg-[#54341A] dark:bg-emerald-700 dark:hover:bg-emerald-600 rounded-xl shadow-xs transition-all active:scale-[0.985] whitespace-nowrap shrink-0"
                >
                  Cari
                </button>

                <button
                  type="button"
                  onClick={onCloseSearch}
                  aria-label="Tutup kolom pencarian"
                  className="px-2.5 py-2 min-h-[42px] text-xs font-medium text-[#575047] dark:text-[#A8A298] hover:text-[#1C1917] dark:hover:text-[#EFECE6] rounded-xl transition-colors whitespace-nowrap shrink-0"
                >
                  Tutup
                </button>
              </form>

              {/* Smart Live Quick-Match Glass Dropdown */}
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
                        className={`w-full px-4 py-2.5 min-h-[44px] flex items-center justify-between gap-3 text-left transition-colors ${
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

      {/* Mobile Frosted Glass Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-[#D6CEBE]/50 dark:border-white/10 px-4 py-3 space-y-1.5">
          {navItems.map((item) => {
            const isActive = item.id === 'bookmarks' ? lastReadOpen : !lastReadOpen && activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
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

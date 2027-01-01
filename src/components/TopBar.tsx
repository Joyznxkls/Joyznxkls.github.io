import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { ArrowRight, CornerDownRight, MoreVertical, Search, Settings, X } from 'lucide-react';
import type { SmartSearchMatch } from '../utils/smartSearch';

export type ActivePage = 'catalog' | 'reader' | 'settings';

interface TopBarProps {
  activePage: ActivePage;
  activeSurahName?: string;
  activeSurahTotalAyat?: number;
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
  onJumpToAyat?: (ayatNomor: number) => void;
}

const BRAND_PHRASES = ['AL-Quran', 'Terjemahan Indonesia', 'Tafsir'] as const;

export function TopBar({
  activePage,
  activeSurahName,
  activeSurahTotalAyat,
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
  onJumpToAyat,
}: TopBarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const [jumpInput, setJumpInput] = useState('');
  const [jumpError, setJumpError] = useState<string | null>(null);
  const [phraseIndex, setPhraseIndex] = useState(0);
  const [charCount, setCharCount] = useState<number>(BRAND_PHRASES[0].length);
  const [isDeleting, setIsDeleting] = useState(false);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const jumpInputRef = useRef<HTMLInputElement | null>(null);

  const isReadingSurah = activePage === 'reader' && Boolean(activeSurahName);

  const navItems: { id: 'catalog' | 'last-read'; label: string }[] = [
    { id: 'catalog', label: 'Daftar Surah' },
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
    if (searchOpen) {
      const timer = window.setTimeout(() => {
        searchInputRef.current?.focus();
      }, 20);
      return () => window.clearTimeout(timer);
    }
    setHighlightedIndex(-1);
    setJumpInput('');
    setJumpError(null);
  }, [searchOpen]);

  useEffect(() => {
    setJumpInput('');
    setJumpError(null);
  }, [activeSurahName, activeSurahTotalAyat]);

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

  const handleNavClick = (id: 'catalog' | 'last-read' | 'settings') => {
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

  const canJumpAyat =
    activePage === 'reader' && typeof activeSurahTotalAyat === 'number' && activeSurahTotalAyat > 0 && Boolean(onJumpToAyat);

  const handleJumpSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canJumpAyat || !activeSurahTotalAyat || !onJumpToAyat) return;

    const parsed = Number.parseInt(jumpInput.trim(), 10);
    if (!Number.isFinite(parsed) || parsed < 1 || parsed > activeSurahTotalAyat) {
      setJumpError(`Masukkan ayat 1 sampai ${activeSurahTotalAyat}.`);
      jumpInputRef.current?.focus();
      return;
    }

    jumpInputRef.current?.blur();
    setJumpInput('');
    setJumpError(null);
    onJumpToAyat(parsed);
  };

  const hasQuery = searchQuery.trim().length > 0;
  const searchOpenLabel = canJumpAyat ? 'Tutup pencarian dan loncat ayat' : 'Tutup pencarian surah';
  const searchClosedLabel = canJumpAyat ? 'Cari surah atau loncat ayat' : 'Cari surah';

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
            {isReadingSurah ? (
              <span className="truncate">QS. {activeSurahName}</span>
            ) : (
              <>
                <span className="truncate">{activePhrase.slice(0, charCount)}</span>
                <span className="inline-block w-[2px] h-[1.05em] ml-0.5 rounded-xs bg-[#6B4423] dark:bg-emerald-300 animate-pulse shrink-0" />
              </>
            )}
          </span>
        </button>

        {/* Desktop Nav + Glass Search Trigger */}
        <div className="hidden md:flex items-center gap-6">
          <nav aria-label="Navigasi utama" className="flex items-center gap-6">
            {navItems.map((item) => {
              const isActive = item.id === 'last-read' ? lastReadOpen : !lastReadOpen && activePage === item.id;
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
              aria-label={searchOpen ? searchOpenLabel : searchClosedLabel}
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
            aria-label={searchOpen ? searchOpenLabel : searchClosedLabel}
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

              {canJumpAyat && activeSurahTotalAyat && (
                <div className="mt-2.5 pt-2.5 border-t border-[#D6CEBE]/45 dark:border-white/10">
                  <form
                    onSubmit={handleJumpSubmit}
                    className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2"
                  >
                    <label
                      htmlFor="topbar-jump-ayat"
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#575047] dark:text-[#A8A298] min-w-0"
                    >
                      <CornerDownRight
                        aria-hidden="true"
                        className="w-3.5 h-3.5 text-[#6B4423] dark:text-emerald-400 shrink-0"
                      />
                      <span className="truncate">
                        Loncat ayat{activeSurahName ? ` ${activeSurahName}` : ''}{' '}
                        <span className="text-[#787066] dark:text-[#8E887E] tabular-nums">
                          (1–{activeSurahTotalAyat})
                        </span>
                      </span>
                    </label>

                    <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
                      <input
                        id="topbar-jump-ayat"
                        ref={jumpInputRef}
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        enterKeyHint="go"
                        autoComplete="off"
                        value={jumpInput}
                        onChange={(e) => {
                          const digitsOnly = e.target.value.replace(/\D/g, '');
                          setJumpInput(digitsOnly);
                          if (jumpError) setJumpError(null);
                        }}
                        placeholder={`No. ayat (1–${activeSurahTotalAyat})`}
                        aria-invalid={Boolean(jumpError)}
                        aria-describedby={jumpError ? 'topbar-jump-ayat-error' : undefined}
                        className={`flex-1 sm:w-36 px-3 py-1.5 min-h-[38px] text-sm font-medium tabular-nums ios-glass-inset text-[#1C1917] dark:text-[#EFECE6] placeholder:text-[#787066] dark:placeholder:text-[#8E887E] rounded-xl focus:outline-none focus:ring-2 ${
                          jumpError
                            ? 'ring-1 ring-red-500/70 focus:ring-red-500'
                            : 'focus:ring-[#6B4423] dark:focus:ring-emerald-500'
                        }`}
                      />
                      <button
                        type="submit"
                        className="px-3.5 py-1.5 min-h-[38px] text-xs font-semibold text-white bg-[#6B4423] hover:bg-[#54341A] dark:bg-emerald-700 dark:hover:bg-emerald-600 rounded-xl shadow-xs transition-all active:scale-[0.985] whitespace-nowrap shrink-0"
                      >
                        Loncat
                      </button>
                    </div>
                  </form>
                  {jumpError && (
                    <p
                      id="topbar-jump-ayat-error"
                      role="alert"
                      className="mt-1.5 text-xs font-medium text-red-700 dark:text-red-400"
                    >
                      {jumpError}
                    </p>
                  )}
                </div>
              )}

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
            const isActive = item.id === 'last-read' ? lastReadOpen : !lastReadOpen && activePage === item.id;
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

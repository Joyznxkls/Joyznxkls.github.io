import { memo } from 'react';
import { RotateCcw } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { prefetchSurahWithTafsir } from '../services/quranApi';
import type { SmartSearchMatch } from '../utils/smartSearch';
import { PWAInstallButton } from './PWAInstallButton';

interface SurahCatalogViewProps {
  smartMatches: SmartSearchMatch[];
  loading: boolean;
  error: string | null;
  searchQuery: string;
  onClearSearch: () => void;
  onRetry: () => void;
  onSelectSurah: (nomor: number, ayat?: number) => void;
}

export const SurahCatalogView = memo(function SurahCatalogView({
  smartMatches,
  loading,
  error,
  searchQuery,
  onClearSearch,
  onRetry,
  onSelectSurah,
}: SurahCatalogViewProps) {
  const { isInstallable, isInstalled, isIOS } = usePWAInstall();
  const hasQuery = searchQuery.trim().length > 0;

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-3 sm:py-5">
      {!isInstalled && (isInstallable || isIOS) && (
        <div className="mb-3 rounded-[16px] ios-glass px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
          <p className="text-xs sm:text-sm text-[#292524] dark:text-[#DDD8CE]">
            Pasang <strong>Tenda Berbagi Kasih</strong> ke layar utama HP agar bisa dibuka cepat
            seperti aplikasi.
          </p>
          <PWAInstallButton />
        </div>
      )}

      {hasQuery && !loading && !error && (
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 px-1">
          <p className="text-xs sm:text-sm text-[#575047] dark:text-[#A8A298] tabular-nums">
            Hasil untuk <span className="font-semibold text-[#1C1917] dark:text-[#EFECE6]">&ldquo;{searchQuery.trim()}&rdquo;</span>
            <span aria-hidden="true"> · </span>
            <span>{smartMatches.length} surah ditemukan</span>
          </p>
          <button
            type="button"
            onClick={onClearSearch}
            className="text-xs font-semibold text-[#6B4423] dark:text-emerald-300 hover:underline"
          >
            Tampilkan semua
          </button>
        </div>
      )}

      {/* Catalog Grid / States */}
      {loading && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-2.5" aria-busy="true">
          {Array.from({ length: 12 }).map((_, idx) => (
            <div
              key={idx}
              className="h-[60px] rounded-[16px] ios-glass px-3.5 py-2.5 flex items-center justify-between gap-3 animate-pulse"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-[#E4DDD0]/70 dark:bg-white/10" />
                <div className="space-y-1.5">
                  <div className="h-3.5 w-24 bg-[#E4DDD0]/70 dark:bg-white/10 rounded" />
                  <div className="h-2.5 w-32 bg-[#EAE3D5]/60 dark:bg-white/5 rounded" />
                </div>
              </div>
              <div className="h-6 w-14 bg-[#E4DDD0]/70 dark:bg-white/10 rounded" />
            </div>
          ))}
        </div>
      )}

      {!loading && error && (
        <div className="rounded-[24px] ios-glass p-8 text-center space-y-4">
          <p className="text-base font-semibold text-red-900 dark:text-red-200">
            Gagal memuat daftar surah Al-Qur&apos;an
          </p>
          <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] bg-[#6B4423] hover:bg-[#54341A] dark:bg-emerald-700 dark:hover:bg-emerald-600 text-white text-sm font-medium rounded-xl transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            Coba Muat Ulang
          </button>
        </div>
      )}

      {!loading && !error && smartMatches.length === 0 && (
        <div className="rounded-[24px] ios-glass p-10 text-center space-y-3">
          <p className="text-xl font-bold text-[#1C1917] dark:text-[#EFECE6]">
            Surah tidak ditemukan
          </p>
          <p className="text-sm text-[#4A443C] dark:text-[#B8B2A6] max-w-md mx-auto">
            Coba cari dengan arti atau tema seperti &ldquo;gua&rdquo;, &ldquo;rezeki&rdquo;,
            &ldquo;ayat kursi&rdquo;, atau nomor ayat seperti &ldquo;2:255&rdquo;.
          </p>
          <button
            type="button"
            onClick={onClearSearch}
            className="inline-flex items-center px-4 py-2.5 min-h-[42px] text-sm font-semibold text-[#6B4423] dark:text-emerald-300 ios-glass-inset rounded-xl"
          >
            Tampilkan Semua Surah
          </button>
        </div>
      )}

      {!loading && !error && smartMatches.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-2.5">
          {smartMatches.map(({ surah, targetAyat, matchHint }) => (
            <button
              key={surah.nomor}
              type="button"
              onMouseEnter={() => prefetchSurahWithTafsir(surah.nomor)}
              onFocus={() => prefetchSurahWithTafsir(surah.nomor)}
              onClick={() => onSelectSurah(surah.nomor, targetAyat)}
              className="cv-card group text-left rounded-[16px] ios-glass ios-glass-interactive px-3.5 py-2.5 sm:px-4 sm:py-3 flex items-center justify-between gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B4423]"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-8 h-8 rounded-lg ios-glass-inset flex items-center justify-center text-[11px] font-bold text-[#855E2A] dark:text-amber-400 tabular-nums shrink-0 transition-colors">
                  {surah.nomor}
                </span>

                <div className="min-w-0">
                  <h2 className="text-[14.5px] sm:text-[15.5px] font-bold leading-tight text-[#1C1917] dark:text-[#F5F2EB] group-hover:text-[#6B4423] dark:group-hover:text-emerald-300 transition-colors truncate">
                    {surah.namaLatin}
                  </h2>
                  <p className="text-[11px] font-medium text-[#6B6257] dark:text-[#9C968B] truncate mt-0.5 tabular-nums leading-snug">
                    {surah.arti} · {surah.tempatTurun} · {surah.jumlahAyat} ayat
                  </p>
                  {hasQuery && matchHint && (
                    <p className="text-[10.5px] font-medium text-[#6B4423] dark:text-emerald-300 truncate mt-0.5 leading-snug">
                      {matchHint}
                    </p>
                  )}
                </div>
              </div>

              <span
                aria-label={surah.nama}
                dir="ltr"
                className="font-surah-name text-[30px] sm:text-[34px] leading-none text-[#6B4423] dark:text-emerald-300 shrink-0 pl-1 select-none"
              >
                {String(surah.nomor).padStart(3, '0')}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
});

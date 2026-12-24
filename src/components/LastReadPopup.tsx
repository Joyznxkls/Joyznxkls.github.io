import { useEffect } from 'react';
import { Bookmark, BookOpen, Trash2, X } from 'lucide-react';
import type { LastReadState } from '../types/quran';

interface LastReadPopupProps {
  open: boolean;
  lastRead: LastReadState | null;
  onClose: () => void;
  onContinue: (surahNomor: number, ayatNomor: number) => void;
  onClearLastRead: () => void;
  onBrowseSurahs: () => void;
}

export function LastReadPopup({
  open,
  lastRead,
  onClose,
  onContinue,
  onClearLastRead,
  onBrowseSurahs,
}: LastReadPopupProps) {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/35 dark:bg-black/55 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="last-read-popup-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-[24px] ios-glass-bar border p-5 sm:p-6 shadow-2xl space-y-5"
      >
        <div className="flex items-center justify-between gap-3">
          <h2
            id="last-read-popup-title"
            className="text-sm font-semibold tracking-wide text-[#6B6257] dark:text-[#A8A298]"
          >
            Terakhir Dibaca
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup popup terakhir dibaca"
            className="inline-flex items-center justify-center w-8 h-8 rounded-full text-[#575047] dark:text-[#A8A298] hover:text-[#1C1917] dark:hover:text-[#EFECE6] hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {lastRead ? (
          <>
            <div className="text-center py-2 space-y-1.5">
              <p
                aria-label={lastRead.surahArabic}
                dir="ltr"
                className="font-surah-name text-[44px] leading-[1.2] text-[#6B4423] dark:text-emerald-300 select-none"
              >
                {String(lastRead.surahNomor).padStart(3, '0')}
              </p>
              <p className="text-lg sm:text-xl font-bold text-[#1C1917] dark:text-[#F5F2EB]">
                {lastRead.surahName}
              </p>
              <p className="text-sm font-medium text-[#6B6257] dark:text-[#A8A298] tabular-nums">
                Ayat {lastRead.ayatNomor}
              </p>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => onContinue(lastRead.surahNomor, lastRead.ayatNomor)}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[46px] bg-[#6B4423] hover:bg-[#54341A] dark:bg-emerald-700 dark:hover:bg-emerald-600 text-white text-sm font-semibold rounded-xl shadow-xs transition-all active:scale-[0.985]"
              >
                <BookOpen className="w-4 h-4" />
                <span>Lanjutkan Membaca</span>
              </button>

              <div className="flex items-center justify-between gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={onClearLastRead}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-red-700 dark:text-red-400 hover:bg-red-500/10 rounded-xl transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Hapus Riwayat</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-3.5 py-2 text-xs font-medium text-[#575047] dark:text-[#A8A298] hover:text-[#1C1917] dark:hover:text-[#EFECE6] hover:bg-black/5 dark:hover:bg-white/10 rounded-xl transition-colors"
                >
                  Tutup
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="text-center py-2 space-y-4">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl ios-glass-inset text-[#6B4423] dark:text-emerald-300">
              <Bookmark className="w-5 h-5" />
            </div>
            <div className="space-y-1.5">
              <p className="text-base font-bold text-[#1C1917] dark:text-[#F5F2EB]">
                Belum ada riwayat bacaan
              </p>
              <p className="text-xs sm:text-sm text-[#6B6257] dark:text-[#A8A298] leading-relaxed">
                Saat membaca surah, ketuk menu titik tiga pada ayat lalu pilih{' '}
                <strong>Tandai Ayat</strong> untuk menyimpannya di sini.
              </p>
            </div>
            <button
              type="button"
              onClick={onBrowseSurahs}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] bg-[#6B4423] hover:bg-[#54341A] dark:bg-emerald-700 dark:hover:bg-emerald-600 text-white text-sm font-semibold rounded-xl shadow-xs transition-all active:scale-[0.985]"
            >
              <span>Buka Daftar Surah</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

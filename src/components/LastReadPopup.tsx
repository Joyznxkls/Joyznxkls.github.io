import { useEffect } from 'react';
import { Bookmark, BookOpen, X } from 'lucide-react';
import type { LastReadState } from '../types/quran';

interface LastReadPopupProps {
  open: boolean;
  lastRead: LastReadState | null;
  onClose: () => void;
  onContinue: (surahNomor: number, ayatNomor: number) => void;
  onBrowseSurahs: () => void;
}

export function LastReadPopup({
  open,
  lastRead,
  onClose,
  onContinue,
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
        className="w-full max-w-[300px] sm:max-w-[320px] rounded-[20px] ios-glass-bar border p-4 sm:p-5 shadow-2xl space-y-3"
      >
        <div className="flex items-center justify-between gap-2">
          <h2
            id="last-read-popup-title"
            className="text-xs font-semibold tracking-wide text-[#6B6257] dark:text-[#A8A298]"
          >
            Terakhir Dibaca
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup popup terakhir dibaca"
            className="inline-flex items-center justify-center w-7 h-7 -mr-1 rounded-full text-[#575047] dark:text-[#A8A298] hover:text-[#1C1917] dark:hover:text-[#EFECE6] hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {lastRead ? (
          <>
            <div className="text-center py-1 space-y-0.5">
              <p
                aria-label={lastRead.surahArabic}
                dir="ltr"
                className="font-surah-name text-[38px] leading-[1.15] text-[#6B4423] dark:text-emerald-300 select-none"
              >
                {String(lastRead.surahNomor).padStart(3, '0')}
              </p>
              <p className="text-base sm:text-lg font-bold text-[#1C1917] dark:text-[#F5F2EB]">
                {lastRead.surahName}
              </p>
              <p className="text-xs sm:text-sm font-medium text-[#6B6257] dark:text-[#A8A298] tabular-nums">
                Ayat {lastRead.ayatNomor}
              </p>
            </div>

            <button
              type="button"
              onClick={() => onContinue(lastRead.surahNomor, lastRead.ayatNomor)}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[42px] bg-[#6B4423] hover:bg-[#54341A] dark:bg-emerald-700 dark:hover:bg-emerald-600 text-white text-sm font-semibold rounded-xl shadow-xs transition-all active:scale-[0.985]"
            >
              <BookOpen className="w-4 h-4" />
              <span>Lanjutkan Membaca</span>
            </button>
          </>
        ) : (
          <div className="text-center py-1 space-y-3">
            <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl ios-glass-inset text-[#6B4423] dark:text-emerald-300">
              <Bookmark className="w-4 h-4" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-bold text-[#1C1917] dark:text-[#F5F2EB]">
                Belum ada tanda bacaan
              </p>
              <p className="text-xs text-[#6B6257] dark:text-[#A8A298] leading-relaxed">
                Ketuk ayat saat membaca lalu pilih{' '}
                <strong>Tandai Terakhir Dibaca</strong>.
              </p>
            </div>
            <button
              type="button"
              onClick={onBrowseSurahs}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[42px] bg-[#6B4423] hover:bg-[#54341A] dark:bg-emerald-700 dark:hover:bg-emerald-600 text-white text-sm font-semibold rounded-xl shadow-xs transition-all active:scale-[0.985]"
            >
              <span>Buka Daftar Surah</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

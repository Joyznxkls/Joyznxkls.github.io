import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { SurahSummary } from '../types/quran';

interface JumpSurahAyatModalProps {
  open: boolean;
  surahs: SurahSummary[];
  currentSurahNomor: number;
  onClose: () => void;
  onJump: (surahNomor: number, ayatNomor: number) => void;
}

export function JumpSurahAyatModal({
  open,
  surahs,
  currentSurahNomor,
  onClose,
  onJump,
}: JumpSurahAyatModalProps) {
  const [ayatInput, setAyatInput] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const ayatInputRef = useRef<HTMLInputElement | null>(null);

  const currentSurah = useMemo(
    () => surahs.find((s) => s.nomor === currentSurahNomor) ?? null,
    [surahs, currentSurahNomor]
  );

  useEffect(() => {
    if (!open) return;
    setAyatInput('');
    setErrorMsg(null);

    const focusTimer = window.setTimeout(() => {
      ayatInputRef.current?.focus();
    }, 40);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, currentSurahNomor, onClose]);

  if (!open) return null;

  const maxAyat = currentSurah?.jumlahAyat ?? 286;
  const surahLabel = currentSurah
    ? `QS. ${currentSurah.namaLatin}`
    : `Surah ${currentSurahNomor}`;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const raw = ayatInput.trim();
    if (!raw) {
      ayatInputRef.current?.focus();
      setErrorMsg(`Isi nomor ayat 1–${maxAyat}`);
      return;
    }
    const parsed = Number.parseInt(raw, 10);
    if (!Number.isFinite(parsed) || parsed < 1 || parsed > maxAyat) {
      setErrorMsg(`Nomor ayat harus 1–${maxAyat}`);
      ayatInputRef.current?.focus();
      return;
    }
    onJump(currentSurahNomor, parsed);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/28 dark:bg-black/52 backdrop-blur-[2px] bottom-sheet-backdrop-enter"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="jump-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[292px] rounded-[20px] ios-glass-bar border shadow-2xl overflow-hidden modal-pop-enter"
      >
        <div className="flex items-center justify-between gap-2 px-4 pt-3.5 pb-2">
          <div className="min-w-0">
            <h2
              id="jump-modal-title"
              className="text-sm font-bold text-[#1C1917] dark:text-[#EFECE6] truncate"
            >
              Lompat Ayat
            </h2>
            <p className="text-[11px] font-medium text-[#6B6257] dark:text-[#9C968B] tabular-nums truncate">
              {surahLabel} · {maxAyat} ayat
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="inline-flex items-center justify-center w-7 h-7 rounded-full text-[#6B6257] dark:text-[#9C968B] hover:text-[#1C1917] dark:hover:text-[#EFECE6] hover:bg-black/5 dark:hover:bg-white/10 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="px-4 pt-1 pb-4 space-y-1.5">
          <div className="flex items-center gap-2">
            <input
              ref={ayatInputRef}
              id="jump-modal-ayat-input"
              type="number"
              inputMode="numeric"
              min={1}
              max={maxAyat}
              value={ayatInput}
              onChange={(e) => {
                setAyatInput(e.target.value);
                if (errorMsg) setErrorMsg(null);
              }}
              aria-label={`Nomor ayat tujuan, 1 sampai ${maxAyat}`}
              placeholder={`1 – ${maxAyat}`}
              className="flex-1 px-3 py-2 min-h-[40px] text-sm font-semibold tabular-nums ios-glass-inset text-[#1C1917] dark:text-[#EFECE6] placeholder:text-[#8A8176] dark:placeholder:text-[#7E786E] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6B4423]/65 dark:focus:ring-emerald-400/65"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center px-4 py-2 min-h-[40px] bg-[#6B4423] hover:bg-[#54341A] dark:bg-emerald-700 dark:hover:bg-emerald-600 text-white text-xs sm:text-sm font-semibold rounded-xl transition-colors shrink-0"
            >
              Lompat
            </button>
          </div>
          {errorMsg && (
            <p className="text-[11px] text-red-700 dark:text-red-300 px-0.5">{errorMsg}</p>
          )}
        </form>
      </div>
    </div>
  );
}

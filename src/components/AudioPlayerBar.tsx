import { Pause, Play, SkipBack, SkipForward, Volume2, X } from 'lucide-react';
import { QARI_OPTIONS, type QariCode } from '../types/quran';

export interface ActiveAudioTrack {
  surahNomor: number;
  surahName: string;
  ayatNomor: number | null; // null means full surah audio
  totalAyat: number;
  src: string;
  qari: QariCode;
}

interface AudioPlayerBarProps {
  track: ActiveAudioTrack | null;
  isPlaying: boolean;
  progress: number;
  duration: number;
  autoAdvance: boolean;
  onTogglePlay: () => void;
  onSeek: (time: number) => void;
  onPrevAyat: () => void;
  onNextAyat: () => void;
  onToggleAutoAdvance: () => void;
  onClose: () => void;
}

function formatSeconds(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const mins = Math.floor(sec / 60);
  const secs = Math.floor(sec % 60);
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function AudioPlayerBar({
  track,
  isPlaying,
  progress,
  duration,
  autoAdvance,
  onTogglePlay,
  onSeek,
  onPrevAyat,
  onNextAyat,
  onToggleAutoAdvance,
  onClose,
}: AudioPlayerBarProps) {
  if (!track) return null;

  const qariName = QARI_OPTIONS.find((q) => q.code === track.qari)?.name ?? 'Qari';
  const titleLabel =
    track.ayatNomor !== null
      ? `QS. ${track.surahName} : Ayat ${track.ayatNomor}`
      : `QS. ${track.surahName} (Surah Penuh)`;

  return (
    <div
      role="region"
      aria-label="Pemutar audio murottal"
      className="fixed bottom-3 inset-x-3 sm:inset-x-6 z-40 max-w-5xl mx-auto rounded-[24px] ios-glass-bar border"
    >
      <div className="px-3.5 sm:px-5 py-2.5 flex items-center justify-between gap-3 sm:gap-4">
        {/* Track Info */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="hidden sm:flex items-center justify-center w-9 h-9 rounded-xl bg-[#6B4423]/12 dark:bg-emerald-900/35 text-[#6B4423] dark:text-emerald-300 shrink-0">
            <Volume2 className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-semibold text-[#1C1917] dark:text-[#EFECE6] truncate tabular-nums">
              {titleLabel}
            </p>
            <p className="text-[11px] text-[#6B6257] dark:text-[#9C968B] truncate">{qariName}</p>
          </div>
        </div>

        {/* Playback Controls + Scrubber */}
        <div className="flex items-center gap-1.5 sm:gap-3 flex-1 max-w-md">
          {track.ayatNomor !== null && (
            <button
              type="button"
              onClick={onPrevAyat}
              disabled={track.ayatNomor <= 1}
              aria-label="Ayat sebelumnya"
              className="p-2 rounded-full text-[#575047] dark:text-[#A8A298] hover:text-[#1C1917] dark:hover:text-[#EFECE6] hover:bg-black/5 dark:hover:bg-white/10 disabled:opacity-35 transition-colors"
            >
              <SkipBack className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? 'Jeda audio' : 'Putar audio'}
            className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-[#6B4423] hover:bg-[#54341A] dark:bg-emerald-700 dark:hover:bg-emerald-600 text-white shadow-xs transition-all active:scale-95 shrink-0"
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
          </button>

          {track.ayatNomor !== null && (
            <button
              type="button"
              onClick={onNextAyat}
              disabled={track.ayatNomor >= track.totalAyat}
              aria-label="Ayat berikutnya"
              className="p-2 rounded-full text-[#575047] dark:text-[#A8A298] hover:text-[#1C1917] dark:hover:text-[#EFECE6] hover:bg-black/5 dark:hover:bg-white/10 disabled:opacity-35 transition-colors"
            >
              <SkipForward className="w-4 h-4" />
            </button>
          )}

          <div className="hidden sm:flex items-center gap-2 flex-1 min-w-0">
            <span className="text-[11px] text-[#6B6257] dark:text-[#9C968B] tabular-nums w-9 text-right">
              {formatSeconds(progress)}
            </span>
            <input
              type="range"
              min={0}
              max={duration || 1}
              step={0.2}
              value={Math.min(progress, duration || 1)}
              onChange={(e) => onSeek(Number(e.target.value))}
              aria-label="Posisi audio"
              className="w-full accent-[#6B4423] dark:accent-emerald-500 cursor-pointer"
            />
            <span className="text-[11px] text-[#6B6257] dark:text-[#9C968B] tabular-nums w-9">
              {formatSeconds(duration)}
            </span>
          </div>
        </div>

        {/* Auto-advance & Close */}
        <div className="flex items-center gap-1.5 shrink-0">
          {track.ayatNomor !== null && (
            <button
              type="button"
              onClick={onToggleAutoAdvance}
              className={`hidden md:inline-flex items-center px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                autoAdvance
                  ? 'border-[#6B4423]/50 bg-[#6B4423]/12 text-[#6B4423] dark:border-emerald-500/50 dark:bg-emerald-900/35 dark:text-emerald-300'
                  : 'border-[#D6CEBE]/60 dark:border-white/10 text-[#575047] dark:text-[#9C968B]'
              }`}
            >
              Lanjut Otomatis
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pemutar audio"
            className="p-2 rounded-full text-[#575047] dark:text-[#A8A298] hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

import { memo } from 'react';
import type { LastReadState } from '../types/quran';

interface HomeScreenProps {
  lastRead: LastReadState | null;
  bookmarksCount: number;
  syncUsername: string | null;
  onStartReading: () => void;
  onOpenLastRead: () => void;
  onOpenBookmarks: () => void;
  onOpenSettings: () => void;
}

function OpenQuranMark({ className = 'w-10 h-6' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 36"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M32 10C25 6 15 6 7 9v18c8-3 18-3 25 1 7-4 17-4 25-1V9c-8-3-18-3-25 1Z"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinejoin="round"
        fill="currentColor"
        fillOpacity="0.16"
      />
      <path
        d="M32 10v18"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M17 33l15-5 15 5"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export const HomeScreen = memo(function HomeScreen({
  lastRead,
  bookmarksCount,
  syncUsername,
  onStartReading,
  onOpenLastRead,
  onOpenBookmarks,
  onOpenSettings,
}: HomeScreenProps) {
  const menuItems: { label: string; onClick: () => void; ariaLabel?: string }[] = [
    {
      label: "BACA QUR'AN",
      onClick: onStartReading,
      ariaLabel: "Baca Al-Qur'an, buka daftar surah",
    },
    {
      label: 'TERAKHIR BACA',
      onClick: onOpenLastRead,
      ariaLabel: lastRead
        ? `Terakhir dibaca: QS. ${lastRead.surahName} ayat ${lastRead.ayatNomor}`
        : 'Terakhir dibaca',
    },
    {
      label: bookmarksCount > 0 ? `AYAT TERSIMPAN (${bookmarksCount})` : 'AYAT TERSIMPAN',
      onClick: onOpenBookmarks,
      ariaLabel: `Ayat tersimpan (${bookmarksCount} ayat)`,
    },
    {
      label: 'PENGATURAN',
      onClick: onOpenSettings,
      ariaLabel: 'Buka pengaturan dan sinkronisasi cloud',
    },
  ];

  return (
    <section
      aria-label="Menu utama AL-Quran Tenda Berbagi Kasih"
      className="min-h-[100svh] flex flex-col items-center justify-center px-6 py-12 select-none"
    >
      <div className="w-full max-w-[292px] sm:max-w-[304px] flex flex-col items-center">
        {/* Calligraphic Al-Qur'an Emblem */}
        <div className="flex flex-col items-center text-center mb-9 sm:mb-10">
          <p
            lang="ar"
            dir="rtl"
            className="font-arabic text-[40px] sm:text-[46px] font-bold leading-[1.2] text-[#5B3A1E] dark:text-[#EFECE6]"
          >
            القرآن الكريم
          </p>
          <OpenQuranMark className="w-11 h-6 mt-1 text-[#855E2A] dark:text-emerald-400" />
          <p className="mt-2.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#7A6B58] dark:text-[#A8A298]">
            Tenda Berbagi Kasih
          </p>
        </div>

        {/* Crisp Vertical Menu Stack matching reference layout */}
        <nav aria-label="Menu utama" className="w-full space-y-3">
          {menuItems.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={item.onClick}
              aria-label={item.ariaLabel}
              className="home-menu-btn w-full min-h-[48px] px-5 py-3 rounded-xl text-[13px] font-semibold tracking-[0.12em] uppercase tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B4423] dark:focus-visible:ring-emerald-400"
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="mt-8 flex flex-col items-center gap-2 text-center">
          <button
            type="button"
            onClick={onOpenSettings}
            className="text-[11.5px] font-semibold text-[#6B4423] dark:text-emerald-300 hover:underline underline-offset-4 transition-colors"
          >
            {syncUsername
              ? `Cloud aktif · @${syncUsername}`
              : 'Simpan ke Cloud · Gratis tanpa email'}
          </button>
          <p className="text-[11px] font-medium tracking-wide text-[#7D7264] dark:text-[#8E887E] tabular-nums">
            114 Surah · 30 Juz · Kemenag RI
          </p>
        </div>
      </div>
    </section>
  );
});

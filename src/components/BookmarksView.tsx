import { useState } from 'react';
import { Bookmark, BookOpen, Cloud, Trash2 } from 'lucide-react';
import type { BookmarkItem, ReadingPreferences } from '../types/quran';
import { TajwidText } from './TajwidText';

interface BookmarksViewProps {
  bookmarks: BookmarkItem[];
  prefs: ReadingPreferences;
  onOpenAyat: (surahNomor: number, ayatNomor: number) => void;
  onRemoveBookmark: (id: string) => void;
  onClearAllBookmarks: () => void;
  onBrowseSurahs: () => void;
  syncUsername: string | null;
  onOpenCloudSync: () => void;
}

export function BookmarksView({
  bookmarks,
  prefs,
  onOpenAyat,
  onRemoveBookmark,
  onClearAllBookmarks,
  onBrowseSurahs,
  syncUsername,
  onOpenCloudSync,
}: BookmarksViewProps) {
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-4">
      <header className="px-1 flex items-end justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#1C1917] dark:text-[#EFECE6]">
            Ayat Tersimpan
          </h1>
          <p className="text-xs text-[#6B6257] dark:text-[#9C968B] tabular-nums mt-0.5">
            {bookmarks.length > 0
              ? `${bookmarks.length} ayat disimpan`
              : 'Belum ada ayat yang disimpan'}
          </p>
        </div>

        {bookmarks.length > 0 && !confirmClearAll && (
          <button
            type="button"
            onClick={() => setConfirmClearAll(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] text-xs font-medium text-red-700 dark:text-red-300 hover:bg-red-50/70 dark:hover:bg-red-950/35 rounded-xl transition-colors shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Hapus Semua</span>
          </button>
        )}
      </header>

      {confirmClearAll && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-2xl bg-red-50/85 dark:bg-red-950/40 border border-red-200/90 dark:border-red-500/30">
          <p className="text-xs sm:text-sm text-red-800 dark:text-red-200">
            Hapus semua <strong>{bookmarks.length} ayat tersimpan</strong>?
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setConfirmClearAll(false);
                onClearAllBookmarks();
              }}
              className="px-3 py-1 text-xs font-semibold text-white bg-red-700 hover:bg-red-800 rounded-lg"
            >
              Ya, Hapus
            </button>
            <button
              type="button"
              onClick={() => setConfirmClearAll(false)}
              className="px-3 py-1 text-xs font-semibold text-[#575047] dark:text-[#CFC9BE] hover:underline"
            >
              Batal
            </button>
          </div>
        </div>
      )}

      {!syncUsername && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-[#F5E9D6]/90 dark:bg-[#10241B]/90 border border-[#B87D3B]/45 dark:border-emerald-400/35 shadow-xs">
          <div className="flex items-start gap-3 min-w-0">
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-[#6B4423]/12 dark:bg-emerald-400/15 text-[#6B4423] dark:text-emerald-300 shrink-0 mt-0.5">
              <Cloud className="w-4 h-4" />
            </span>
            <p className="text-xs sm:text-[13px] text-[#3F2E1E] dark:text-[#DCE8E0] leading-relaxed">
              <strong className="font-semibold text-[#2A1C10] dark:text-[#F2FBF5]">
                Tersimpan lokal di perangkat ini.
              </strong>{' '}
              Buat username agar ayat tersimpan di cloud kami secara gratis dan dapat dibuka di
              perangkat mana pun tanpa email.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenCloudSync}
            className="self-start sm:self-center shrink-0 px-3.5 py-2 text-xs font-semibold rounded-xl bg-[#6B4423] hover:bg-[#54341A] dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white shadow-xs transition-colors whitespace-nowrap active:scale-[0.985]"
          >
            Buat Username
          </button>
        </div>
      )}

      {bookmarks.length === 0 ? (
        <div className="rounded-[20px] ios-glass p-8 text-center space-y-3">
          <div className="w-11 h-11 rounded-full bg-[#6B4423]/10 dark:bg-emerald-500/15 text-[#6B4423] dark:text-emerald-300 flex items-center justify-center mx-auto">
            <Bookmark className="w-5 h-5" />
          </div>
          <p className="text-sm font-semibold text-[#1C1917] dark:text-[#EFECE6]">
            Belum ada ayat tersimpan
          </p>
          <p className="text-xs text-[#6B6257] dark:text-[#9C968B] max-w-xs mx-auto leading-relaxed">
            Saat membaca surah, ketuk ayat mana saja lalu pilih <strong>Simpan Ayat</strong> untuk
            mengumpulkan ayat favorit Anda di sini.
          </p>
          <button
            type="button"
            onClick={onBrowseSurahs}
            className="mt-1 inline-flex items-center gap-2 px-4 py-2 min-h-[38px] bg-[#6B4423] hover:bg-[#54341A] dark:bg-emerald-700 dark:hover:bg-emerald-600 text-white text-xs sm:text-sm font-semibold rounded-xl transition-colors"
          >
            <BookOpen className="w-4 h-4" />
            <span>Buka Daftar Surah</span>
          </button>
        </div>
      ) : (
        <div className="rounded-[20px] ios-glass divide-y divide-[#D6CEBE]/55 dark:divide-white/10 overflow-hidden">
          {bookmarks.map((item) => (
            <article key={item.id} className="p-3.5 sm:p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onOpenAyat(item.surahNomor, item.ayatNomor)}
                  className="inline-flex items-center gap-2 text-left min-w-0 group"
                >
                  <span className="inline-flex items-center justify-center w-7 h-7 rounded-full border border-[#6B4423]/40 dark:border-emerald-400/40 text-[11px] font-bold text-[#6B4423] dark:text-emerald-300 tabular-nums shrink-0">
                    {item.ayatNomor}
                  </span>
                  <span className="text-xs sm:text-sm font-semibold text-[#1C1917] dark:text-[#EFECE6] group-hover:text-[#6B4423] dark:group-hover:text-emerald-300 transition-colors truncate tabular-nums">
                    QS. {item.surahName} · Ayat {item.ayatNomor}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onRemoveBookmark(item.id)}
                  aria-label={`Hapus QS. ${item.surahName} ayat ${item.ayatNomor} dari tersimpan`}
                  className="inline-flex items-center justify-center w-8 h-8 rounded-full text-[#787066] dark:text-[#9C968B] hover:text-red-700 dark:hover:text-red-300 hover:bg-red-50/70 dark:hover:bg-red-950/35 transition-colors shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => onOpenAyat(item.surahNomor, item.ayatNomor)}
                className="block w-full text-left space-y-1.5"
              >
                <p
                  lang="ar"
                  dir="rtl"
                  className="font-arabic text-right text-xl sm:text-2xl text-[#1C1917] dark:text-[#F5F2EB] leading-[2.3] pt-1"
                >
                  <TajwidText text={item.teksArab} enabled={prefs.enableTajwid} />
                </p>

                {item.teksIndonesia && (
                  <p className="font-reading text-xs sm:text-sm text-[#3F3933] dark:text-[#DDD8CE] leading-relaxed line-clamp-3">
                    {item.teksIndonesia}
                  </p>
                )}
              </button>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

import { useState } from 'react';
import { ArrowRight, Bookmark, BookOpen, CheckSquare, Square, Trash2 } from 'lucide-react';
import type { BookmarkItem, LastReadState } from '../types/quran';

interface BookmarksViewProps {
  bookmarks: BookmarkItem[];
  lastRead: LastReadState | null;
  onOpenAyat: (surahNomor: number, ayatNomor: number) => void;
  onRemoveBookmark: (id: string) => void;
  onRemoveSelectedBookmarks: (ids: string[]) => void;
  onClearAllBookmarks: () => void;
  onClearLastRead: () => void;
  onBrowseSurahs: () => void;
}

export function BookmarksView({
  bookmarks,
  lastRead,
  onOpenAyat,
  onRemoveBookmark,
  onRemoveSelectedBookmarks,
  onClearAllBookmarks,
  onClearLastRead,
  onBrowseSurahs,
}: BookmarksViewProps) {
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  const toggleSelectItem = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleToggleSelectAll = () => {
    if (selectedIds.size === bookmarks.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(bookmarks.map((b) => b.id)));
    }
  };

  const handleDeleteSelected = () => {
    if (selectedIds.size === 0) return;
    onRemoveSelectedBookmarks(Array.from(selectedIds));
    setSelectedIds(new Set());
    setSelectMode(false);
  };

  const handleConfirmClearAll = () => {
    onClearAllBookmarks();
    setConfirmClearAll(false);
    setSelectMode(false);
    setSelectedIds(new Set());
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      {/* Last Read Card */}
      {lastRead && (
        <section className="space-y-3">
          <h2 className="text-xs font-semibold tracking-wider text-[#6B6257] dark:text-[#9C968B] px-1">
            Terakhir Dibaca
          </h2>
          <div className="rounded-[24px] ios-glass p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-lg sm:text-xl font-bold text-[#1C1917] dark:text-[#EFECE6]">
                {lastRead.surahName}
              </p>
              <p className="text-sm text-[#6B6257] dark:text-[#9C968B] tabular-nums">
                Surah ke-{lastRead.surahNomor} · Ayat {lastRead.ayatNomor}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => onOpenAyat(lastRead.surahNomor, lastRead.ayatNomor)}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[42px] bg-[#6B4423] hover:bg-[#54341A] dark:bg-emerald-700 dark:hover:bg-emerald-600 text-white text-sm font-semibold rounded-xl shadow-xs transition-all active:scale-[0.985] whitespace-nowrap shrink-0"
              >
                <BookOpen className="w-4 h-4" />
                Lanjutkan Membaca
              </button>
              <button
                type="button"
                onClick={onClearLastRead}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 min-h-[42px] text-xs font-medium text-red-700 dark:text-red-400 border border-red-300/70 dark:border-red-900/50 hover:bg-red-500/10 rounded-xl transition-colors whitespace-nowrap shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Hapus Riwayat
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Saved Verses List */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 px-1">
          <h2 className="text-xs font-semibold tracking-wider text-[#6B6257] dark:text-[#9C968B] tabular-nums">
            Ayat Tersimpan ({bookmarks.length})
          </h2>

          {bookmarks.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              {selectMode ? (
                <>
                  <button
                    type="button"
                    onClick={handleToggleSelectAll}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[38px] text-xs font-medium ios-glass ios-glass-interactive text-[#1C1917] dark:text-[#EFECE6] rounded-xl whitespace-nowrap shrink-0"
                  >
                    {selectedIds.size === bookmarks.length ? 'Batal Pilih Semua' : 'Pilih Semua'}
                  </button>

                  <button
                    type="button"
                    onClick={handleDeleteSelected}
                    disabled={selectedIds.size === 0}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 min-h-[38px] text-xs font-semibold text-white bg-red-700 hover:bg-red-800 disabled:opacity-40 rounded-xl transition-colors whitespace-nowrap shrink-0 tabular-nums"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Hapus Terpilih ({selectedIds.size})
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setSelectMode(false);
                      setSelectedIds(new Set());
                    }}
                    className="px-3 py-1.5 min-h-[38px] text-xs font-medium text-[#575047] dark:text-[#A8A298] hover:text-[#1C1917] dark:hover:text-[#EFECE6]"
                  >
                    Selesai
                  </button>
                </>
              ) : confirmClearAll ? (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-medium text-red-700 dark:text-red-400">
                    Hapus semua {bookmarks.length} penanda?
                  </span>
                  <button
                    type="button"
                    onClick={handleConfirmClearAll}
                    className="px-3 py-1.5 min-h-[36px] text-xs font-semibold text-white bg-red-700 hover:bg-red-800 rounded-xl transition-colors whitespace-nowrap shrink-0"
                  >
                    Ya, Hapus Semua
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClearAll(false)}
                    className="px-3 py-1.5 min-h-[36px] text-xs font-medium ios-glass rounded-xl text-[#575047] dark:text-[#A8A298] hover:text-[#1C1917] dark:hover:text-[#EFECE6]"
                  >
                    Batal
                  </button>
                </div>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmClearAll(false);
                      setSelectMode(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[38px] text-xs font-medium ios-glass ios-glass-interactive text-[#1C1917] dark:text-[#EFECE6] rounded-xl whitespace-nowrap shrink-0"
                  >
                    <CheckSquare className="w-3.5 h-3.5" />
                    Pilih untuk Hapus
                  </button>

                  <button
                    type="button"
                    onClick={() => setConfirmClearAll(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[38px] text-xs font-semibold text-red-700 dark:text-red-400 ios-glass hover:bg-red-500/10 rounded-xl transition-colors whitespace-nowrap shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Hapus Semua Penanda
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        {bookmarks.length === 0 ? (
          <div className="rounded-[24px] ios-glass p-10 text-center space-y-4">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl ios-glass-inset text-[#6B6257] dark:text-[#9C968B]">
              <Bookmark className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <p className="text-lg sm:text-xl font-bold text-[#1C1917] dark:text-[#EFECE6]">
                Belum ada ayat yang ditandai
              </p>
              <p className="text-sm text-[#6B6257] dark:text-[#9C968B] max-w-md mx-auto">
                Saat membaca surah, ketuk menu titik tiga pada ayat mana pun lalu pilih
                &ldquo;Tandai Ayat&rdquo; untuk menyimpannya di halaman ini.
              </p>
            </div>
            <button
              type="button"
              onClick={onBrowseSurahs}
              className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[42px] bg-[#6B4423] hover:bg-[#54341A] dark:bg-emerald-700 dark:hover:bg-emerald-600 text-white text-sm font-semibold rounded-xl shadow-xs transition-all active:scale-[0.985]"
            >
              Buka Daftar Surah
            </button>
          </div>
        ) : (
          <div className="rounded-[24px] ios-glass divide-y divide-[#D6CEBE]/45 dark:divide-white/10 overflow-hidden">
            {bookmarks.map((item) => {
              const isSelected = selectedIds.has(item.id);
              return (
                <div
                  key={item.id}
                  className={`p-5 sm:p-6 space-y-4 transition-colors ${
                    isSelected ? 'bg-[#6B4423]/8 dark:bg-emerald-950/30' : ''
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3 text-sm tabular-nums">
                      {selectMode && (
                        <button
                          type="button"
                          onClick={() => toggleSelectItem(item.id)}
                          aria-pressed={isSelected}
                          aria-label={`Pilih QS. ${item.surahName} ayat ${item.ayatNomor}`}
                          className="text-[#6B4423] dark:text-emerald-300 p-1 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B4423]"
                        >
                          {isSelected ? (
                            <CheckSquare className="w-5 h-5" />
                          ) : (
                            <Square className="w-5 h-5 text-[#8C8377]" />
                          )}
                        </button>
                      )}
                      <span className="font-semibold text-[#6B4423] dark:text-emerald-300">
                        QS. {item.surahName} : {item.ayatNomor}
                      </span>
                      <span aria-hidden="true" className="text-[#8C8377]">
                        ·
                      </span>
                      <span
                        lang="ar"
                        dir="rtl"
                        className="font-arabic text-lg text-[#575047] dark:text-[#A8A298]"
                      >
                        {item.surahArabic}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenAyat(item.surahNomor, item.ayatNomor)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[38px] text-xs font-semibold text-[#6B4423] dark:text-emerald-300 ios-glass-inset rounded-xl hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
                      >
                        <span>Buka Ayat &amp; Tafsir</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onRemoveBookmark(item.id)}
                        aria-label={`Hapus penanda QS. ${item.surahName} ayat ${item.ayatNomor}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[38px] text-xs font-medium text-red-700 dark:text-red-400 border border-red-300/60 dark:border-red-900/50 rounded-xl hover:bg-red-500/10 transition-colors whitespace-nowrap shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Hapus</span>
                      </button>
                    </div>
                  </div>

                  <p
                    lang="ar"
                    dir="rtl"
                    className="font-arabic text-2xl sm:text-3xl text-right text-[#1C1917] dark:text-[#F5F2EB] leading-[2.2]"
                  >
                    {item.teksArab}
                  </p>

                  <p className="text-xs italic text-[#6B4423] dark:text-emerald-300 leading-relaxed">
                    {item.teksLatin}
                  </p>

                  <p className="text-sm text-[#292524] dark:text-[#DDD8CE] leading-relaxed">
                    {item.teksIndonesia}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

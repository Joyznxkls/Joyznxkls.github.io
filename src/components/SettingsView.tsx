import { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Minus,
  Moon,
  Plus,
  RotateCcw,
  Sun,
} from 'lucide-react';
import {
  QARI_OPTIONS,
  type AudioPlaybackRate,
  type QariCode,
  type ReadingPreferences,
  type TafsirType,
} from '../types/quran';
import { TAJWID_LEGEND } from '../utils/tajwid';
import { TajwidText } from './TajwidText';

interface SettingsViewProps {
  prefs: ReadingPreferences;
  activeSurahName: string;
  onUpdatePrefs: (patch: Partial<ReadingPreferences>) => void;
  onResetPrefs: () => void;
  onOpenReader: () => void;
}

interface SettingSwitchRowProps {
  id: string;
  label: string;
  checked: boolean;
  onChange: () => void;
}

function SettingSwitchRow({ id, label, checked, onChange }: SettingSwitchRowProps) {
  return (
    <div className="flex items-center justify-between gap-4 px-5 py-3.5 sm:py-4">
      <label
        htmlFor={id}
        className="text-sm sm:text-base font-medium text-[#1C1917] dark:text-[#EFECE6] cursor-pointer"
      >
        {label}
      </label>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={onChange}
        className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full p-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B4423] ${
          checked
            ? 'bg-[#6B4423] dark:bg-emerald-600'
            : 'bg-[#D6CEBE]/85 dark:bg-white/15'
        }`}
      >
        <span
          className={`inline-block h-6 w-6 transform rounded-full bg-[#FAF7F0] shadow-sm transition-transform duration-200 ${
            checked ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </button>
    </div>
  );
}

export function SettingsView({
  prefs,
  activeSurahName,
  onUpdatePrefs,
  onResetPrefs,
  onOpenReader,
}: SettingsViewProps) {
  const [showTajwidLegend, setShowTajwidLegend] = useState(false);
  const [showAboutQuran, setShowAboutQuran] = useState(false);
  const [showPrivacyNote, setShowPrivacyNote] = useState(false);

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      <div>
        <button
          type="button"
          onClick={onOpenReader}
          className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] text-sm font-medium text-[#6B4423] dark:text-emerald-300 ios-glass ios-glass-interactive rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B4423]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke QS. {activeSurahName}</span>
        </button>
      </div>

      <header className="px-1">
        <h1 className="text-2xl sm:text-3xl font-bold text-[#1C1917] dark:text-[#EFECE6] text-balance">
          Pengaturan
        </h1>
      </header>

      {/* Section: Layer Toggles (iPhone Grouped Glass Panel) */}
      <section className="space-y-2.5">
        <h2 className="text-xs font-semibold tracking-wider text-[#6B6257] dark:text-[#9C968B] px-1">
          Tampilan Ayat, Tajwid &amp; Tafsir
        </h2>
        <div className="rounded-[22px] ios-glass divide-y divide-[#D6CEBE]/45 dark:divide-white/10 overflow-hidden">
          <div>
            <div className="flex items-center justify-between gap-4 px-5 py-3.5 sm:py-4">
              <div className="flex items-center gap-1.5 min-w-0">
                <label
                  htmlFor="settings-tajwid"
                  className="text-sm sm:text-base font-medium text-[#1C1917] dark:text-[#EFECE6] cursor-pointer"
                >
                  Warna Hukum Bacaan (Tajwid)
                </label>
                <button
                  type="button"
                  onClick={() => setShowTajwidLegend((prev) => !prev)}
                  aria-expanded={showTajwidLegend}
                  aria-label="Keterangan warna hukum bacaan (Tajwid)"
                  className={`inline-flex items-center justify-center w-6 h-6 rounded-full shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B4423] dark:focus-visible:ring-emerald-400 ${
                    showTajwidLegend
                      ? 'text-[#6B4423] dark:text-emerald-300 bg-black/5 dark:bg-white/10'
                      : 'text-[#787066] dark:text-[#9C968B] hover:text-[#6B4423] dark:hover:text-emerald-300 hover:bg-black/5 dark:hover:bg-white/10'
                  }`}
                >
                  <AlertCircle className="w-4 h-4" />
                </button>
              </div>

              <button
                id="settings-tajwid"
                type="button"
                role="switch"
                aria-checked={prefs.enableTajwid}
                onClick={() => onUpdatePrefs({ enableTajwid: !prefs.enableTajwid })}
                className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full p-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B4423] ${
                  prefs.enableTajwid
                    ? 'bg-[#6B4423] dark:bg-emerald-600'
                    : 'bg-[#D6CEBE]/85 dark:bg-white/15'
                }`}
              >
                <span
                  className={`inline-block h-6 w-6 transform rounded-full bg-[#FAF7F0] shadow-sm transition-transform duration-200 ${
                    prefs.enableTajwid ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {showTajwidLegend && (
              <div className="mx-4 mb-4 rounded-xl bg-[#E7DFCF]/55 dark:bg-white/[0.04] border border-[#D6CEBE]/70 dark:border-white/10 overflow-hidden">
                <div className="flex items-center justify-between gap-3 px-4 py-2.5 border-b border-[#D6CEBE]/60 dark:border-white/10">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1C1917] dark:text-[#EFECE6]">
                    <AlertCircle className="w-3.5 h-3.5 text-[#6B4423] dark:text-emerald-300 shrink-0" />
                    Keterangan Warna Hukum Bacaan
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowTajwidLegend(false)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#6B4423] dark:text-emerald-300 hover:underline rounded shrink-0"
                  >
                    <span>Tutup</span>
                    <ChevronUp className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="divide-y divide-[#D6CEBE]/50 dark:divide-white/10">
                  {TAJWID_LEGEND.map((item) => (
                    <div
                      key={item.id}
                      className="px-4 py-3 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          aria-hidden="true"
                          className={`w-3 h-3 rounded-full shrink-0 ${item.swatchClass}`}
                        />
                        <div className="min-w-0">
                          <h3 className={`text-xs sm:text-sm font-semibold ${item.textClass}`}>
                            {item.name}
                          </h3>
                          <p className="text-[11px] text-[#6B6257] dark:text-[#9C968B]">
                            {item.letters}
                          </p>
                        </div>
                      </div>

                      <p
                        lang="ar"
                        dir="rtl"
                        className="font-arabic text-xl sm:text-2xl text-[#1C1917] dark:text-[#F5F2EB] leading-relaxed shrink-0"
                      >
                        <TajwidText text={item.exampleArabic} enabled={true} />
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
          <SettingSwitchRow
            id="settings-latin"
            label="Transliterasi Latin"
            checked={prefs.showLatin}
            onChange={() => onUpdatePrefs({ showLatin: !prefs.showLatin })}
          />
          <SettingSwitchRow
            id="settings-translation"
            label="Terjemahan Bahasa Indonesia"
            checked={prefs.showTranslation}
            onChange={() => onUpdatePrefs({ showTranslation: !prefs.showTranslation })}
          />
          <SettingSwitchRow
            id="settings-tafsir"
            label="Tafsir Per Ayat"
            checked={prefs.enableTafsir}
            onChange={() => onUpdatePrefs({ enableTafsir: !prefs.enableTafsir })}
          />

          {prefs.enableTafsir && (
            <div className="px-5 py-3.5 sm:py-4 flex flex-wrap items-center justify-between gap-4">
              <p className="text-sm sm:text-base font-medium text-[#1C1917] dark:text-[#EFECE6]">
                Jenis Tafsir Utama
              </p>

              <div className="inline-flex items-center p-1 ios-glass-inset rounded-xl shrink-0">
                {(
                  [
                    { id: 'wajiz', label: 'Tafsir Wajiz' },
                    { id: 'tahlili', label: 'Tafsir Tahlili' },
                  ] as const satisfies readonly { id: TafsirType; label: string }[]
                ).map((option) => {
                  const active = prefs.tafsirType === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => onUpdatePrefs({ tafsirType: option.id })}
                      className={`px-3.5 py-1.5 min-h-[36px] text-xs font-semibold rounded-lg transition-all whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-[#F8F4EC] dark:bg-white/15 text-[#1C1917] dark:text-[#EFECE6] shadow-xs'
                          : 'text-[#575047] dark:text-[#9C968B] hover:text-[#1C1917] dark:hover:text-[#EFECE6]'
                      }`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Section: Arabic Font Size + Live Preview */}
      <section className="space-y-2.5">
        <h2 className="text-xs font-semibold tracking-wider text-[#6B6257] dark:text-[#9C968B] px-1">
          Ukuran Huruf Arab
        </h2>

        <div className="rounded-[22px] ios-glass divide-y divide-[#D6CEBE]/45 dark:divide-white/10 overflow-hidden">
          <div className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-4">
            <span className="text-sm sm:text-base font-medium text-[#1C1917] dark:text-[#EFECE6]">
              Pratinjau Teks
            </span>

            <div className="inline-flex items-center ios-glass-inset rounded-xl p-0.5">
              <button
                type="button"
                onClick={() =>
                  onUpdatePrefs({ arabicFontSize: Math.max(24, prefs.arabicFontSize - 2) })
                }
                aria-label="Perkecil huruf Arab"
                className="px-3.5 py-2 min-h-[38px] text-[#575047] dark:text-[#A8A298] hover:text-[#1C1917] dark:hover:text-[#EFECE6] rounded-lg"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="px-3 text-sm font-semibold text-[#1C1917] dark:text-[#EFECE6] tabular-nums">
                {prefs.arabicFontSize}px
              </span>
              <button
                type="button"
                onClick={() =>
                  onUpdatePrefs({ arabicFontSize: Math.min(50, prefs.arabicFontSize + 2) })
                }
                aria-label="Perbesar huruf Arab"
                className="px-3.5 py-2 min-h-[38px] text-[#575047] dark:text-[#A8A298] hover:text-[#1C1917] dark:hover:text-[#EFECE6] rounded-lg"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="p-5 sm:p-6 space-y-3">
            <p
              lang="ar"
              dir="rtl"
              style={{ fontSize: `${prefs.arabicFontSize}px` }}
              className="font-arabic text-right text-[#1C1917] dark:text-[#F5F2EB] leading-[2.3]"
            >
              <TajwidText
                text="وَبِالْاٰخِرَةِ هُمْ يُوْقِنُوْنَ ۙ اُولٰۤىِٕكَ عَلٰى هُدًى مِّنْ رَّبِّهِمْ"
                enabled={prefs.enableTajwid}
              />
            </p>
            {prefs.showLatin && (
              <p className="text-sm italic text-[#6B4423] dark:text-emerald-300">
                Wa bil-ākhirati hum yūqinūn(a). Ulā&apos;ika &apos;alā hudam mir rabbihim.
              </p>
            )}
            {prefs.showTranslation && (
              <p className="text-sm text-[#292524] dark:text-[#DDD8CE]">
                Dan mereka yakin akan adanya akhirat. Merekalah yang mendapat petunjuk dari Tuhannya.
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Section: Audio Qari & Theme */}
      <section className="space-y-2.5">
        <h2 className="text-xs font-semibold tracking-wider text-[#6B6257] dark:text-[#9C968B] px-1">
          Audio &amp; Tampilan
        </h2>

        <div className="rounded-[22px] ios-glass divide-y divide-[#D6CEBE]/45 dark:divide-white/10 overflow-hidden">
          <div className="px-5 py-4 flex flex-wrap items-center justify-between gap-4">
            <label
              htmlFor="settings-qari-select"
              className="text-sm sm:text-base font-medium text-[#1C1917] dark:text-[#EFECE6]"
            >
              Pilihan Qari Murottal
            </label>
            <select
              id="settings-qari-select"
              value={prefs.qari}
              onChange={(e) => onUpdatePrefs({ qari: e.target.value as QariCode })}
              className="w-full sm:w-72 px-3.5 py-2 min-h-[42px] text-sm font-medium ios-glass-inset text-[#1C1917] dark:text-[#EFECE6] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6B4423]"
            >
              {QARI_OPTIONS.map((q) => (
                <option key={q.code} value={q.code} className="bg-[#F8F4EC] dark:bg-[#171A17]">
                  {q.name}
                </option>
              ))}
            </select>
          </div>

          <div className="px-5 py-4 flex flex-wrap items-center justify-between gap-4">
            <span className="text-sm sm:text-base font-medium text-[#1C1917] dark:text-[#EFECE6]">
              Kecepatan Audio Murottal
            </span>

            <div
              role="group"
              aria-label="Kecepatan audio murottal"
              className="inline-flex items-center p-1 ios-glass-inset rounded-xl shrink-0"
            >
              {(
                [
                  { value: 0.8, label: '0,8×' },
                  { value: 1, label: '1× Normal' },
                  { value: 1.5, label: '1,5×' },
                ] as const satisfies readonly { value: AudioPlaybackRate; label: string }[]
              ).map((option) => {
                const active = prefs.audioPlaybackRate === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onUpdatePrefs({ audioPlaybackRate: option.value })}
                    className={`px-3.5 py-1.5 min-h-[36px] text-xs font-semibold rounded-lg tabular-nums transition-all whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[#F8F4EC] dark:bg-white/15 text-[#1C1917] dark:text-[#EFECE6] shadow-xs'
                        : 'text-[#575047] dark:text-[#9C968B] hover:text-[#1C1917] dark:hover:text-[#EFECE6]'
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>

          <SettingSwitchRow
            id="settings-audio-auto-advance"
            label="Lanjut Ayat Otomatis"
            checked={prefs.audioAutoAdvance}
            onChange={() => onUpdatePrefs({ audioAutoAdvance: !prefs.audioAutoAdvance })}
          />

          <div className="px-5 py-4 flex flex-wrap items-center justify-between gap-4">
            <span className="text-sm sm:text-base font-medium text-[#1C1917] dark:text-[#EFECE6]">
              Tema Halaman
            </span>

            <div className="inline-flex items-center p-1 ios-glass-inset rounded-xl">
              <button
                type="button"
                onClick={() => onUpdatePrefs({ theme: 'light' })}
                className={`inline-flex items-center gap-2 px-4 py-1.5 min-h-[36px] text-xs font-semibold rounded-lg transition-all ${
                  prefs.theme === 'light'
                    ? 'bg-[#F8F4EC] text-[#1C1917] shadow-xs'
                    : 'text-[#575047] dark:text-[#9C968B]'
                }`}
              >
                <Sun className="w-4 h-4" />
                <span>Mode Terang</span>
              </button>
              <button
                type="button"
                onClick={() => onUpdatePrefs({ theme: 'dark' })}
                className={`inline-flex items-center gap-2 px-4 py-1.5 min-h-[36px] text-xs font-semibold rounded-lg transition-all ${
                  prefs.theme === 'dark'
                    ? 'bg-white/15 text-[#EFECE6] shadow-xs'
                    : 'text-[#575047] dark:text-[#9C968B]'
                }`}
              >
                <Moon className="w-4 h-4" />
                <span>Mode Malam</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Section: Tentang Al-Qur'an Ini */}
      <section className="rounded-[22px] ios-glass overflow-hidden">
        <button
          type="button"
          onClick={() => setShowAboutQuran((prev) => !prev)}
          aria-expanded={showAboutQuran}
          className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#6B4423]"
        >
          <span className="text-sm sm:text-base font-semibold text-[#1C1917] dark:text-[#EFECE6]">
            Tentang Al-Qur&apos;an Ini
          </span>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6B4423] dark:text-emerald-300 whitespace-nowrap shrink-0">
            <span>{showAboutQuran ? 'Tutup' : 'Lihat'}</span>
            {showAboutQuran ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </span>
        </button>

        {showAboutQuran && (
          <div className="border-t border-[#D6CEBE]/45 dark:border-white/10 p-5 sm:p-6 space-y-5 text-sm text-[#292524] dark:text-[#DDD8CE] leading-relaxed">
            <div className="space-y-1.5">
              <h3 className="font-semibold text-[#1C1917] dark:text-[#EFECE6]">
                Dibangun dengan Bantuan AI, Berbasis Rujukan Resmi
              </h3>
              <p>
                Tampilan dan sistem aplikasi Al-Qur&apos;an digital{' '}
                <strong>Tenda Berbagi Kasih</strong> dirancang serta dibangun dengan bantuan
                kecerdasan buatan (AI) agar ringan, rapi, dan mudah digunakan. Seluruh isi ayat suci
                Al-Qur&apos;an, transliterasi, terjemahan, tafsir, serta audio murottal tidak
                dikarang oleh AI, melainkan diambil langsung dari rujukan resmi yang terpercaya.
              </p>
            </div>

            <div className="space-y-1.5">
              <h3 className="font-semibold text-[#1C1917] dark:text-[#EFECE6]">
                Rujukan Teks Arab, Transliterasi &amp; Terjemahan
              </h3>
              <p>
                Seluruh 114 surah dan 6.236 ayat menggunakan teks Arab standar{' '}
                <strong>Kementerian Agama Republik Indonesia</strong> beserta terjemahan Bahasa
                Indonesia resmi terbitan{' '}
                <strong>Lajnah Pentashihan Mushaf Al-Qur&apos;an (LPMQ) Kemenag RI</strong> yang
                disajikan melalui layanan data terbuka <strong>eQuran.id</strong>.
              </p>
            </div>

            <div className="space-y-1.5">
              <h3 className="font-semibold text-[#1C1917] dark:text-[#EFECE6]">
                Rujukan Tafsir Wajiz &amp; Tafsir Tahlili
              </h3>
              <p>
                Penjelasan <strong>Tafsir Tahlili</strong> bersumber dari Tafsir resmi Kementerian
                Agama RI melalui <strong>eQuran.id</strong>, sedangkan{' '}
                <strong>Tafsir Wajiz</strong> (ringkas) merujuk pada Tafsir Wajiz LPMQ Kementerian
                Agama RI melalui layanan terbuka <strong>Quran API (gading.dev / quran-api-id)</strong>.
              </p>
            </div>

            <div className="space-y-1.5">
              <h3 className="font-semibold text-[#1C1917] dark:text-[#EFECE6]">
                Audio Murottal &amp; Tipografi
              </h3>
              <p>
                Bacaan murottal per ayat maupun satu surah penuh berasal dari rekaman enam qari
                internasional (Misyari Rasyid Al-Afasi, Abdurrahman As-Sudais, Yasser Al-Dosari,
                Abdullah Al-Juhany, Abdul Muhsin Al-Qasim, dan Ibrahim Al-Dossari) melalui layanan
                eQuran.id. Penulisan teks Arab menggunakan huruf <strong>Amiri</strong> dan teks
                Latin menggunakan <strong>Plus Jakarta Sans</strong>.
              </p>
            </div>
          </div>
        )}
      </section>

      {/* Section: Catatan Cookie & Privasi */}
      <section className="rounded-[22px] ios-glass overflow-hidden">
        <button
          type="button"
          onClick={() => setShowPrivacyNote((prev) => !prev)}
          aria-expanded={showPrivacyNote}
          className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#6B4423]"
        >
          <span className="text-sm sm:text-base font-semibold text-[#1C1917] dark:text-[#EFECE6]">
            Catatan Cookie &amp; Privasi
          </span>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6B4423] dark:text-emerald-300 whitespace-nowrap shrink-0">
            <span>{showPrivacyNote ? 'Tutup' : 'Lihat'}</span>
            {showPrivacyNote ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </span>
        </button>

        {showPrivacyNote && (
          <div className="border-t border-[#D6CEBE]/45 dark:border-white/10 p-5 sm:p-6 space-y-3 text-sm text-[#292524] dark:text-[#DDD8CE] leading-relaxed">
            <p>
              Aplikasi Al-Qur&apos;an ini <strong>tidak menggunakan cookie pelacakan</strong>, bebas
              iklan, tidak memakai analitik pihak ketiga, dan tidak meminta pendaftaran akun.
            </p>
            <p>
              Kami <strong>tidak merekam, mengumpulkan, maupun mengirimkan data apa pun</strong>{' '}
              atas diri maupun aktivitas membaca Anda ke server mana pun. Pengaturan tampilan, ukuran
              huruf, pilihan qari, serta ayat yang Anda tandai secara manual hanya tersimpan di
              perangkat Anda sendiri dan dapat dihapus kapan saja.
            </p>
          </div>
        )}
      </section>

      {/* Footer Actions */}
      <div className="pt-2 flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onOpenReader}
          className="inline-flex items-center gap-2 px-6 py-3 min-h-[44px] bg-[#6B4423] hover:bg-[#54341A] dark:bg-emerald-700 dark:hover:bg-emerald-600 text-white text-sm font-semibold rounded-xl shadow-xs transition-all active:scale-[0.985]"
        >
          <BookOpen className="w-4 h-4" />
          Kembali ke QS. {activeSurahName}
        </button>

        <button
          type="button"
          onClick={onResetPrefs}
          className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] text-xs font-medium text-[#575047] dark:text-[#A8A298] hover:text-[#1C1917] dark:hover:text-[#EFECE6] ios-glass ios-glass-interactive rounded-xl"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Kembalikan Pengaturan Awal
        </button>
      </div>
    </div>
  );
}

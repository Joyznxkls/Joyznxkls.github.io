import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cloud,
  KeyRound,
  Loader2,
  Minus,
  Moon,
  Plus,
  RefreshCw,
  RotateCcw,
  Sun,
  Trash2,
  Unlink,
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

interface SyncMessage {
  type: 'success' | 'error' | 'info';
  text: string;
}

interface SettingsViewProps {
  prefs: ReadingPreferences;
  activeSurahName: string;
  onUpdatePrefs: (patch: Partial<ReadingPreferences>) => void;
  onResetPrefs: () => void;
  onOpenReader: () => void;
  syncUsername: string | null;
  syncBusy: boolean;
  syncMessage: SyncMessage | null;
  lastSyncedAt: number | null;
  onConnectSync: (username: string) => void;
  onPullSync: () => void;
  onDisconnectSync: () => void;
  onDeleteCloudSync: () => void;
  onClearSyncMessage: () => void;
}

interface SettingSwitchRowProps {
  id: string;
  label: string;
  checked: boolean;
  onChange: () => void;
}

function SlimSwitch({
  id,
  checked,
  onChange,
}: {
  id: string;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onChange}
      className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full p-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B4423] dark:focus-visible:ring-emerald-400 ${
        checked
          ? 'bg-[#6B4423] dark:bg-emerald-600'
          : 'bg-[#D6CEBE]/85 dark:bg-white/15'
      }`}
    >
      <span
        className={`inline-block h-4 w-4 transform rounded-full bg-[#FAF7F0] shadow-xs transition-transform duration-200 ${
          checked ? 'translate-x-4' : 'translate-x-0'
        }`}
      />
    </button>
  );
}

function SettingSwitchRow({ id, label, checked, onChange }: SettingSwitchRowProps) {
  return (
    <div className="flex items-center justify-between gap-3 px-4 py-2.5">
      <label
        htmlFor={id}
        className="text-[13.5px] sm:text-sm font-medium text-[#1C1917] dark:text-[#EFECE6] cursor-pointer"
      >
        {label}
      </label>
      <SlimSwitch id={id} checked={checked} onChange={onChange} />
    </div>
  );
}

function formatSyncTime(timestamp: number): string {
  try {
    return new Date(timestamp).toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export function SettingsView({
  prefs,
  activeSurahName,
  onUpdatePrefs,
  onResetPrefs,
  onOpenReader,
  syncUsername,
  syncBusy,
  syncMessage,
  lastSyncedAt,
  onConnectSync,
  onPullSync,
  onDisconnectSync,
  onDeleteCloudSync,
  onClearSyncMessage,
}: SettingsViewProps) {
  const [showTajwidLegend, setShowTajwidLegend] = useState(false);
  const [showAboutQuran, setShowAboutQuran] = useState(false);
  const [showPrivacyNote, setShowPrivacyNote] = useState(false);
  const [showSecretSync, setShowSecretSync] = useState(() => Boolean(syncUsername));
  const [usernameInput, setUsernameInput] = useState('');
  const [confirmDeleteCloud, setConfirmDeleteCloud] = useState(false);

  const handleSubmitSync = (e: FormEvent) => {
    e.preventDefault();
    if (syncBusy) return;
    onConnectSync(usernameInput);
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-4">
      <div>
        <button
          type="button"
          onClick={onOpenReader}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs sm:text-sm font-medium text-[#6B4423] dark:text-emerald-300 ios-glass ios-glass-interactive rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B4423]"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Kembali ke QS. {activeSurahName}</span>
        </button>
      </div>

      <header className="px-1">
        <h1 className="text-xl sm:text-2xl font-bold text-[#1C1917] dark:text-[#EFECE6] text-balance">
          Pengaturan
        </h1>
      </header>

      {/* Section: Layer Toggles (Compact Grouped Glass Panel) */}
      <section className="space-y-1.5">
        <h2 className="text-[11px] font-semibold tracking-wider text-[#6B6257] dark:text-[#9C968B] px-1">
          Tampilan Ayat, Tajwid &amp; Tafsir
        </h2>
        <div className="rounded-[18px] ios-glass divide-y divide-[#D6CEBE]/45 dark:divide-white/10 overflow-hidden">
          <div>
            <div className="flex items-center justify-between gap-3 px-4 py-2.5">
              <div className="flex items-center gap-1.5 min-w-0">
                <label
                  htmlFor="settings-tajwid"
                  className="text-[13.5px] sm:text-sm font-medium text-[#1C1917] dark:text-[#EFECE6] cursor-pointer"
                >
                  Warna Hukum Bacaan (Tajwid)
                </label>
                <button
                  type="button"
                  onClick={() => setShowTajwidLegend((prev) => !prev)}
                  aria-expanded={showTajwidLegend}
                  aria-label="Keterangan warna hukum bacaan (Tajwid)"
                  className={`inline-flex items-center justify-center w-5 h-5 rounded-full shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B4423] dark:focus-visible:ring-emerald-400 ${
                    showTajwidLegend
                      ? 'text-[#6B4423] dark:text-emerald-300 bg-black/5 dark:bg-white/10'
                      : 'text-[#787066] dark:text-[#9C968B] hover:text-[#6B4423] dark:hover:text-emerald-300 hover:bg-black/5 dark:hover:bg-white/10'
                  }`}
                >
                  <AlertCircle className="w-3.5 h-3.5" />
                </button>
              </div>

              <SlimSwitch
                id="settings-tajwid"
                checked={prefs.enableTajwid}
                onChange={() => onUpdatePrefs({ enableTajwid: !prefs.enableTajwid })}
              />
            </div>

            {showTajwidLegend && (
              <div className="mx-3.5 mb-3 rounded-xl bg-[#E7DFCF]/55 dark:bg-white/[0.04] border border-[#D6CEBE]/70 dark:border-white/10 overflow-hidden">
                <div className="flex items-center justify-between gap-3 px-3.5 py-2 border-b border-[#D6CEBE]/60 dark:border-white/10">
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
                      className="px-3.5 py-2 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          aria-hidden="true"
                          className={`w-2.5 h-2.5 rounded-full shrink-0 ${item.swatchClass}`}
                        />
                        <div className="min-w-0">
                          <h3 className={`text-xs font-semibold ${item.textClass}`}>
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
                        className="font-arabic text-xl text-[#1C1917] dark:text-[#F5F2EB] leading-relaxed shrink-0"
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
            <div className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
              <p className="text-[13.5px] sm:text-sm font-medium text-[#1C1917] dark:text-[#EFECE6]">
                Jenis Tafsir Utama
              </p>

              <div className="inline-flex items-center p-0.5 ios-glass-inset rounded-lg shrink-0">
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
                      className={`px-3 py-1 min-h-[30px] text-xs font-semibold rounded-md transition-all whitespace-nowrap shrink-0 ${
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
      <section className="space-y-1.5">
        <h2 className="text-[11px] font-semibold tracking-wider text-[#6B6257] dark:text-[#9C968B] px-1">
          Ukuran Huruf Arab
        </h2>

        <div className="rounded-[18px] ios-glass divide-y divide-[#D6CEBE]/45 dark:divide-white/10 overflow-hidden">
          <div className="px-4 py-2 flex flex-wrap items-center justify-between gap-3">
            <span className="text-[13.5px] sm:text-sm font-medium text-[#1C1917] dark:text-[#EFECE6]">
              Pratinjau Teks
            </span>

            <div className="inline-flex items-center ios-glass-inset rounded-lg p-0.5">
              <button
                type="button"
                onClick={() =>
                  onUpdatePrefs({ arabicFontSize: Math.max(24, prefs.arabicFontSize - 2) })
                }
                aria-label="Perkecil huruf Arab"
                className="px-2.5 py-1 min-h-[30px] text-[#575047] dark:text-[#A8A298] hover:text-[#1C1917] dark:hover:text-[#EFECE6] rounded-md"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="px-2.5 text-xs font-semibold text-[#1C1917] dark:text-[#EFECE6] tabular-nums">
                {prefs.arabicFontSize}px
              </span>
              <button
                type="button"
                onClick={() =>
                  onUpdatePrefs({ arabicFontSize: Math.min(50, prefs.arabicFontSize + 2) })
                }
                aria-label="Perbesar huruf Arab"
                className="px-2.5 py-1 min-h-[30px] text-[#575047] dark:text-[#A8A298] hover:text-[#1C1917] dark:hover:text-[#EFECE6] rounded-md"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="px-4 py-3.5 space-y-2">
            <p
              lang="ar"
              dir="rtl"
              style={{ fontSize: `${prefs.arabicFontSize}px` }}
              className="font-arabic text-right text-[#1C1917] dark:text-[#F5F2EB] leading-[2.2]"
            >
              <TajwidText
                text="وَبِالْاٰخِرَةِ هُمْ يُوْقِنُوْنَ ۙ اُولٰۤىِٕكَ عَلٰى هُدًى مِّنْ رَّبِّهِمْ"
                enabled={prefs.enableTajwid}
              />
            </p>
            {prefs.showLatin && (
              <p className="font-reading text-xs sm:text-sm italic text-[#6B4423] dark:text-emerald-300">
                Wa bil-ākhirati hum yūqinūn(a). Ulā&apos;ika &apos;alā hudam mir rabbihim.
              </p>
            )}
            {prefs.showTranslation && (
              <p className="font-reading text-xs sm:text-sm text-[#292524] dark:text-[#E2DED5]">
                Dan mereka yakin akan adanya akhirat. Merekalah yang mendapat petunjuk dari Tuhannya.
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Section: Audio Qari & Theme */}
      <section className="space-y-1.5">
        <h2 className="text-[11px] font-semibold tracking-wider text-[#6B6257] dark:text-[#9C968B] px-1">
          Audio &amp; Tampilan
        </h2>

        <div className="rounded-[18px] ios-glass divide-y divide-[#D6CEBE]/45 dark:divide-white/10 overflow-hidden">
          <div className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
            <label
              htmlFor="settings-qari-select"
              className="text-[13.5px] sm:text-sm font-medium text-[#1C1917] dark:text-[#EFECE6]"
            >
              Pilihan Qari Murottal
            </label>
            <select
              id="settings-qari-select"
              value={prefs.qari}
              onChange={(e) => onUpdatePrefs({ qari: e.target.value as QariCode })}
              className="w-full sm:w-64 px-3 py-1.5 min-h-[36px] text-xs sm:text-sm font-medium ios-glass-inset text-[#1C1917] dark:text-[#EFECE6] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#6B4423]"
            >
              {QARI_OPTIONS.map((q) => (
                <option key={q.code} value={q.code} className="bg-[#F8F4EC] dark:bg-[#171A17]">
                  {q.name}
                </option>
              ))}
            </select>
          </div>

          <div className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
            <span className="text-[13.5px] sm:text-sm font-medium text-[#1C1917] dark:text-[#EFECE6]">
              Kecepatan Audio Murottal
            </span>

            <div
              role="group"
              aria-label="Kecepatan audio murottal"
              className="inline-flex items-center p-0.5 ios-glass-inset rounded-lg shrink-0"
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
                    className={`px-3 py-1 min-h-[30px] text-xs font-semibold rounded-md tabular-nums transition-all whitespace-nowrap shrink-0 ${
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

          <div className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
            <span className="text-[13.5px] sm:text-sm font-medium text-[#1C1917] dark:text-[#EFECE6]">
              Tema Halaman
            </span>

            <div className="inline-flex items-center p-0.5 ios-glass-inset rounded-lg">
              <button
                type="button"
                onClick={() => onUpdatePrefs({ theme: 'light' })}
                className={`inline-flex items-center gap-1.5 px-3 py-1 min-h-[30px] text-xs font-semibold rounded-md transition-all ${
                  prefs.theme === 'light'
                    ? 'bg-[#F8F4EC] text-[#1C1917] shadow-xs'
                    : 'text-[#575047] dark:text-[#9C968B]'
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
                <span>Terang</span>
              </button>
              <button
                type="button"
                onClick={() => onUpdatePrefs({ theme: 'dark' })}
                className={`inline-flex items-center gap-1.5 px-3 py-1 min-h-[30px] text-xs font-semibold rounded-md transition-all ${
                  prefs.theme === 'dark'
                    ? 'bg-white/15 text-[#EFECE6] shadow-xs'
                    : 'text-[#575047] dark:text-[#9C968B]'
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
                <span>Malam</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Section: Tentang Al-Qur'an Ini */}
      <section className="rounded-[18px] ios-glass overflow-hidden">
        <button
          type="button"
          onClick={() => setShowAboutQuran((prev) => !prev)}
          aria-expanded={showAboutQuran}
          className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#6B4423]"
        >
          <span className="text-[13.5px] sm:text-sm font-semibold text-[#1C1917] dark:text-[#EFECE6]">
            Tentang Al-Qur&apos;an Ini
          </span>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#6B4423] dark:text-emerald-300 whitespace-nowrap shrink-0">
            <span>{showAboutQuran ? 'Tutup' : 'Lihat'}</span>
            {showAboutQuran ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </span>
        </button>

        {showAboutQuran && (
          <div className="border-t border-[#D6CEBE]/45 dark:border-white/10 p-4 space-y-3.5 text-xs sm:text-sm text-[#292524] dark:text-[#DDD8CE] leading-relaxed">
            <div className="space-y-1">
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

            <div className="space-y-1">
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

            <div className="space-y-1">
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

            <div className="space-y-1">
              <h3 className="font-semibold text-[#1C1917] dark:text-[#EFECE6]">
                Audio Murottal &amp; Tipografi
              </h3>
              <p>
                Bacaan murottal per ayat maupun satu surah penuh berasal dari rekaman enam qari
                internasional (Misyari Rasyid Al-Afasi, Abdurrahman As-Sudais, Yasser Al-Dosari,
                Abdullah Al-Juhany, Abdul Muhsin Al-Qasim, dan Ibrahim Al-Dossari) melalui layanan
                eQuran.id. Penulisan teks Arab menggunakan huruf <strong>Amiri</strong> dan teks
                bacaan Latin menggunakan <strong>Source Sans 3</strong>.
              </p>
            </div>
          </div>
        )}
      </section>

      {/* Section: Catatan Cookie & Privasi (+ Hidden Optional Username-Only Cloud Sync) */}
      <section className="rounded-[18px] ios-glass overflow-hidden">
        <button
          type="button"
          onClick={() => setShowPrivacyNote((prev) => !prev)}
          aria-expanded={showPrivacyNote}
          className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#6B4423]"
        >
          <span className="text-[13.5px] sm:text-sm font-semibold text-[#1C1917] dark:text-[#EFECE6]">
            Catatan Cookie &amp; Privasi
          </span>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#6B4423] dark:text-emerald-300 whitespace-nowrap shrink-0">
            <span>{showPrivacyNote ? 'Tutup' : 'Lihat'}</span>
            {showPrivacyNote ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </span>
        </button>

        {showPrivacyNote && (
          <div className="border-t border-[#D6CEBE]/45 dark:border-white/10 p-4 space-y-3 text-xs sm:text-sm text-[#292524] dark:text-[#DDD8CE] leading-relaxed">
            <p>
              Aplikasi Al-Qur&apos;an ini <strong>tidak menggunakan cookie pelacakan</strong>, bebas
              iklan, tidak memakai analitik pihak ketiga, dan tidak meminta email maupun nomor
              telepon.
            </p>
            <p>
              Secara bawaan, seluruh pengaturan tampilan, ukuran huruf, pilihan qari, surah terakhir
              dibaca, serta ayat yang Anda tandai hanya tersimpan secara lokal di perangkat Anda dan
              tidak dikirim ke mana pun.
            </p>

            {/* Explanation for Optional Secret Username Sync */}
            <div className="rounded-xl bg-[#E7DFCF]/50 dark:bg-white/[0.04] border border-[#D6CEBE]/65 dark:border-white/10 p-3 space-y-2">
              <div className="flex items-start gap-2">
                <KeyRound className="w-4 h-4 mt-0.5 text-[#6B4423] dark:text-emerald-300 shrink-0" />
                <div className="space-y-1">
                  <h3 className="text-xs sm:text-[13px] font-semibold text-[#1C1917] dark:text-[#EFECE6]">
                    Fitur Rahasia: Sinkronisasi Username Unik (Opsional)
                  </h3>
                  <p className="text-xs text-[#3F3933] dark:text-[#CFC9BE]">
                    Tanpa perlu login email atau nomor telepon, Anda dapat membuat{' '}
                    <strong>username unik</strong> untuk menyimpan pengaturan tampilan, qari, posisi
                    surah &amp; ayat terakhir dibaca, serta maksimal 40 referensi ayat bertanda agar
                    bisa dibuka kembali di perangkat mana pun.
                  </p>
                  <p className="text-[11px] text-[#575047] dark:text-[#A8A298]">
                    Penyimpanan ini memakai ruang cloud <strong>versi gratis terbatas</strong> (hanya
                    menyimpan data ringkas tanpa teks ayat penuh, dan tidak melakukan sinkronisasi
                    terus-menerus). Karena tanpa kata sandi atau email, siapa pun yang mengetahui
                    persis username Anda dapat membuka pengaturan tersebut — gunakan gabungan kata
                    dan angka pribadi yang tidak mudah ditebak (misalnya{' '}
                    <span className="font-mono">lentera_7842</span>), bukan nama asli. Anda bisa
                    melepas tautan atau menghapus data cloud kapan saja.
                  </p>
                </div>
              </div>

              {!showSecretSync && !syncUsername ? (
                <div className="pt-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setShowSecretSync(true);
                      onClearSyncMessage();
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#6B4423] dark:text-emerald-300 bg-[#F8F4EC]/90 dark:bg-white/[0.06] hover:bg-[#F8F4EC] dark:hover:bg-white/10 border border-[#D6CEBE]/80 dark:border-white/15 rounded-lg transition-colors"
                  >
                    <Cloud className="w-3.5 h-3.5" />
                    <span>Buka Sinkronisasi Username</span>
                  </button>
                </div>
              ) : (
                <div className="pt-2 border-t border-[#D6CEBE]/55 dark:border-white/10 space-y-2.5">
                  {syncUsername ? (
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="inline-flex items-center gap-1.5 min-w-0">
                          {syncBusy ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#6B4423] dark:text-emerald-300 shrink-0" />
                          ) : (
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#6B4423] dark:text-emerald-400 shrink-0" />
                          )}
                          <span className="text-xs font-semibold text-[#1C1917] dark:text-[#EFECE6] truncate">
                            @{syncUsername}
                          </span>
                          <span className="text-[11px] text-[#6B6257] dark:text-[#9C968B]">
                            {syncBusy
                              ? 'Menyinkronkan...'
                              : lastSyncedAt
                                ? `Tersinkron ${formatSyncTime(lastSyncedAt)}`
                                : 'Aktif'}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            disabled={syncBusy}
                            onClick={() => {
                              setConfirmDeleteCloud(false);
                              onPullSync();
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-[#1C1917] dark:text-[#EFECE6] bg-[#F8F4EC] dark:bg-white/10 hover:bg-white dark:hover:bg-white/15 border border-[#D6CEBE]/80 dark:border-white/15 rounded-lg disabled:opacity-50"
                          >
                            <RefreshCw className="w-3 h-3" />
                            <span>Tarik</span>
                          </button>
                          <button
                            type="button"
                            disabled={syncBusy}
                            onClick={() => {
                              setConfirmDeleteCloud(false);
                              onDisconnectSync();
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-[#575047] dark:text-[#CFC9BE] bg-[#F8F4EC] dark:bg-white/10 hover:bg-white dark:hover:bg-white/15 border border-[#D6CEBE]/80 dark:border-white/15 rounded-lg disabled:opacity-50"
                          >
                            <Unlink className="w-3 h-3" />
                            <span>Putuskan</span>
                          </button>
                          <button
                            type="button"
                            disabled={syncBusy}
                            onClick={() => setConfirmDeleteCloud((prev) => !prev)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-red-700 dark:text-red-300 bg-red-50/80 dark:bg-red-950/35 hover:bg-red-100 dark:hover:bg-red-950/55 border border-red-200 dark:border-red-500/30 rounded-lg disabled:opacity-50"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Hapus Cloud</span>
                          </button>
                        </div>
                      </div>

                      {confirmDeleteCloud && (
                        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg bg-red-50/85 dark:bg-red-950/40 border border-red-200/90 dark:border-red-500/30">
                          <p className="text-[11px] text-red-800 dark:text-red-200">
                            Hapus permanen data <strong>@{syncUsername}</strong> di cloud?
                          </p>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={syncBusy}
                              onClick={() => {
                                setConfirmDeleteCloud(false);
                                onDeleteCloudSync();
                              }}
                              className="px-2.5 py-1 text-[11px] font-semibold text-white bg-red-700 hover:bg-red-800 rounded-md disabled:opacity-50"
                            >
                              Ya, Hapus
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteCloud(false)}
                              className="px-2.5 py-1 text-[11px] font-semibold text-[#575047] dark:text-[#CFC9BE] hover:underline"
                            >
                              Batal
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <form onSubmit={handleSubmitSync} className="space-y-2">
                      <label
                        htmlFor="secret-sync-username"
                        className="block text-[11px] font-medium text-[#575047] dark:text-[#A8A298]"
                      >
                        Username unik (3–24 karakter: huruf kecil, angka, _ atau -)
                      </label>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          id="secret-sync-username"
                          type="text"
                          value={usernameInput}
                          onChange={(e) => {
                            setUsernameInput(e.target.value);
                            if (syncMessage) onClearSyncMessage();
                          }}
                          maxLength={24}
                          autoCapitalize="none"
                          autoCorrect="off"
                          spellCheck={false}
                          placeholder="contoh: lentera_7842"
                          className="flex-1 px-3 py-1.5 min-h-[36px] text-xs sm:text-sm font-mono ios-glass-inset text-[#1C1917] dark:text-[#EFECE6] placeholder:text-[#8C8377] dark:placeholder:text-[#6E6A62] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#6B4423] dark:focus:ring-emerald-400"
                        />
                        <button
                          type="submit"
                          disabled={syncBusy || usernameInput.trim().length < 3}
                          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 min-h-[36px] bg-[#6B4423] hover:bg-[#54341A] dark:bg-emerald-700 dark:hover:bg-emerald-600 text-white text-xs font-semibold rounded-lg transition-colors disabled:opacity-50 shrink-0"
                        >
                          {syncBusy ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Cloud className="w-3.5 h-3.5" />
                          )}
                          <span>Hubungkan / Simpan</span>
                        </button>
                      </div>
                    </form>
                  )}

                  {syncMessage && (
                    <p
                      className={`text-[11px] leading-snug ${
                        syncMessage.type === 'error'
                          ? 'text-red-700 dark:text-red-300'
                          : syncMessage.type === 'success'
                            ? 'text-[#6B4423] dark:text-emerald-300'
                            : 'text-[#575047] dark:text-[#A8A298]'
                      }`}
                    >
                      {syncMessage.text}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Footer Actions */}
      <div className="pt-1 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onOpenReader}
          className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[40px] bg-[#6B4423] hover:bg-[#54341A] dark:bg-emerald-700 dark:hover:bg-emerald-600 text-white text-xs sm:text-sm font-semibold rounded-xl shadow-xs transition-all active:scale-[0.985]"
        >
          <BookOpen className="w-4 h-4" />
          Kembali ke QS. {activeSurahName}
        </button>

        <button
          type="button"
          onClick={onResetPrefs}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] text-xs font-medium text-[#575047] dark:text-[#A8A298] hover:text-[#1C1917] dark:hover:text-[#EFECE6] ios-glass ios-glass-interactive rounded-xl"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Kembalikan Pengaturan Awal
        </button>
      </div>
    </div>
  );
}

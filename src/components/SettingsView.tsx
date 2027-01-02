import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Cloud,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Minus,
  Moon,
  Plus,
  RefreshCw,
  RotateCcw,
  Sun,
  Trash2,
  Unlink,
  X,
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

const DRAWER_EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';

interface SyncMessage {
  type: 'success' | 'error' | 'info';
  text: string;
}

interface SettingsViewProps {
  open: boolean;
  prefs: ReadingPreferences;
  bookmarksCount: number;
  onUpdatePrefs: (patch: Partial<ReadingPreferences>) => void;
  onResetPrefs: () => void;
  onClose: () => void;
  onOpenBookmarks: () => void;
  syncUsername: string | null;
  syncHasPin: boolean;
  syncBusy: boolean;
  syncMessage: SyncMessage | null;
  lastSyncedAt: number | null;
  onConnectSync: (username: string, pin: string) => void;
  onUpdateSyncPin: (newPin: string) => void;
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
  open,
  prefs,
  bookmarksCount,
  onUpdatePrefs,
  onResetPrefs,
  onClose,
  onOpenBookmarks,
  syncUsername,
  syncHasPin,
  syncBusy,
  syncMessage,
  lastSyncedAt,
  onConnectSync,
  onUpdateSyncPin,
  onPullSync,
  onDisconnectSync,
  onDeleteCloudSync,
  onClearSyncMessage,
}: SettingsViewProps) {
  const [showTajwidLegend, setShowTajwidLegend] = useState(false);
  const [showAboutQuran, setShowAboutQuran] = useState(false);
  const [showPrivacyNote, setShowPrivacyNote] = useState(false);
  const [usernameInput, setUsernameInput] = useState('');
  const [pinInput, setPinInput] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [showEditPin, setShowEditPin] = useState(false);
  const [newPinInput, setNewPinInput] = useState('');
  const [confirmDeleteCloud, setConfirmDeleteCloud] = useState(false);
  const [drawerSettled, setDrawerSettled] = useState(false);

  const panelRef = useRef<HTMLDivElement | null>(null);
  const backdropRef = useRef<HTMLDivElement | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const closingRef = useRef(false);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    startTime: number;
    lastX: number;
    width: number;
    locked: 'none' | 'horizontal' | 'vertical';
  } | null>(null);

  const clearCloseTimer = () => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const dismissSmooth = (afterClose?: () => void) => {
    if (closingRef.current) return;
    closingRef.current = true;
    clearCloseTimer();

    const panel = panelRef.current;
    const backdrop = backdropRef.current;
    if (panel) {
      panel.style.animation = 'none';
      panel.style.transition = `transform 240ms ${DRAWER_EASE}`;
      panel.style.transform = 'translate3d(100%, 0, 0)';
    }
    if (backdrop) {
      backdrop.style.animation = 'none';
      backdrop.style.transition = 'opacity 220ms ease-out';
      backdrop.style.opacity = '0';
    }

    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null;
      closingRef.current = false;
      onClose();
      if (afterClose) afterClose();
    }, 245);
  };

  useEffect(() => {
    if (!open) {
      closingRef.current = false;
      dragRef.current = null;
      setDrawerSettled(false);
      clearCloseTimer();
      return;
    }
    setDrawerSettled(false);
    const settleTimer = window.setTimeout(() => {
      setDrawerSettled(true);
    }, 300);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        dismissSmooth();
      }
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(settleTimer);
      clearCloseTimer();
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, syncUsername]);

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (closingRef.current) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    const target = event.target as HTMLElement | null;
    if (target?.closest('input, select, textarea, [role="switch"]')) return;

    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startTime: Date.now(),
      lastX: event.clientX,
      width: panelRef.current?.getBoundingClientRect().width ?? window.innerWidth,
      locked: 'none',
    };
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId || closingRef.current) return;

    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    drag.lastX = event.clientX;

    if (drag.locked === 'vertical') return;
    if (drag.locked === 'none') {
      if (Math.abs(dy) > 10 && Math.abs(dy) >= Math.abs(dx)) {
        drag.locked = 'vertical';
        return;
      }
      if (dx > 8 && dx > Math.abs(dy) * 1.25) {
        drag.locked = 'horizontal';
        try {
          event.currentTarget.setPointerCapture(event.pointerId);
        } catch {
          // Pointer capture unavailable
        }
        if (panelRef.current) panelRef.current.style.animation = 'none';
        if (backdropRef.current) backdropRef.current.style.animation = 'none';
      } else if (dx < -8) {
        drag.locked = 'vertical';
        return;
      } else {
        return;
      }
    }

    const offset = Math.max(0, dx);
    if (panelRef.current) {
      panelRef.current.style.transition = 'none';
      panelRef.current.style.transform = `translate3d(${offset}px, 0, 0)`;
    }
    if (backdropRef.current) {
      backdropRef.current.style.transition = 'none';
      const progress = Math.max(0, Math.min(1, offset / Math.max(200, drag.width)));
      backdropRef.current.style.opacity = String(1 - progress);
    }
  };

  const handlePointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    dragRef.current = null;

    if (drag.locked !== 'horizontal') return;
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      // Ignore if not captured
    }

    const dx = drag.lastX - drag.startX;
    const elapsed = Math.max(1, Date.now() - drag.startTime);
    const velocity = dx / elapsed;
    const shouldClose = dx >= Math.max(80, drag.width * 0.28) || (dx >= 40 && velocity >= 0.4);

    if (shouldClose) {
      dismissSmooth();
    } else {
      const panel = panelRef.current;
      if (panel) {
        panel.style.transition = `transform 220ms ${DRAWER_EASE}`;
        panel.style.transform = 'translate3d(0, 0, 0)';
        window.setTimeout(() => {
          if (panelRef.current && !closingRef.current && !dragRef.current) {
            panelRef.current.style.transition = '';
            panelRef.current.style.transform = '';
          }
        }, 235);
      }
      if (backdropRef.current) {
        backdropRef.current.style.transition = 'opacity 200ms ease-out';
        backdropRef.current.style.opacity = '1';
      }
    }
  };

  const handleSubmitSync = (e: FormEvent) => {
    e.preventDefault();
    if (syncBusy) return;
    onConnectSync(usernameInput, pinInput);
  };

  const handleSubmitNewPin = (e: FormEvent) => {
    e.preventDefault();
    if (syncBusy) return;
    onUpdateSyncPin(newPinInput);
    setNewPinInput('');
    setShowEditPin(false);
  };

  if (!open) return null;

  return (
    <div
      ref={backdropRef}
      className="fixed inset-0 z-50 bg-black/32 dark:bg-black/58 bottom-sheet-backdrop-enter"
      onClick={() => dismissSmooth()}
    >
      <aside
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-drawer-title"
        onAnimationEnd={(e) => {
          if (e.target === e.currentTarget) {
            setDrawerSettled(true);
          }
        }}
        onClick={(e) => e.stopPropagation()}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={`absolute inset-y-0 right-0 w-full sm:max-w-md flex flex-col settings-drawer-surface settings-drawer-text border-l border-[#D6CEBE]/75 dark:border-white/12 shadow-2xl touch-pan-y ${
          drawerSettled ? '' : 'settings-drawer-enter'
        }`}
      >
        {/* Sticky Drawer Header */}
        <header className="shrink-0 settings-header-surface border-b px-3.5 sm:px-4 h-12 sm:h-[52px] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => dismissSmooth()}
              aria-label="Tutup pengaturan"
              className="inline-flex items-center justify-center w-8 h-8 -ml-1 rounded-full text-[#6B4423] dark:text-emerald-300 hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
            >
              <ArrowLeft className="w-4.5 h-4.5" />
            </button>
            <h1
              id="settings-drawer-title"
              className="text-base font-bold text-[#1C1917] dark:text-[#EFECE6] truncate"
            >
              Pengaturan
            </h1>
          </div>

          <button
            type="button"
            onClick={() => dismissSmooth()}
            aria-label="Tutup panel pengaturan"
            className="inline-flex items-center justify-center w-8 h-8 rounded-full text-[#575047] dark:text-[#A8A298] hover:text-[#1C1917] dark:hover:text-[#EFECE6] hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        {/* Scrollable Drawer Content */}
        <div className="flex-1 overflow-y-auto overscroll-contain px-3.5 sm:px-4 py-3.5 pb-[max(1.5rem,env(safe-area-inset-bottom))] space-y-3.5">
          {/* Quick Access to Saved Verses (Bookmarks) Page */}
          <button
            type="button"
            onClick={() => dismissSmooth(onOpenBookmarks)}
            className="w-full rounded-[16px] settings-card settings-card-interactive px-4 py-2.5 flex items-center justify-between gap-3 text-left"
          >
            <span className="inline-flex items-center gap-2.5 min-w-0">
              <Bookmark className="w-4 h-4 text-[#855E2A] dark:text-amber-400 shrink-0" />
              <span className="text-[13.5px] sm:text-sm font-semibold text-[#1C1917] dark:text-[#EFECE6] truncate">
                Ayat Tersimpan
              </span>
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#6B6257] dark:text-[#9C968B] tabular-nums shrink-0">
              <span>{bookmarksCount} ayat</span>
              <ChevronRight className="w-4 h-4" />
            </span>
          </button>

          {/* Featured Section: Sinkronisasi Cloud (Username Unik + PIN Opsional) */}
          <section className="space-y-1.5">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-[11px] font-semibold tracking-wider text-[#6B6257] dark:text-[#9C968B]">
                Sinkronisasi Cloud · Tanpa Email
              </h2>
              <span className="text-[10.5px] font-semibold text-[#6B4423] dark:text-emerald-300">
                Gratis
              </span>
            </div>

            <div className="rounded-[18px] settings-card p-3.5 space-y-2.5">
              <div className="flex items-start gap-2.5">
                <Cloud className="w-4 h-4 mt-0.5 text-[#6B4423] dark:text-emerald-300 shrink-0" />
                <div className="min-w-0 space-y-0.5">
                  <p className="text-[13px] font-semibold text-[#1C1917] dark:text-[#EFECE6]">
                    {syncUsername ? `Terhubung sebagai @${syncUsername}` : 'Simpan Lintas Perangkat'}
                  </p>
                  <p className="text-[11.5px] text-[#575047] dark:text-[#A8A298] leading-snug">
                    {syncUsername
                      ? syncHasPin
                        ? 'Dilindungi PIN opsional. Terakhir dibaca, ayat tersimpan (maks. 40), & pengaturan tersinkron otomatis.'
                        : 'Tanpa PIN. Anda bisa menambahkan PIN opsional kapan saja agar lebih aman.'
                      : 'Cukup buat username unik (plus PIN opsional) untuk menyimpan terakhir dibaca, hingga 40 ayat tersimpan, & pengaturan tanpa email atau nomor HP.'}
                  </p>
                </div>
              </div>

              {syncUsername ? (
                <div className="space-y-2 pt-1.5 border-t border-[#D6CEBE]/45 dark:border-white/10">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-1.5 min-w-0 text-[11px] text-[#6B6257] dark:text-[#9C968B]">
                      {syncBusy ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-[#6B4423] dark:text-emerald-300 shrink-0" />
                      ) : (
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#6B4423] dark:text-emerald-400 shrink-0" />
                      )}
                      <span>
                        {syncBusy
                          ? 'Menyinkronkan...'
                          : lastSyncedAt
                            ? `Tersinkron ${formatSyncTime(lastSyncedAt)}`
                            : 'Aktif'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 font-medium text-[#6B4423] dark:text-emerald-300">
                        <Lock className="w-3 h-3" />
                        {syncHasPin ? 'PIN aktif' : 'Tanpa PIN'}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      disabled={syncBusy}
                      onClick={() => {
                        setConfirmDeleteCloud(false);
                        setShowEditPin(false);
                        onPullSync();
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold text-[#1C1917] dark:text-[#EFECE6] settings-inset hover:opacity-90 rounded-lg disabled:opacity-50"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>Tarik</span>
                    </button>
                    <button
                      type="button"
                      disabled={syncBusy}
                      onClick={() => {
                        setConfirmDeleteCloud(false);
                        setShowEditPin((prev) => !prev);
                        setNewPinInput('');
                        onClearSyncMessage();
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold text-[#6B4423] dark:text-emerald-300 settings-inset hover:opacity-90 rounded-lg disabled:opacity-50"
                    >
                      <Lock className="w-3 h-3" />
                      <span>{syncHasPin ? 'Ubah PIN' : 'Pasang PIN'}</span>
                    </button>
                    <button
                      type="button"
                      disabled={syncBusy}
                      onClick={() => {
                        setConfirmDeleteCloud(false);
                        setShowEditPin(false);
                        onDisconnectSync();
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold text-[#575047] dark:text-[#CFC9BE] settings-inset hover:opacity-90 rounded-lg disabled:opacity-50"
                    >
                      <Unlink className="w-3 h-3" />
                      <span>Putuskan</span>
                    </button>
                    <button
                      type="button"
                      disabled={syncBusy}
                      onClick={() => {
                        setShowEditPin(false);
                        setConfirmDeleteCloud((prev) => !prev);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-500/30 rounded-lg disabled:opacity-50"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Hapus</span>
                    </button>
                  </div>

                  {showEditPin && (
                    <form
                      onSubmit={handleSubmitNewPin}
                      className="pt-2 border-t border-[#D6CEBE]/45 dark:border-white/10 space-y-2"
                    >
                      <label
                        htmlFor="edit-sync-pin"
                        className="block text-[11px] font-medium text-[#575047] dark:text-[#A8A298]"
                      >
                        PIN baru (4–6 angka, atau kosongkan untuk hapus PIN)
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          id="edit-sync-pin"
                          type={showPin ? 'text' : 'password'}
                          inputMode="numeric"
                          pattern="[0-9]*"
                          maxLength={6}
                          value={newPinInput}
                          onChange={(e) => setNewPinInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                          placeholder="Kosong = tanpa PIN"
                          className="flex-1 px-3 py-1.5 min-h-[34px] text-xs font-mono tabular-nums settings-inset text-[#1C1917] dark:text-[#EFECE6] placeholder:text-[#8C8377] dark:placeholder:text-[#6E6A62] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#6B4423] dark:focus:ring-emerald-400"
                        />
                        <button
                          type="submit"
                          disabled={syncBusy}
                          className="px-3 py-1.5 min-h-[34px] text-[11px] font-semibold text-white bg-[#6B4423] hover:bg-[#54341A] dark:bg-emerald-700 dark:hover:bg-emerald-600 rounded-lg disabled:opacity-50 shrink-0"
                        >
                          {newPinInput.trim() ? 'Simpan PIN' : 'Hapus PIN'}
                        </button>
                      </div>
                    </form>
                  )}

                  {confirmDeleteCloud && (
                    <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-500/30">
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
                <form
                  onSubmit={handleSubmitSync}
                  className="pt-1.5 border-t border-[#D6CEBE]/45 dark:border-white/10 space-y-2"
                >
                  <div className="space-y-1.5">
                    <input
                      id="featured-sync-username"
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
                      aria-label="Username unik (3–24 karakter)"
                      placeholder="Username unik (contoh: lentera_7842)"
                      className="w-full px-3 py-1.5 min-h-[36px] text-xs sm:text-[13px] font-mono settings-inset text-[#1C1917] dark:text-[#EFECE6] placeholder:text-[#8C8377] dark:placeholder:text-[#6E6A62] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#6B4423] dark:focus:ring-emerald-400"
                    />

                    <div className="flex items-center gap-2">
                      <div className="relative flex-1 min-w-0">
                        <input
                          id="featured-sync-pin"
                          type={showPin ? 'text' : 'password'}
                          inputMode="numeric"
                          pattern="[0-9]*"
                          maxLength={6}
                          value={pinInput}
                          onChange={(e) => {
                            setPinInput(e.target.value.replace(/\D/g, '').slice(0, 6));
                            if (syncMessage) onClearSyncMessage();
                          }}
                          aria-label="PIN opsional 4 sampai 6 angka"
                          placeholder="PIN opsional (4–6 angka)"
                          className="w-full pl-3 pr-8 py-1.5 min-h-[36px] text-xs sm:text-[13px] font-mono tabular-nums settings-inset text-[#1C1917] dark:text-[#EFECE6] placeholder:text-[#8C8377] dark:placeholder:text-[#6E6A62] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#6B4423] dark:focus:ring-emerald-400"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPin((prev) => !prev)}
                          aria-label={showPin ? 'Sembunyikan PIN' : 'Tampilkan PIN'}
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-[#787066] dark:text-[#9C968B] hover:text-[#1C1917] dark:hover:text-[#EFECE6]"
                        >
                          {showPin ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                      </div>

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
                        <span>Hubungkan</span>
                      </button>
                    </div>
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
          </section>

          {/* Section: Layer Toggles (Compact Grouped Glass Panel) */}
          <section className="space-y-1.5">
            <h2 className="text-[11px] font-semibold tracking-wider text-[#6B6257] dark:text-[#9C968B] px-1">
              Tampilan Ayat, Tajwid &amp; Tafsir
            </h2>
            <div className="rounded-[18px] settings-card divide-y divide-[#D6CEBE]/45 dark:divide-white/10 overflow-hidden">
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
                  <div className="mx-3 mb-2.5 rounded-xl bg-[#E7DFCF]/55 dark:bg-white/[0.04] border border-[#D6CEBE]/70 dark:border-white/10 overflow-hidden">
                    <div className="flex items-center justify-between gap-3 px-3 py-1.5 border-b border-[#D6CEBE]/60 dark:border-white/10">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#1C1917] dark:text-[#EFECE6]">
                        <AlertCircle className="w-3 h-3 text-[#6B4423] dark:text-emerald-300 shrink-0" />
                        Keterangan Warna Tajwid
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowTajwidLegend(false)}
                        className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#6B4423] dark:text-emerald-300 hover:underline rounded shrink-0"
                      >
                        <span>Tutup</span>
                        <ChevronUp className="w-3 h-3" />
                      </button>
                    </div>

                    <div className="divide-y divide-[#D6CEBE]/50 dark:divide-white/10">
                      {TAJWID_LEGEND.map((item) => (
                        <div
                          key={item.id}
                          className="px-3 py-2 flex items-center justify-between gap-2.5"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              aria-hidden="true"
                              className={`w-2.5 h-2.5 rounded-full shrink-0 ${item.swatchClass}`}
                            />
                            <div className="min-w-0">
                              <h3 className={`text-[11.5px] font-semibold ${item.textClass}`}>
                                {item.name}
                              </h3>
                              <p className="text-[10.5px] text-[#6B6257] dark:text-[#9C968B]">
                                {item.letters}
                              </p>
                            </div>
                          </div>

                          <p
                            lang="ar"
                            dir="rtl"
                            className="font-arabic text-lg text-[#1C1917] dark:text-[#F5F2EB] leading-relaxed shrink-0"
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
                <div className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[13.5px] sm:text-sm font-medium text-[#1C1917] dark:text-[#EFECE6]">
                    Jenis Tafsir Utama
                  </p>

                  <div className="inline-flex items-center p-0.5 settings-inset rounded-lg shrink-0">
                    {(
                      [
                        { id: 'wajiz', label: 'Wajiz' },
                        { id: 'tahlili', label: 'Tahlili' },
                      ] as const satisfies readonly { id: TafsirType; label: string }[]
                    ).map((option) => {
                      const active = prefs.tafsirType === option.id;
                      return (
                        <button
                          key={option.id}
                          type="button"
                          onClick={() => onUpdatePrefs({ tafsirType: option.id })}
                          className={`px-3 py-1 min-h-[28px] text-xs font-semibold rounded-md transition-all whitespace-nowrap shrink-0 ${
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

            <div className="rounded-[18px] settings-card divide-y divide-[#D6CEBE]/45 dark:divide-white/10 overflow-hidden">
              <div className="px-4 py-2 flex items-center justify-between gap-3">
                <span className="text-[13.5px] sm:text-sm font-medium text-[#1C1917] dark:text-[#EFECE6]">
                  Pratinjau Teks
                </span>

                <div className="inline-flex items-center settings-inset rounded-lg p-0.5">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdatePrefs({ arabicFontSize: Math.max(24, prefs.arabicFontSize - 2) })
                    }
                    aria-label="Perkecil huruf Arab"
                    className="px-2.5 py-1 min-h-[28px] text-[#575047] dark:text-[#A8A298] hover:text-[#1C1917] dark:hover:text-[#EFECE6] rounded-md"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="px-2 text-xs font-semibold text-[#1C1917] dark:text-[#EFECE6] tabular-nums">
                    {prefs.arabicFontSize}px
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdatePrefs({ arabicFontSize: Math.min(50, prefs.arabicFontSize + 2) })
                    }
                    aria-label="Perbesar huruf Arab"
                    className="px-2.5 py-1 min-h-[28px] text-[#575047] dark:text-[#A8A298] hover:text-[#1C1917] dark:hover:text-[#EFECE6] rounded-md"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="px-4 py-3 space-y-1.5">
                <p
                  lang="ar"
                  dir="rtl"
                  style={{ fontSize: `${prefs.arabicFontSize}px` }}
                  className="font-arabic text-right text-[#1C1917] dark:text-[#F5F2EB] leading-[2.1]"
                >
                  <TajwidText
                    text="وَبِالْاٰخِرَةِ هُمْ يُوْقِنُوْنَ"
                    enabled={prefs.enableTajwid}
                  />
                </p>
                {prefs.showLatin && (
                  <p className="font-reading text-[13px] italic text-[#6B4423] dark:text-emerald-300 leading-relaxed">
                    Wa bil-ākhirati hum yūqinūn(a).
                  </p>
                )}
                {prefs.showTranslation && (
                  <p className="font-reading text-[13px] text-[#292524] dark:text-[#E2DED5] leading-relaxed">
                    Dan mereka yakin akan adanya akhirat.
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

            <div className="rounded-[18px] settings-card divide-y divide-[#D6CEBE]/45 dark:divide-white/10 overflow-hidden">
              <div className="px-4 py-2.5 space-y-1.5">
                <label
                  htmlFor="settings-qari-select"
                  className="block text-[13.5px] sm:text-sm font-medium text-[#1C1917] dark:text-[#EFECE6]"
                >
                  Pilihan Qari Murottal
                </label>
                <select
                  id="settings-qari-select"
                  value={prefs.qari}
                  onChange={(e) => onUpdatePrefs({ qari: e.target.value as QariCode })}
                  className="w-full px-3 py-1.5 min-h-[36px] text-xs sm:text-sm font-medium settings-inset text-[#1C1917] dark:text-[#EFECE6] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#6B4423]"
                >
                  {QARI_OPTIONS.map((q) => (
                    <option key={q.code} value={q.code} className="bg-[#F8F4EC] dark:bg-[#171A17]">
                      {q.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
                <span className="text-[13.5px] sm:text-sm font-medium text-[#1C1917] dark:text-[#EFECE6]">
                  Kecepatan Audio
                </span>

                <div
                  role="group"
                  aria-label="Kecepatan audio murottal"
                  className="inline-flex items-center p-0.5 settings-inset rounded-lg shrink-0"
                >
                  {(
                    [
                      { value: 0.8, label: '0,8×' },
                      { value: 1, label: '1×' },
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
                        className={`px-3 py-1 min-h-[28px] text-xs font-semibold rounded-md tabular-nums transition-all whitespace-nowrap shrink-0 ${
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

              <div className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
                <span className="text-[13.5px] sm:text-sm font-medium text-[#1C1917] dark:text-[#EFECE6]">
                  Tema Halaman
                </span>

                <div className="inline-flex items-center p-0.5 settings-inset rounded-lg">
                  <button
                    type="button"
                    onClick={() => onUpdatePrefs({ theme: 'light' })}
                    className={`inline-flex items-center gap-1.5 px-3 py-1 min-h-[28px] text-xs font-semibold rounded-md transition-all ${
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
                    className={`inline-flex items-center gap-1.5 px-3 py-1 min-h-[28px] text-xs font-semibold rounded-md transition-all ${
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
          <section className="rounded-[18px] settings-card overflow-hidden">
            <button
              type="button"
              onClick={() => setShowAboutQuran((prev) => !prev)}
              aria-expanded={showAboutQuran}
              className="w-full flex items-center justify-between gap-3 px-4 py-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#6B4423]"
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
              <div className="border-t border-[#D6CEBE]/45 dark:border-white/10 p-3.5 space-y-3 text-xs text-[#292524] dark:text-[#DDD8CE] leading-relaxed">
                <div className="space-y-1">
                  <h3 className="font-semibold text-[#1C1917] dark:text-[#EFECE6]">
                    Dibangun dengan Bantuan AI, Berbasis Rujukan Resmi
                  </h3>
                  <p>
                    Tampilan dan sistem aplikasi Al-Qur&apos;an digital{' '}
                    <strong>Tenda Berbagi Kasih</strong> dirancang serta dibangun dengan bantuan
                    kecerdasan buatan (AI) agar ringan, rapi, dan mudah digunakan. Seluruh isi ayat
                    suci Al-Qur&apos;an, transliterasi, terjemahan, tafsir, serta audio murottal
                    tidak dikarang oleh AI, melainkan diambil langsung dari rujukan resmi yang
                    terpercaya.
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
                    <strong>Lajnah Pentashihan Mushaf Al-Qur&apos;an (LPMQ) Kemenag RI</strong>{' '}
                    yang disajikan melalui layanan data terbuka <strong>eQuran.id</strong>.
                  </p>
                </div>

                <div className="space-y-1">
                  <h3 className="font-semibold text-[#1C1917] dark:text-[#EFECE6]">
                    Rujukan Tafsir Wajiz &amp; Tafsir Tahlili
                  </h3>
                  <p>
                    Penjelasan <strong>Tafsir Tahlili</strong> bersumber dari Tafsir resmi
                    Kementerian Agama RI melalui <strong>eQuran.id</strong>, sedangkan{' '}
                    <strong>Tafsir Wajiz</strong> (ringkas) merujuk pada Tafsir Wajiz LPMQ
                    Kementerian Agama RI melalui layanan terbuka{' '}
                    <strong>Quran API (gading.dev / quran-api-id)</strong>.
                  </p>
                </div>

                <div className="space-y-1">
                  <h3 className="font-semibold text-[#1C1917] dark:text-[#EFECE6]">
                    Audio Murottal &amp; Tipografi
                  </h3>
                  <p>
                    Bacaan murottal berasal dari rekaman enam qari internasional melalui layanan
                    eQuran.id. Penulisan teks Arab menggunakan huruf <strong>Amiri</strong> dan teks
                    bacaan Latin menggunakan <strong>Source Sans 3</strong>.
                  </p>
                </div>
              </div>
            )}
          </section>

          {/* Section: Catatan Cookie & Privasi (+ Hidden Optional Username-Only Cloud Sync) */}
          <section className="rounded-[18px] settings-card overflow-hidden">
            <button
              type="button"
              onClick={() => setShowPrivacyNote((prev) => !prev)}
              aria-expanded={showPrivacyNote}
              className="w-full flex items-center justify-between gap-3 px-4 py-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#6B4423]"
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
              <div className="border-t border-[#D6CEBE]/45 dark:border-white/10 p-3.5 space-y-2.5 text-xs text-[#292524] dark:text-[#DDD8CE] leading-relaxed">
                <p>
                  Aplikasi Al-Qur&apos;an ini <strong>tidak menggunakan cookie pelacakan</strong>,
                  bebas iklan, tidak memakai analitik pihak ketiga, dan tidak meminta email maupun
                  nomor telepon.
                </p>
                <p>
                  Secara bawaan, seluruh pengaturan tampilan, ukuran huruf, pilihan qari, surah
                  terakhir dibaca, serta ayat yang Anda simpan tersimpan lokal di perangkat Anda.
                  Jika Anda mengaktifkan <strong>Sinkronisasi Cloud</strong> di bagian atas menu
                  Pengaturan, hanya data ringkas tersebut (tanpa teks ayat penuh) yang dikirim ke
                  cloud gratis. Bila memakai <strong>PIN opsional</strong>, PIN diubah menjadi kode
                  acak (hash SHA-256) sebelum disimpan sehingga tidak pernah disimpan dalam bentuk
                  angka asli.
                </p>
              </div>
            )}
          </section>

          {/* Reset Footer */}
          <div className="pt-1 flex justify-end">
            <button
              type="button"
              onClick={onResetPrefs}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 min-h-[34px] text-xs font-medium text-[#575047] dark:text-[#A8A298] hover:text-[#1C1917] dark:hover:text-[#EFECE6] settings-card settings-card-interactive rounded-xl"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Kembalikan Pengaturan Awal
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}

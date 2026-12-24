import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-4 z-50 inline-flex items-center gap-2 rounded-2xl ios-glass-bar border border-amber-400/50 dark:border-amber-600/40 px-3.5 py-2 text-xs font-medium text-[#78350F] dark:text-amber-200"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>Mode Offline — Menampilkan data surah yang tersimpan.</span>
    </div>
  );
}

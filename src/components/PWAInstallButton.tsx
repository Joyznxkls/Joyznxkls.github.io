import { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] text-xs sm:text-sm font-semibold text-white bg-[#6B4423] hover:bg-[#54341A] dark:bg-emerald-700 dark:hover:bg-emerald-600 rounded-xl shadow-xs transition-colors whitespace-nowrap shrink-0"
      >
        <Download className="w-4 h-4" />
        <span>Install Aplikasi di HP</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowGuide(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] text-xs sm:text-sm font-semibold ios-glass-inset text-[#6B4423] dark:text-emerald-300 rounded-xl transition-colors whitespace-nowrap shrink-0"
        >
          <Share className="w-4 h-4" />
          <span>Pasang di iPhone / iPad</span>
        </button>

        {showGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-sm p-4"
          >
            <div className="w-full max-w-sm rounded-[24px] ios-glass-bar border p-6 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <h3
                  id="ios-install-title"
                  className="font-bold text-lg text-[#1C1917] dark:text-[#EFECE6]"
                >
                  Pasang di iPhone / iPad
                </h3>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  aria-label="Tutup panduan"
                  className="p-1.5 rounded-full text-[#575047] hover:text-[#1C1917] dark:text-[#9C968B] dark:hover:text-[#EFECE6]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="text-sm text-[#292524] dark:text-[#DDD8CE] space-y-2 list-decimal list-inside leading-relaxed">
                <li>
                  Ketuk ikon <strong>Bagikan (Share)</strong> pada bilah bawah Safari.
                </li>
                <li>
                  Gulir ke bawah lalu pilih <strong>Tambah ke Layar Utama (Add to Home Screen)</strong>.
                </li>
                <li>
                  Ketuk <strong>Tambah</strong> untuk memasang ikon aplikasi Al-Qur&apos;an.
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="w-full py-2.5 min-h-[42px] text-sm font-semibold text-white bg-[#6B4423] hover:bg-[#54341A] dark:bg-emerald-700 rounded-xl transition-colors"
              >
                Mengerti
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}

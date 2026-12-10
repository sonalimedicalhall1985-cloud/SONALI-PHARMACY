import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { translate } from '../locales';
import type { AppLanguage } from '../types';

interface PWAInstallButtonProps {
  language: AppLanguage;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ language }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => {
          void install();
        }}
        className="min-h-12 px-4 rounded-[12px] border border-app-border bg-app-card text-app-text hover:bg-app-subtle text-sm font-medium flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer"
      >
        <Download className="w-4 h-4 text-app-accent" aria-hidden="true" />
        <span>{translate(language, 'installApp')}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="min-h-12 px-4 rounded-[12px] border border-app-border bg-app-card text-app-text hover:bg-app-subtle text-sm font-medium flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer"
        >
          <Smartphone className="w-4 h-4 text-app-accent" aria-hidden="true" />
          <span>{translate(language, 'installOnIOS')}</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
            <div className="w-full max-w-sm app-card p-6 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-base font-bold text-app-text">
                  {translate(language, 'iosInstallTitle')}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label={translate(language, 'close')}
                  className="min-h-12 min-w-12 rounded-[12px] flex items-center justify-center text-app-muted hover:bg-app-subtle cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <ol className="space-y-2 text-sm text-app-text list-decimal list-inside">
                <li>{translate(language, 'iosInstallStep1')}</li>
                <li>{translate(language, 'iosInstallStep2')}</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full min-h-12 rounded-[12px] bg-app-accent hover:opacity-95 text-app-on-accent text-sm font-semibold transition-all duration-150 cursor-pointer"
              >
                {translate(language, 'close')}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

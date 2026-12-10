import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { translate } from '../locales';
import type { AppLanguage } from '../types';

interface OfflineIndicatorProps {
  language: AppLanguage;
}

export const OfflineIndicator: React.FC<OfflineIndicatorProps> = ({ language }) => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="bg-amber-800 text-white px-4 py-2.5 text-xs font-semibold flex items-center justify-center gap-2 border-b border-amber-900"
    >
      <WifiOff className="w-4 h-4 shrink-0" aria-hidden="true" />
      <span>{translate(language, 'offlineBanner')}</span>
    </div>
  );
};

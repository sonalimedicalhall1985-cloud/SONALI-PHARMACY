import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import type { AppLanguage } from '../../../types';
import { tHome } from '../i18n';

interface HomeErrorCardProps {
  language: AppLanguage;
  onRetry: () => void;
}

export const HomeErrorCard: React.FC<HomeErrorCardProps> = ({
  language,
  onRetry,
}) => (
  <div
    role="alert"
    className="app-card p-6 sm:p-8 text-center space-y-4 max-w-lg mx-auto"
  >
    <div className="w-12 h-12 rounded-2xl bg-app-danger-soft text-app-danger mx-auto flex items-center justify-center">
      <AlertCircle className="w-6 h-6" aria-hidden="true" />
    </div>
    <div className="space-y-1">
      <h2 className="text-base font-bold text-app-text">
        {tHome(language, 'loadErrorTitle')}
      </h2>
      <p className="text-sm text-app-muted">{tHome(language, 'loadErrorDesc')}</p>
    </div>
    <button
      type="button"
      onClick={onRetry}
      className="min-h-12 px-5 rounded-[12px] bg-app-accent text-app-on-accent text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
    >
      <RefreshCw className="w-4 h-4" aria-hidden="true" />
      <span>{tHome(language, 'retryBtn')}</span>
    </button>
  </div>
);

import React from 'react';
import { Receipt } from 'lucide-react';
import type { AppLanguage } from '../../../types';
import { tHome } from '../i18n';
import type { HomeNavigateOptions } from '../types';

interface HomeEmptyStateProps {
  language: AppLanguage;
  onNavigate: (opts: HomeNavigateOptions) => void;
}

export const HomeEmptyState: React.FC<HomeEmptyStateProps> = ({
  language,
  onNavigate,
}) => (
  <section
    aria-label={tHome(language, 'firstDayTitle')}
    className="home-fade-up app-card p-6 sm:p-8 text-center space-y-4"
    style={{ animationDelay: '120ms' }}
  >
    {/* Friendly Custom Clinic Receipt Illustration */}
    <div className="w-24 h-24 mx-auto flex items-center justify-center">
      <svg
        viewBox="0 0 96 96"
        className="w-24 h-24 text-app-accent"
        fill="none"
        aria-hidden="true"
      >
        <circle cx="48" cy="48" r="44" fill="currentColor" fillOpacity="0.12" />
        <rect
          x="26"
          y="20"
          width="44"
          height="54"
          rx="10"
          stroke="currentColor"
          strokeWidth="2.5"
          fill="var(--app-card)"
        />
        <path
          d="M35 35h26M35 44h18M35 53h22"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <circle cx="64" cy="64" r="13" fill="currentColor" />
        <path
          d="M59 64l3.5 3.5L69 60.5"
          stroke="var(--app-on-accent)"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>

    <div className="space-y-1.5 max-w-md mx-auto">
      <h2 className="text-lg font-bold text-app-text">
        {tHome(language, 'firstDayTitle')}
      </h2>
      <p className="text-sm text-app-muted leading-relaxed">
        {tHome(language, 'firstDayDesc')}
      </p>
    </div>

    <button
      type="button"
      onClick={() => onNavigate({ route: 'billing', billingIntent: 'pos' })}
      className="min-h-12 px-6 rounded-[14px] bg-app-accent hover:opacity-95 text-app-on-accent text-sm font-bold inline-flex items-center justify-center gap-2 active:scale-[0.97] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-app-accent cursor-pointer"
    >
      <Receipt className="w-4 h-4" aria-hidden="true" />
      <span>{tHome(language, 'firstDayCta')}</span>
    </button>
  </section>
);

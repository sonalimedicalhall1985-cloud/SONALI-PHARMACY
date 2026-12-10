import React from 'react';
import { Languages, LogOut, ShieldAlert } from 'lucide-react';
import { translate } from '../locales';
import type { AppLanguage, CenterSettings, ThemeId } from '../types';
import { PWAInstallButton } from './PWAInstallButton';
import { ThemeQuickPicker } from './ThemeQuickPicker';

interface AuthGateProps {
  mode: 'unauthenticated' | 'pending-role' | 'disabled';
  language: AppLanguage;
  theme: ThemeId;
  onToggleLanguage: () => void;
  onSelectTheme: (themeId: ThemeId) => void;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  isSigningIn: boolean;
  authError: string | null;
  userEmail?: string | null;
  settings: CenterSettings;
}

export const AuthGate: React.FC<AuthGateProps> = ({
  mode,
  language,
  theme,
  onToggleLanguage,
  onSelectTheme,
  onSignIn,
  onSignOut,
  isSigningIn,
  authError,
  userEmail,
  settings,
}) => {
  return (
    <div className="min-h-screen bg-app-bg text-app-text flex flex-col">
      <header className="w-full border-b border-app-border bg-[var(--app-header-glass)] backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-4 min-h-16 py-2 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div
              aria-hidden="true"
              className="w-10 h-10 rounded-[12px] bg-app-accent text-app-on-accent flex items-center justify-center shrink-0 font-bold text-lg shadow-sm"
            >
              S
            </div>
            <span className="text-base font-bold tracking-tight text-app-text truncate">
              {translate(language, 'brandFullName')}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleLanguage}
              className="min-h-12 px-3 rounded-[12px] border border-app-border bg-app-card text-sm font-medium text-app-text hover:bg-app-subtle flex items-center gap-2 whitespace-nowrap transition-colors duration-150 cursor-pointer"
            >
              <Languages className="w-4 h-4 text-app-accent" aria-hidden="true" />
              <span>{translate(language, 'languageToggleLabel')}</span>
            </button>
            <ThemeQuickPicker
              language={language}
              theme={theme}
              onSelectTheme={onSelectTheme}
            />
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-8 pb-[110px]">
        <div className="w-full max-w-md app-card p-6 sm:p-8 space-y-6">
          <div className="space-y-1.5">
            <h1 className="text-xl font-bold text-app-text">
              {translate(language, 'signInTitle')}
            </h1>
            <p className="text-sm text-app-muted">
              {translate(language, 'signInSubtitle')}
            </p>
          </div>

          <div className="h-px bg-app-border" />

          {mode === 'unauthenticated' ? (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <h2 className="text-base font-semibold text-app-text">
                  {translate(language, 'signInCardTitle')}
                </h2>
                <p className="text-base text-app-muted leading-relaxed">
                  {translate(language, 'signInDescription')}
                </p>
              </div>

              {authError && (
                <div
                  role="alert"
                  className="rounded-[12px] border border-app-danger/40 bg-app-danger-soft px-4 py-3 text-sm font-medium text-app-danger"
                >
                  {authError}
                </div>
              )}

              <button
                type="button"
                disabled={isSigningIn}
                onClick={() => {
                  void onSignIn();
                }}
                className="w-full min-h-12 px-5 rounded-[12px] bg-app-accent hover:opacity-95 disabled:opacity-60 disabled:cursor-not-allowed text-app-on-accent font-semibold text-base flex items-center justify-center gap-2 transition-all duration-150 cursor-pointer"
              >
                <span>
                  {isSigningIn
                    ? translate(language, 'signingIn')
                    : translate(language, 'signInWithGoogle')}
                </span>
              </button>

              <div className="pt-1 flex justify-center">
                <PWAInstallButton language={language} />
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <ShieldAlert className="w-5 h-5 text-app-warning shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h2 className="text-base font-semibold text-app-text">
                    {mode === 'disabled'
                      ? translate(language, 'disabledAccessTitle')
                      : translate(language, 'pendingAccessTitle')}
                  </h2>
                  <p className="text-sm text-app-muted leading-relaxed">
                    {mode === 'disabled'
                      ? translate(language, 'disabledAccessMessage')
                      : translate(language, 'pendingAccessMessage')}
                  </p>
                </div>
              </div>

              <div className="rounded-[12px] border border-app-border bg-app-subtle p-4 space-y-2 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-app-muted">{translate(language, 'signedInEmail')}</span>
                  <span className="font-mono text-app-text break-all">{userEmail || '-'}</span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-app-muted">{translate(language, 'helplineLabel')}</span>
                  <span className="font-mono text-app-text">
                    {settings.helplinePhone || translate(language, 'helplineNotSet')}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  void onSignOut();
                }}
                className="w-full min-h-12 px-5 rounded-[12px] bg-app-accent hover:opacity-95 text-app-on-accent font-semibold text-base flex items-center justify-center gap-2 transition-all duration-150 cursor-pointer"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                <span>{translate(language, 'switchAccount')}</span>
              </button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

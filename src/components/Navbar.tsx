import React, { useEffect, useRef, useState } from 'react';
import { Bell, ChevronRight, Languages } from 'lucide-react';
import { translate } from '../locales';
import type {
  ActiveRouteId,
  AppLanguage,
  PendingWorkItem,
  ThemeId,
  UserRole,
} from '../types';
import { formatGroupedNumber, getGreetingTranslationKey } from '../utils/formatters';
import { ROLE_BOTTOM_NAV } from '../utils/roles';
import { ThemeQuickPicker } from './ThemeQuickPicker';
import { UserAvatarMenu } from './UserAvatarMenu';

interface NavbarProps {
  language: AppLanguage;
  theme: ThemeId;
  activeRoute: ActiveRouteId;
  staffName: string;
  actualRole: UserRole;
  effectiveRole: UserRole;
  previewRole: UserRole;
  pendingAlerts: PendingWorkItem[];
  onSelectRoute: (route: ActiveRouteId) => void;
  onToggleLanguage: () => void;
  onSelectTheme: (themeId: ThemeId) => void;
  onChangePreviewRole: (role: UserRole) => void;
  onSignOut: () => Promise<void>;
}

export const Navbar: React.FC<NavbarProps> = ({
  language,
  theme,
  activeRoute,
  staffName,
  actualRole,
  effectiveRole,
  previewRole,
  pendingAlerts,
  onSelectRoute,
  onToggleLanguage,
  onSelectTheme,
  onChangePreviewRole,
  onSignOut,
}) => {
  const [alertsOpen, setAlertsOpen] = useState(false);
  const bellRef = useRef<HTMLDivElement | null>(null);

  const allowedTabs = ROLE_BOTTOM_NAV[effectiveRole];
  const greetingText = `${translate(language, getGreetingTranslationKey())}, ${translate(
    language,
    `role_${effectiveRole}` as const
  )}`;

  useEffect(() => {
    if (!alertsOpen) return;

    const handleOutside = (event: MouseEvent) => {
      if (bellRef.current && !bellRef.current.contains(event.target as Node)) {
        setAlertsOpen(false);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setAlertsOpen(false);
    };

    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [alertsOpen]);

  const getTabLabel = (id: (typeof allowedTabs)[number]) => {
    switch (id) {
      case 'home':
        return translate(language, 'navHome');
      case 'new-patient':
        return translate(language, 'navNewPatient');
      case 'billing':
        return translate(language, 'navBilling');
      case 'reports':
        return translate(language, 'navReports');
      case 'more':
        return translate(language, 'navMore');
    }
  };

  return (
    <header className="sticky top-0 z-30 border-b border-app-border bg-[var(--app-header-glass)] backdrop-blur-md">
      <div className="max-w-6xl mx-auto px-4 min-h-16 py-2 flex items-center justify-between gap-2 sm:gap-5">
        {/* Zone 1: SONALI Logo Mark + Facility Name & Greeting */}
        <button
          type="button"
          onClick={() => onSelectRoute('home')}
          className="min-h-12 flex items-center gap-3 text-left min-w-0 cursor-pointer group"
        >
          <div
            aria-hidden="true"
            className="w-10 h-10 rounded-[12px] bg-app-accent text-app-on-accent flex items-center justify-center shrink-0 font-bold text-lg shadow-sm transition-transform duration-150 group-hover:scale-[1.03]"
          >
            S
          </div>
          <div className="min-w-0">
            <p className="text-sm sm:text-base font-bold tracking-tight text-app-text truncate leading-snug">
              {translate(language, 'brandFullName')}
            </p>
            <p className="text-xs font-medium text-app-muted truncate leading-tight">
              {greetingText}
            </p>
          </div>
        </button>

        {/* Zone 2: Desktop Single-Line Navigation */}
        <nav className="hidden md:flex items-center gap-5 overflow-x-auto no-scrollbar">
          {allowedTabs.map((tab) => {
            const isActive =
              activeRoute === tab ||
              (tab === 'more' &&
                (activeRoute === 'patients' ||
                  activeRoute === 'appointments' ||
                  activeRoute === 'doctors' ||
                  activeRoute === 'staff-roles' ||
                  activeRoute === 'audit-log' ||
                  activeRoute === 'settings' ||
                  activeRoute === 'module-info'));

            return (
              <button
                key={tab}
                type="button"
                onClick={() => onSelectRoute(tab)}
                className={`min-h-12 px-1.5 text-sm whitespace-nowrap shrink-0 border-b-2 transition-colors duration-150 cursor-pointer ${
                  isActive
                    ? 'border-app-accent text-app-accent font-semibold'
                    : 'border-transparent text-app-muted hover:text-app-text font-medium'
                }`}
              >
                {getTabLabel(tab)}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Language Toggle, 5-Theme Picker, Bell Popover, User Avatar Menu */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onToggleLanguage}
            className="min-h-12 px-2.5 sm:px-3 rounded-[12px] border border-app-border bg-app-card text-xs sm:text-sm font-semibold text-app-text hover:bg-app-subtle flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer"
          >
            <Languages className="w-4 h-4 text-app-accent" aria-hidden="true" />
            <span>{translate(language, 'languageToggleLabel')}</span>
          </button>

          <ThemeQuickPicker
            language={language}
            theme={theme}
            onSelectTheme={onSelectTheme}
          />

          <div ref={bellRef} className="relative">
            <button
              type="button"
              onClick={() => setAlertsOpen((prev) => !prev)}
              aria-label={translate(language, 'openAlertsAria')}
              aria-expanded={alertsOpen}
              className="relative min-h-12 min-w-12 rounded-[12px] border border-transparent hover:border-app-border hover:bg-app-card text-app-text flex items-center justify-center transition-all duration-150 cursor-pointer"
            >
              <Bell className="w-5 h-5" aria-hidden="true" />
              {pendingAlerts.length > 0 && (
                <span className="absolute top-1.5 right-1.5 min-w-5 h-5 px-1 rounded-full bg-app-danger-soft text-app-danger text-xs font-mono font-bold flex items-center justify-center">
                  {formatGroupedNumber(pendingAlerts.length, language)}
                </span>
              )}
            </button>

            {alertsOpen && (
              <div
                role="dialog"
                aria-label={translate(language, 'alertsTitle')}
                className="fixed sm:absolute left-3 right-3 sm:left-auto sm:right-0 top-[4.5rem] sm:top-auto sm:mt-2 sm:w-80 rounded-[14px] border border-app-border bg-app-card p-4 app-float z-50 space-y-3"
              >
                <div className="space-y-0.5 border-b border-app-border pb-2.5">
                  <h2 className="text-sm font-bold text-app-text">
                    {translate(language, 'alertsTitle')}
                  </h2>
                  <p className="text-xs text-app-muted">
                    {translate(language, 'alertsSubtitle')}
                  </p>
                </div>

                {pendingAlerts.length === 0 ? (
                  <p className="py-4 text-center text-sm text-app-muted">
                    {translate(language, 'alertsEmpty')}
                  </p>
                ) : (
                  <div className="divide-y divide-app-border max-h-72 overflow-y-auto">
                    {pendingAlerts.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setAlertsOpen(false);
                          onSelectRoute(item.targetRoute);
                        }}
                        className="w-full min-h-12 py-2.5 px-2 rounded-[10px] hover:bg-app-subtle flex items-center justify-between gap-3 text-left transition-colors duration-150 cursor-pointer"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <p className="text-sm font-semibold text-app-text truncate">
                            {item.title}
                          </p>
                          <p className="text-xs text-app-muted truncate">
                            {item.subtitle}
                          </p>
                        </div>
                        <ChevronRight className="w-4 h-4 text-app-muted shrink-0" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <UserAvatarMenu
            language={language}
            staffName={staffName}
            actualRole={actualRole}
            effectiveRole={effectiveRole}
            previewRole={previewRole}
            onChangePreviewRole={onChangePreviewRole}
            onSignOut={onSignOut}
          />
        </div>
      </div>
    </header>
  );
};

import React from 'react';
import { FileText, Grid2x2, Home, Receipt, UserPlus } from 'lucide-react';
import { translate } from '../locales';
import type { ActiveRouteId, AppLanguage, PrimaryTabId, UserRole } from '../types';
import { ROLE_BOTTOM_NAV } from '../utils/roles';

interface BottomNavProps {
  language: AppLanguage;
  activeRoute: ActiveRouteId;
  effectiveRole: UserRole;
  onSelectTab: (tab: PrimaryTabId) => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  language,
  activeRoute,
  effectiveRole,
  onSelectTab,
}) => {
  const items = ROLE_BOTTOM_NAV[effectiveRole];

  const getIcon = (tab: PrimaryTabId) => {
    switch (tab) {
      case 'home':
        return Home;
      case 'new-patient':
        return UserPlus;
      case 'billing':
        return Receipt;
      case 'reports':
        return FileText;
      case 'more':
        return Grid2x2;
    }
  };

  const getLabel = (tab: PrimaryTabId) => {
    switch (tab) {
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

  const gridColsClass =
    items.length === 5
      ? 'grid-cols-5'
      : items.length === 4
      ? 'grid-cols-4'
      : items.length === 3
      ? 'grid-cols-3'
      : 'grid-cols-2';

  return (
    <nav
      aria-label={translate(language, 'moreTitle')}
      className="md:hidden fixed bottom-3 left-3 right-3 z-40 pb-safe"
    >
      <div
        className={`grid ${gridColsClass} items-center gap-1 rounded-[20px] border border-app-border bg-app-card/95 backdrop-blur-md px-1.5 py-1.5 app-float`}
      >
        {items.map((tab) => {
          const Icon = getIcon(tab);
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
              onClick={() => onSelectTab(tab)}
              className={`min-h-12 w-full flex flex-col items-center justify-center gap-1 rounded-[14px] px-1 py-1.5 transition-all duration-150 cursor-pointer ${
                isActive
                  ? 'bg-app-accent-soft text-app-accent font-semibold'
                  : 'text-app-muted hover:text-app-text font-medium'
              }`}
            >
              <Icon className="w-6 h-6 shrink-0" aria-hidden="true" />
              <span className="text-xs leading-tight whitespace-nowrap truncate max-w-full">
                {getLabel(tab)}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};

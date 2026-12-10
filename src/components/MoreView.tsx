import React from 'react';
import {
  Archive,
  CalendarCheck,
  ChevronRight,
  Droplets,
  FlaskConical,
  Megaphone,
  MessageSquare,
  Package,
  ScrollText,
  Settings,
  Stethoscope,
  TestTube2,
  UserCog,
  Users,
  Wallet,
} from 'lucide-react';
import { translate, type TranslationKey } from '../locales';
import type { ActiveRouteId, AppLanguage, MoreModuleId, UserRole } from '../types';
import { ROLE_MORE_MODULES } from '../utils/roles';

interface MoreViewProps {
  language: AppLanguage;
  effectiveRole: UserRole;
  onOpenRoute: (route: ActiveRouteId, moduleId?: MoreModuleId) => void;
}

interface ModuleConfig {
  id: MoreModuleId;
  labelKey: TranslationKey;
  activeNow: boolean;
  targetRoute: ActiveRouteId;
  icon: React.ComponentType<{ className?: string }>;
}

const ALL_MODULE_CONFIGS: ModuleConfig[] = [
  {
    id: 'patients',
    labelKey: 'module_patients',
    activeNow: true,
    targetRoute: 'patients',
    icon: Users,
  },
  {
    id: 'appointments',
    labelKey: 'module_appointments',
    activeNow: true,
    targetRoute: 'appointments',
    icon: CalendarCheck,
  },
  {
    id: 'doctors',
    labelKey: 'module_doctors',
    activeNow: true,
    targetRoute: 'doctors',
    icon: Stethoscope,
  },
  {
    id: 'staff-roles',
    labelKey: 'module_staffRoles',
    activeNow: true,
    targetRoute: 'staff-roles',
    icon: UserCog,
  },
  {
    id: 'audit-log',
    labelKey: 'module_auditLog',
    activeNow: true,
    targetRoute: 'audit-log',
    icon: ScrollText,
  },
  {
    id: 'settings',
    labelKey: 'module_settings',
    activeNow: true,
    targetRoute: 'settings',
    icon: Settings,
  },
  {
    id: 'tests',
    labelKey: 'module_tests',
    activeNow: false,
    targetRoute: 'module-info',
    icon: TestTube2,
  },
  {
    id: 'samples',
    labelKey: 'module_samples',
    activeNow: false,
    targetRoute: 'module-info',
    icon: FlaskConical,
  },
  {
    id: 'cash-accounts',
    labelKey: 'module_cashAccounts',
    activeNow: false,
    targetRoute: 'module-info',
    icon: Wallet,
  },
  {
    id: 'stock',
    labelKey: 'module_stock',
    activeNow: true,
    targetRoute: 'stock',
    icon: Package,
  },
  {
    id: 'sms-whatsapp',
    labelKey: 'module_smsWhatsapp',
    activeNow: true,
    targetRoute: 'sms-whatsapp',
    icon: MessageSquare,
  },
  {
    id: 'blood-donors',
    labelKey: 'module_bloodDonors',
    activeNow: false,
    targetRoute: 'module-info',
    icon: Droplets,
  },
  {
    id: 'camps',
    labelKey: 'module_camps',
    activeNow: false,
    targetRoute: 'module-info',
    icon: Megaphone,
  },
  {
    id: 'archive',
    labelKey: 'module_archive',
    activeNow: false,
    targetRoute: 'module-info',
    icon: Archive,
  },
];

export const MoreView: React.FC<MoreViewProps> = ({
  language,
  effectiveRole,
  onOpenRoute,
}) => {
  const allowedIds = ROLE_MORE_MODULES[effectiveRole];
  const allowedConfigs = ALL_MODULE_CONFIGS.filter((m) => allowedIds.includes(m.id));
  const activeModules = allowedConfigs.filter((m) => m.activeNow);
  const upcomingModules = allowedConfigs.filter((m) => !m.activeNow);

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-xl sm:text-2xl font-bold text-app-text">
          {translate(language, 'moreTitle')}
        </h1>
        <p className="text-base text-app-muted">
          {translate(language, 'moreSubtitle')}
        </p>
      </div>

      {/* Active Modules */}
      <section className="space-y-3">
        <h2 className="text-xs font-semibold text-app-muted">
          {translate(language, 'sectionStage1Live')}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {activeModules.map((mod) => {
            const Icon = mod.icon;
            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => onOpenRoute(mod.targetRoute, mod.id)}
                className="app-card min-h-16 w-full hover:bg-app-subtle px-4 py-3.5 flex items-center justify-between gap-3 text-left cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-[10px] bg-app-accent-soft text-app-accent flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm sm:text-base font-semibold text-app-text truncate">
                      {translate(language, mod.labelKey)}
                    </p>
                    <p className="text-xs text-app-accent font-medium">
                      {translate(language, 'moduleStageReady')}
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-app-muted shrink-0" aria-hidden="true" />
              </button>
            );
          })}
        </div>
      </section>

      {/* Upcoming Modules */}
      {upcomingModules.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-xs font-semibold text-app-muted">
            {translate(language, 'sectionClinicalModules')}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {upcomingModules.map((mod) => {
              const Icon = mod.icon;
              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => onOpenRoute('module-info', mod.id)}
                  className="app-card min-h-16 w-full hover:bg-app-subtle px-4 py-3.5 flex items-center justify-between gap-3 text-left cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-[10px] bg-app-subtle text-app-muted flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-app-text truncate">
                        {translate(language, mod.labelKey)}
                      </p>
                      <p className="text-xs text-app-muted">
                        {translate(language, 'moduleStageUpcoming')}
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-app-muted shrink-0" aria-hidden="true" />
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};

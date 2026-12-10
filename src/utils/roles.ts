import type { ActiveRouteId, MoreModuleId, PrimaryTabId, UserRole } from '../types';

export const BOOTSTRAPPED_OWNER_EMAIL = 'saykat.rayhan2@gmail.com';

export const ALL_ROLES: UserRole[] = ['owner', 'reception', 'lab', 'accounts', 'doctor'];

/**
 * Primary Bottom Navigation per role (maximum 5 tabs: Home, New Patient, Billing, Reports, More)
 */
export const ROLE_BOTTOM_NAV: Record<UserRole, PrimaryTabId[]> = {
  owner: ['home', 'new-patient', 'billing', 'reports', 'more'],
  reception: ['home', 'new-patient', 'billing', 'more'],
  lab: ['home', 'reports', 'more'],
  accounts: ['home', 'billing', 'reports', 'more'],
  doctor: ['home', 'reports', 'more'],
};

/**
 * Authorized modules displayed inside "More" per role
 */
export const ROLE_MORE_MODULES: Record<UserRole, MoreModuleId[]> = {
  owner: [
    'patients',
    'appointments',
    'doctors',
    'staff-roles',
    'audit-log',
    'settings',
    'tests',
    'samples',
    'cash-accounts',
    'stock',
    'camps',
    'blood-donors',
    'sms-whatsapp',
    'archive',
  ],
  reception: ['patients', 'appointments', 'doctors', 'settings', 'tests', 'sms-whatsapp', 'blood-donors'],
  lab: ['patients', 'settings', 'tests', 'samples', 'stock', 'archive'],
  accounts: ['patients', 'settings', 'cash-accounts', 'archive'],
  doctor: ['patients', 'appointments', 'doctors', 'settings', 'blood-donors'],
};

export function isRouteAllowedForRole(role: UserRole, route: ActiveRouteId): boolean {
  if (route === 'home' || route === 'more' || route === 'settings' || route === 'module-info') {
    return true;
  }
  if (route === 'staff-roles' || route === 'audit-log') {
    return role === 'owner';
  }
  if (route === 'patients') {
    return true;
  }
  if (route === 'stock') {
    return role === 'owner' || role === 'lab';
  }
  if (route === 'sms-whatsapp') {
    return role === 'owner' || role === 'reception' || role === 'accounts';
  }
  if (route === 'appointments' || route === 'doctors') {
    return role === 'owner' || role === 'reception' || role === 'doctor';
  }
  return ROLE_BOTTOM_NAV[role].includes(route as PrimaryTabId);
}

export function isModuleAllowedForRole(role: UserRole, moduleId: MoreModuleId): boolean {
  return ROLE_MORE_MODULES[role].includes(moduleId);
}

export function normalizeEmail(email: string | null | undefined): string {
  return (email ?? '').trim().toLowerCase();
}

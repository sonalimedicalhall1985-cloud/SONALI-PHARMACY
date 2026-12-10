import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, LogOut, RotateCcw } from 'lucide-react';
import { translate } from '../locales';
import type { AppLanguage, UserRole } from '../types';
import { ALL_ROLES } from '../utils/roles';

interface UserAvatarMenuProps {
  language: AppLanguage;
  staffName: string;
  actualRole: UserRole;
  effectiveRole: UserRole;
  previewRole: UserRole;
  onChangePreviewRole: (role: UserRole) => void;
  onSignOut: () => Promise<void>;
}

function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter((p) => p.length > 0 && /[A-Za-z\u0980-\u09FF]/.test(p));
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export const UserAvatarMenu: React.FC<UserAvatarMenuProps> = ({
  language,
  staffName,
  actualRole,
  effectiveRole,
  previewRole,
  onChangePreviewRole,
  onSignOut,
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const initials = getInitials(staffName);

  useEffect(() => {
    if (!open) return;

    const handleOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };

    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={translate(language, 'userMenuAria')}
        aria-expanded={open}
        aria-haspopup="menu"
        className="min-h-12 pl-1.5 pr-2 rounded-[12px] border border-app-border bg-app-card hover:bg-app-subtle flex items-center gap-1.5 transition-colors duration-150 cursor-pointer"
      >
        <span
          aria-hidden="true"
          className="w-8 h-8 rounded-full bg-app-accent text-app-on-accent text-xs font-bold flex items-center justify-center shrink-0"
        >
          {initials}
        </span>
        <ChevronDown className="w-3.5 h-3.5 text-app-muted shrink-0" aria-hidden="true" />
      </button>

      {open && (
        <div
          role="menu"
          aria-label={translate(language, 'userMenuAria')}
          className="absolute right-0 mt-2 w-64 rounded-[14px] border border-app-border bg-app-card p-3.5 app-float z-50 space-y-3"
        >
          <div className="border-b border-app-border pb-2.5 space-y-0.5">
            <p className="text-sm font-bold text-app-text truncate">{staffName}</p>
            <p className="text-xs text-app-muted">
              {translate(language, 'roleLabel')}:{' '}
              <strong className="font-semibold text-app-accent">
                {translate(language, `role_${effectiveRole}` as const)}
              </strong>
            </p>
          </div>

          {actualRole === 'owner' && (
            <div className="space-y-2 border-b border-app-border pb-3">
              <label
                htmlFor="header-owner-role-preview"
                className="block text-xs font-medium text-app-muted"
              >
                {translate(language, 'previewRolePrefix')}
              </label>
              <select
                id="header-owner-role-preview"
                value={previewRole}
                onChange={(e) => onChangePreviewRole(e.target.value as UserRole)}
                className="w-full min-h-11 px-3 rounded-[10px] border border-app-border bg-app-bg text-xs font-semibold text-app-text focus:outline-none focus:ring-2 focus:ring-app-accent"
              >
                {ALL_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {translate(language, `role_${r}` as const)}
                  </option>
                ))}
              </select>

              {previewRole !== 'owner' && (
                <button
                  type="button"
                  onClick={() => onChangePreviewRole('owner')}
                  className="w-full min-h-10 px-2.5 rounded-[10px] bg-app-accent-soft text-app-accent text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{translate(language, 'resetToOwnerView')}</span>
                </button>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              setOpen(false);
              void onSignOut();
            }}
            className="w-full min-h-11 px-3 rounded-[10px] border border-app-border bg-app-bg hover:bg-app-danger-soft text-app-danger text-xs font-semibold flex items-center justify-center gap-2 transition-colors duration-150 cursor-pointer"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            <span>{translate(language, 'signOut')}</span>
          </button>
        </div>
      )}
    </div>
  );
};

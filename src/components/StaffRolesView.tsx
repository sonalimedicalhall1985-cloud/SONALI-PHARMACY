import React, { useState } from 'react';
import { translate } from '../locales';
import type { AppLanguage, StaffAccessRecord, UserRole } from '../types';
import { ALL_ROLES, BOOTSTRAPPED_OWNER_EMAIL, normalizeEmail } from '../utils/roles';
import { toggleStaffActiveStatus, upsertStaffMember } from '../services/firestoreService';

interface StaffRolesViewProps {
  language: AppLanguage;
  staffList: StaffAccessRecord[];
  actorRole: UserRole;
}

export const StaffRolesView: React.FC<StaffRolesViewProps> = ({
  language,
  staffList,
  actorRole,
}) => {
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<UserRole>('reception');
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; name?: string }>({});
  const [isSaving, setIsSaving] = useState(false);
  const [togglingEmail, setTogglingEmail] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const getRoleName = (r: UserRole) => translate(language, `role_${r}` as const);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;

    const cleanEmail = normalizeEmail(email);
    const cleanName = name.trim();
    const errors: { email?: string; name?: string } = {};

    if (!cleanEmail) {
      errors.email = translate(language, 'errEmailRequired');
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      errors.email = translate(language, 'errEmailInvalid');
    }

    if (!cleanName) {
      errors.name = translate(language, 'errNameRequired');
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setStatusMessage(null);
      return;
    }

    setFieldErrors({});
    setIsSaving(true);
    setStatusMessage(null);

    try {
      await upsertStaffMember({
        email: cleanEmail,
        name: cleanName,
        role,
        active: true,
        actorRole,
      });
      setEmail('');
      setName('');
      setRole('reception');
      setStatusMessage(translate(language, 'staffSavedSuccess'));
    } catch (err) {
      setFieldErrors({
        email: err instanceof Error ? err.message : translate(language, 'authErrorGeneric'),
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleActive = async (record: StaffAccessRecord) => {
    if (record.email === BOOTSTRAPPED_OWNER_EMAIL || togglingEmail) return;
    setTogglingEmail(record.email);
    try {
      await toggleStaffActiveStatus({ record, actorRole });
    } finally {
      setTogglingEmail(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-xl sm:text-2xl font-bold text-app-text">
          {translate(language, 'staffTitle')}
        </h1>
        <p className="text-base text-app-muted">
          {translate(language, 'staffSubtitle')}
        </p>
      </div>

      {/* Add / Update Staff Form */}
      <form
        onSubmit={(e) => {
          void handleSubmit(e);
        }}
        noValidate
        className="app-card p-5 sm:p-6 space-y-4"
      >
        <h2 className="text-base font-bold text-app-text">
          {translate(language, 'staffAddTitle')}
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="staff-email-input" className="block text-sm font-medium text-app-text">
              {translate(language, 'staffEmailLabel')}
            </label>
            <input
              id="staff-email-input"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: undefined }));
              }}
              placeholder={translate(language, 'staffEmailPlaceholder')}
              className={`w-full min-h-12 px-3.5 rounded-[12px] border bg-app-bg text-sm text-app-text focus:outline-none focus:ring-2 focus:ring-app-accent ${
                fieldErrors.email ? 'border-app-danger' : 'border-app-border'
              }`}
            />
            {fieldErrors.email && (
              <p className="text-xs font-medium text-app-danger">{fieldErrors.email}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="staff-name-input" className="block text-sm font-medium text-app-text">
              {translate(language, 'staffNameLabel')}
            </label>
            <input
              id="staff-name-input"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (fieldErrors.name) setFieldErrors((p) => ({ ...p, name: undefined }));
              }}
              placeholder={translate(language, 'staffNamePlaceholder')}
              className={`w-full min-h-12 px-3.5 rounded-[12px] border bg-app-bg text-sm text-app-text focus:outline-none focus:ring-2 focus:ring-app-accent ${
                fieldErrors.name ? 'border-app-danger' : 'border-app-border'
              }`}
            />
            {fieldErrors.name && (
              <p className="text-xs font-medium text-app-danger">{fieldErrors.name}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="staff-role-select" className="block text-sm font-medium text-app-text">
              {translate(language, 'staffRoleLabel')}
            </label>
            <select
              id="staff-role-select"
              value={role}
              onChange={(e) => setRole(e.target.value as UserRole)}
              className="w-full min-h-12 px-3.5 rounded-[12px] border border-app-border bg-app-bg text-sm text-app-text focus:outline-none focus:ring-2 focus:ring-app-accent"
            >
              {ALL_ROLES.map((r) => (
                <option key={r} value={r}>
                  {getRoleName(r)}
                </option>
              ))}
            </select>
          </div>
        </div>

        {statusMessage && (
          <p role="status" className="text-sm font-semibold text-app-success">
            {statusMessage}
          </p>
        )}

        <div className="pt-1">
          <button
            type="submit"
            disabled={isSaving}
            className="min-h-12 px-6 rounded-[12px] bg-app-accent hover:opacity-95 disabled:opacity-60 disabled:cursor-not-allowed text-app-on-accent text-sm font-semibold transition-all duration-150 cursor-pointer"
          >
            {isSaving
              ? translate(language, 'staffSaving')
              : translate(language, 'staffSaveButton')}
          </button>
        </div>
      </form>

      {/* Staff Directory: Desktop Table + Mobile Cards */}
      <section className="app-card overflow-hidden">
        <div className="px-5 py-4 border-b border-app-border">
          <h2 className="text-base font-bold text-app-text">
            {translate(language, 'staffListTitle')}
          </h2>
        </div>

        {staffList.length === 0 ? (
          <div className="p-6 text-center space-y-2">
            <p className="text-sm text-app-muted">{translate(language, 'staffEmptyMessage')}</p>
          </div>
        ) : (
          <>
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-app-border text-xs font-semibold text-app-muted">
                    <th className="py-3 px-5">{translate(language, 'staffNameLabel')}</th>
                    <th className="py-3 px-5">{translate(language, 'staffEmailLabel')}</th>
                    <th className="py-3 px-5">{translate(language, 'staffRoleLabel')}</th>
                    <th className="py-3 px-5 text-right">{translate(language, 'roleLabel')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-app-border text-sm">
                  {staffList.map((member) => {
                    const isPrimaryOwner = member.email === BOOTSTRAPPED_OWNER_EMAIL;
                    return (
                      <tr key={member.email}>
                        <td className="py-3.5 px-5 font-semibold text-app-text">{member.name}</td>
                        <td className="py-3.5 px-5 font-mono text-xs text-app-muted">
                          {member.email}
                        </td>
                        <td className="py-3.5 px-5 text-app-text">
                          <span>{getRoleName(member.role)}</span>
                          <span aria-hidden="true" className="mx-1.5 text-app-muted">
                            ·
                          </span>
                          <span
                            className={
                              member.active
                                ? 'text-app-success font-medium'
                                : 'text-app-danger font-medium'
                            }
                          >
                            {member.active
                              ? translate(language, 'staffStatusActive')
                              : translate(language, 'staffStatusInactive')}
                          </span>
                        </td>
                        <td className="py-3.5 px-5 text-right">
                          {isPrimaryOwner ? (
                            <span className="text-xs text-app-muted">
                              {translate(language, 'staffOwnerProtected')}
                            </span>
                          ) : (
                            <button
                              type="button"
                              disabled={togglingEmail === member.email}
                              onClick={() => {
                                void handleToggleActive(member);
                              }}
                              className="min-h-12 px-4 rounded-[12px] border border-app-border bg-app-bg text-xs font-semibold text-app-text hover:bg-app-subtle disabled:opacity-50 transition-colors cursor-pointer"
                            >
                              {member.active
                                ? translate(language, 'staffToggleDisable')
                                : translate(language, 'staffToggleEnable')}
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="md:hidden divide-y divide-app-border">
              {staffList.map((member) => {
                const isPrimaryOwner = member.email === BOOTSTRAPPED_OWNER_EMAIL;
                return (
                  <div key={member.email} className="p-4 space-y-3">
                    <div className="space-y-1">
                      <p className="text-base font-semibold text-app-text">{member.name}</p>
                      <p className="text-xs font-mono text-app-muted break-all">{member.email}</p>
                      <div className="flex items-center gap-2 text-xs pt-0.5">
                        <span className="text-app-text">{getRoleName(member.role)}</span>
                        <span aria-hidden="true" className="text-app-muted">
                          ·
                        </span>
                        <span
                          className={
                            member.active
                              ? 'text-app-success font-medium'
                              : 'text-app-danger font-medium'
                          }
                        >
                          {member.active
                            ? translate(language, 'staffStatusActive')
                            : translate(language, 'staffStatusInactive')}
                        </span>
                      </div>
                    </div>

                    {isPrimaryOwner ? (
                      <p className="text-xs text-app-muted">
                        {translate(language, 'staffOwnerProtected')}
                      </p>
                    ) : (
                      <button
                        type="button"
                        disabled={togglingEmail === member.email}
                        onClick={() => {
                          void handleToggleActive(member);
                        }}
                        className="w-full min-h-12 px-4 rounded-[12px] border border-app-border bg-app-bg text-sm font-medium text-app-text hover:bg-app-subtle disabled:opacity-50 transition-colors cursor-pointer"
                      >
                        {member.active
                          ? translate(language, 'staffToggleDisable')
                          : translate(language, 'staffToggleEnable')}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </section>
    </div>
  );
};

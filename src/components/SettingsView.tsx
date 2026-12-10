import React, { useEffect, useState } from 'react';
import { Check, Download, Languages, Palette } from 'lucide-react';
import { translate } from '../locales';
import { APP_THEMES } from '../themes';
import type {
  AppLanguage,
  AuditLogEntry,
  CenterSettings,
  StaffAccessRecord,
  ThemeId,
  UserRole,
} from '../types';
import { saveCenterSettings } from '../services/firestoreService';
import { toLocaleDigits } from '../utils/formatters';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsViewProps {
  language: AppLanguage;
  theme: ThemeId;
  actualRole: UserRole;
  settings: CenterSettings;
  staffList: StaffAccessRecord[];
  auditLogs: AuditLogEntry[];
  onSetLanguage: (lang: AppLanguage) => void;
  onSetTheme: (theme: ThemeId) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  language,
  theme,
  actualRole,
  settings,
  staffList,
  auditLogs,
  onSetLanguage,
  onSetTheme,
}) => {
  const [helplinePhone, setHelplinePhone] = useState(settings.helplinePhone);
  const [lowStockThreshold, setLowStockThreshold] = useState(String(settings.lowStockThreshold));
  const [errors, setErrors] = useState<{ helpline?: string; threshold?: string }>({});
  const [isSaving, setIsSaving] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    setHelplinePhone(settings.helplinePhone);
    setLowStockThreshold(String(settings.lowStockThreshold));
  }, [settings.helplinePhone, settings.lowStockThreshold]);

  const isOwner = actualRole === 'owner';

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isOwner || isSaving) return;

    const cleanPhone = helplinePhone.trim();
    const numericThreshold = Number(lowStockThreshold.trim());
    const nextErrors: { helpline?: string; threshold?: string } = {};

    if (cleanPhone && !/^[+0-9\-\s]{6,20}$/.test(cleanPhone)) {
      nextErrors.helpline = translate(language, 'errHelplineInvalid');
    }

    if (
      lowStockThreshold.trim() === '' ||
      !Number.isFinite(numericThreshold) ||
      numericThreshold < 0 ||
      !Number.isInteger(numericThreshold)
    ) {
      nextErrors.threshold = translate(language, 'errLowStockInvalid');
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setFeedback(null);
      return;
    }

    setErrors({});
    setIsSaving(true);
    setFeedback(null);

    try {
      await saveCenterSettings({
        helplinePhone: cleanPhone,
        lowStockThreshold: numericThreshold,
        actorRole: actualRole,
      });
      setFeedback(translate(language, 'settingsSavedSuccess'));
    } catch (err) {
      setErrors({
        helpline: err instanceof Error ? err.message : translate(language, 'authErrorGeneric'),
      });
    } finally {
      setIsSaving(false);
    }
  };

  const triggerDownload = (content: string, filename: string, mimeType: string) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleDownloadJson = () => {
    if (isDownloading) return;
    setIsDownloading(true);
    try {
      const payload = {
        exportedAt: new Date().toISOString(),
        center: settings,
        staffDirectory: isOwner ? staffList : [],
        auditLogs: isOwner ? auditLogs : [],
      };
      const stamp = new Date().toISOString().slice(0, 10);
      triggerDownload(
        JSON.stringify(payload, null, 2),
        `sonali-backup-${stamp}.json`,
        'application/json;charset=utf-8'
      );
      setFeedback(translate(language, 'backupReadyNotice'));
    } finally {
      setTimeout(() => setIsDownloading(false), 600);
    }
  };

  const handleDownloadCsv = () => {
    if (isDownloading) return;
    setIsDownloading(true);
    try {
      const escapeCsv = (val: unknown) => {
        const s = String(val ?? '');
        return `"${s.replace(/"/g, '""')}"`;
      };

      const rows: string[][] = [
        ['Section', 'Key', 'Value', 'Status', 'Timestamp'],
        ['Center', 'Name', settings.centerName, 'Active', new Date().toISOString()],
        ['Center', 'Address', settings.address, 'Active', new Date().toISOString()],
        [
          'Center',
          'Helpline',
          settings.helplinePhone || '-',
          'Active',
          new Date().toISOString(),
        ],
        [
          'Center',
          'LowStockThreshold',
          String(settings.lowStockThreshold),
          'Active',
          new Date().toISOString(),
        ],
      ];

      if (isOwner) {
        staffList.forEach((s) => {
          rows.push([
            'Staff',
            s.email,
            `${s.name} (${s.role})`,
            s.active ? 'active' : 'disabled',
            '',
          ]);
        });
        auditLogs.forEach((log) => {
          rows.push([
            'AuditLog',
            log.action,
            `${log.actorEmail} -> ${log.targetId}: ${log.details}`,
            log.actorRole,
            log.clientTimestampIso,
          ]);
        });
      }

      const csv = '\uFEFF' + rows.map((r) => r.map(escapeCsv).join(',')).join('\n');
      const stamp = new Date().toISOString().slice(0, 10);
      triggerDownload(csv, `sonali-backup-${stamp}.csv`, 'text/csv;charset=utf-8');
      setFeedback(translate(language, 'backupReadyNotice'));
    } finally {
      setTimeout(() => setIsDownloading(false), 600);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-xl sm:text-2xl font-bold text-app-text">
            {translate(language, 'settingsTitle')}
          </h1>
          <p className="text-base text-app-muted">
            {translate(language, 'settingsSubtitle')}
          </p>
        </div>
        <PWAInstallButton language={language} />
      </div>

      {/* Language Selection */}
      <section className="app-card p-5 sm:p-6 space-y-4">
        <h2 className="text-base font-bold text-app-text">
          {translate(language, 'settingsLanguageLabel')}
        </h2>
        <div className="grid grid-cols-2 gap-3 max-w-md">
          <button
            type="button"
            onClick={() => onSetLanguage('bn')}
            className={`min-h-12 px-4 rounded-[12px] border text-sm font-semibold flex items-center justify-center gap-2 transition-all duration-150 cursor-pointer ${
              language === 'bn'
                ? 'border-app-accent bg-app-accent text-app-on-accent'
                : 'border-app-border bg-app-bg text-app-text hover:bg-app-subtle'
            }`}
          >
            <Languages className="w-4 h-4" aria-hidden="true" />
            <span>{translate(language, 'languageBangla')}</span>
          </button>
          <button
            type="button"
            onClick={() => onSetLanguage('en')}
            className={`min-h-12 px-4 rounded-[12px] border text-sm font-semibold flex items-center justify-center gap-2 transition-all duration-150 cursor-pointer ${
              language === 'en'
                ? 'border-app-accent bg-app-accent text-app-on-accent'
                : 'border-app-border bg-app-bg text-app-text hover:bg-app-subtle'
            }`}
          >
            <Languages className="w-4 h-4" aria-hidden="true" />
            <span>{translate(language, 'languageEnglish')}</span>
          </button>
        </div>
      </section>

      {/* Settings > Theme: 5 Live Preview Cards Saved Per User */}
      <section className="app-card p-5 sm:p-6 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-base font-bold text-app-text flex items-center gap-2">
              <Palette className="w-5 h-5 text-app-accent" aria-hidden="true" />
              <span>{translate(language, 'settingsThemeLabel')}</span>
            </h2>
            <p className="text-xs sm:text-sm text-app-muted">
              {translate(language, 'settingsThemeSubtitle')}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {APP_THEMES.map((preset) => {
            const isSelected = theme === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onSetTheme(preset.id)}
                aria-pressed={isSelected}
                className={`rounded-[14px] border p-3 text-left space-y-3 transition-all duration-150 cursor-pointer ${
                  isSelected
                    ? 'border-app-accent ring-2 ring-app-accent bg-app-subtle'
                    : 'border-app-border bg-app-bg hover:bg-app-subtle'
                }`}
              >
                {/* Live Mini-UI Preview Canvas */}
                <div
                  className="rounded-[10px] border p-3 space-y-2.5"
                  style={{
                    backgroundColor: preset.bg,
                    borderColor: preset.border,
                    color: preset.text,
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span
                        className="w-4 h-4 rounded-[4px] inline-block"
                        style={{ backgroundColor: preset.accent }}
                      />
                      <span className="text-xs font-bold tracking-tight">SONALI</span>
                    </div>
                    <span
                      className="text-xs font-mono font-bold"
                      style={{ color: preset.muted }}
                    >
                      ৳১,৪০০
                    </span>
                  </div>

                  <div
                    className="rounded-[8px] border p-2 flex items-center justify-between gap-2"
                    style={{
                      backgroundColor: preset.card,
                      borderColor: preset.border,
                    }}
                  >
                    <div className="space-y-1">
                      <div
                        className="h-2 w-16 rounded"
                        style={{ backgroundColor: preset.text, opacity: 0.78 }}
                      />
                      <div
                        className="h-1.5 w-10 rounded"
                        style={{ backgroundColor: preset.muted, opacity: 0.65 }}
                      />
                    </div>
                    <span
                      className="px-2 py-1 rounded-[6px] text-xs font-bold"
                      style={{
                        backgroundColor: preset.accent,
                        color: preset.onAccent,
                      }}
                    >
                      +
                    </span>
                  </div>
                </div>

                {/* Theme Title + Active Indicator */}
                <div className="flex items-center justify-between gap-2 px-1">
                  <span className="text-sm font-semibold text-app-text">
                    {translate(language, preset.labelKey)}
                  </span>
                  {isSelected && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-app-accent-soft text-app-accent text-xs font-semibold">
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{translate(language, 'themeActiveBadge')}</span>
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Center Configuration (Helpline & Low-stock threshold) */}
      <form
        onSubmit={(e) => {
          void handleSave(e);
        }}
        noValidate
        className="app-card p-5 sm:p-6 space-y-4"
      >
        <div className="space-y-1">
          <h2 className="text-base font-bold text-app-text">
            {translate(language, 'settingsCenterTitle')}
          </h2>
          {!isOwner && (
            <p className="text-xs text-app-muted">
              {translate(language, 'settingsOnlyOwnerNote')}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label
              htmlFor="settings-helpline"
              className="block text-sm font-medium text-app-text"
            >
              {translate(language, 'settingsHelplineLabel')}
            </label>
            <input
              id="settings-helpline"
              type="tel"
              disabled={!isOwner}
              value={helplinePhone}
              onChange={(e) => {
                setHelplinePhone(e.target.value);
                if (errors.helpline) setErrors((p) => ({ ...p, helpline: undefined }));
              }}
              placeholder={translate(language, 'settingsHelplinePlaceholder')}
              className={`w-full min-h-12 px-3.5 rounded-[12px] border bg-app-bg text-sm font-mono text-app-text disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-app-accent ${
                errors.helpline ? 'border-app-danger' : 'border-app-border'
              }`}
            />
            {errors.helpline && (
              <p className="text-xs font-medium text-app-danger">{errors.helpline}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="settings-low-stock"
              className="block text-sm font-medium text-app-text"
            >
              {translate(language, 'settingsLowStockLabel')} (
              {toLocaleDigits(lowStockThreshold || '0', language)})
            </label>
            <input
              id="settings-low-stock"
              type="number"
              min={0}
              step={1}
              disabled={!isOwner}
              value={lowStockThreshold}
              onChange={(e) => {
                setLowStockThreshold(e.target.value);
                if (errors.threshold) setErrors((p) => ({ ...p, threshold: undefined }));
              }}
              className={`w-full min-h-12 px-3.5 rounded-[12px] border bg-app-bg text-sm font-mono tabular-nums text-app-text disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-app-accent ${
                errors.threshold ? 'border-app-danger' : 'border-app-border'
              }`}
            />
            {errors.threshold && (
              <p className="text-xs font-medium text-app-danger">{errors.threshold}</p>
            )}
          </div>
        </div>

        {isOwner && (
          <div className="pt-1">
            <button
              type="submit"
              disabled={isSaving}
              className="min-h-12 px-6 rounded-[12px] bg-app-accent hover:opacity-95 disabled:opacity-60 disabled:cursor-not-allowed text-app-on-accent text-sm font-semibold transition-all duration-150 cursor-pointer"
            >
              {isSaving
                ? translate(language, 'staffSaving')
                : translate(language, 'settingsSaveButton')}
            </button>
          </div>
        )}
      </form>

      {/* Download Backup (Excel CSV / JSON) */}
      <section className="app-card p-5 sm:p-6 space-y-4">
        <div className="space-y-1">
          <h2 className="text-base font-bold text-app-text">
            {translate(language, 'settingsBackupTitle')}
          </h2>
          <p className="text-sm text-app-muted">
            {translate(language, 'settingsBackupDesc')}
          </p>
        </div>

        {feedback && (
          <p role="status" className="text-sm font-semibold text-app-success">
            {feedback}
          </p>
        )}

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            disabled={isDownloading}
            onClick={handleDownloadCsv}
            className="min-h-12 px-4 rounded-[12px] border border-app-border bg-app-bg text-app-text hover:bg-app-subtle disabled:opacity-60 text-sm font-medium inline-flex items-center gap-2 transition-colors duration-150 cursor-pointer"
          >
            <Download className="w-4 h-4 text-app-accent" aria-hidden="true" />
            <span>{translate(language, 'downloadBackupCsv')}</span>
          </button>

          <button
            type="button"
            disabled={isDownloading}
            onClick={handleDownloadJson}
            className="min-h-12 px-4 rounded-[12px] border border-app-border bg-app-bg text-app-text hover:bg-app-subtle disabled:opacity-60 text-sm font-medium inline-flex items-center gap-2 transition-colors duration-150 cursor-pointer"
          >
            <Download className="w-4 h-4 text-app-accent" aria-hidden="true" />
            <span>{translate(language, 'downloadBackupJson')}</span>
          </button>
        </div>
      </section>
    </div>
  );
};

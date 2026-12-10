import React, { useEffect, useState } from 'react';
import { RotateCcw, Save } from 'lucide-react';
import type { AppLanguage, UserRole } from '../../../types';
import { tMessages } from '../i18n';
import { DEFAULT_TEMPLATES_BN } from '../i18n/bn';
import { DEFAULT_TEMPLATES_EN } from '../i18n/en';
import { saveMessageTemplates } from '../services/messageService';
import type { MessageTemplateConfig, MessageTemplateKey, MessageTemplateMap } from '../types';

interface TemplateEditorCardProps {
  language: AppLanguage;
  actorRole: UserRole;
  templates: MessageTemplateConfig;
  onSaved: (msg: string) => void;
}

const KEYS: Array<{ id: MessageTemplateKey; labelKey: 'tplSerialLabel' | 'tplVisitLabel' | 'tplReportLabel' | 'tplDueLabel' }> = [
  { id: 'serial_confirm', labelKey: 'tplSerialLabel' },
  { id: 'visit_reminder', labelKey: 'tplVisitLabel' },
  { id: 'report_ready', labelKey: 'tplReportLabel' },
  { id: 'due_reminder', labelKey: 'tplDueLabel' },
];

export const TemplateEditorCard: React.FC<TemplateEditorCardProps> = ({
  language,
  actorRole,
  templates,
  onSaved,
}) => {
  const [editLang, setEditLang] = useState<AppLanguage>(language);
  const [bnMap, setBnMap] = useState<MessageTemplateMap>(templates.bn);
  const [enMap, setEnMap] = useState<MessageTemplateMap>(templates.en);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setBnMap(templates.bn);
    setEnMap(templates.en);
  }, [templates]);

  const activeMap = editLang === 'bn' ? bnMap : enMap;
  const setField = (key: MessageTemplateKey, val: string) => {
    if (editLang === 'bn') setBnMap((p) => ({ ...p, [key]: val }));
    else setEnMap((p) => ({ ...p, [key]: val }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;
    setIsSaving(true);
    try {
      await saveMessageTemplates({ config: { bn: bnMap, en: enMap }, actorRole });
      onSaved(tMessages(language, 'templatesSavedToast'));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form onSubmit={(e) => void handleSave(e)} className="app-card p-4 space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          {(['bn', 'en'] as AppLanguage[]).map((lang) => (
            <button
              key={lang}
              type="button"
              onClick={() => setEditLang(lang)}
              className={`min-h-11 px-3.5 rounded-[10px] text-xs font-bold cursor-pointer ${
                editLang === lang
                  ? 'bg-app-accent text-app-on-accent'
                  : 'border border-app-border bg-app-bg text-app-muted'
              }`}
            >
              {lang === 'bn' ? 'বাংলা' : 'English'}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => {
            setBnMap(DEFAULT_TEMPLATES_BN);
            setEnMap(DEFAULT_TEMPLATES_EN);
          }}
          className="min-h-11 px-3 rounded-[10px] border border-app-border bg-app-bg text-xs font-semibold text-app-muted hover:text-app-text inline-flex items-center gap-1.5 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{tMessages(language, 'resetDefaultBtn')}</span>
        </button>
      </div>

      <p className="text-[11px] font-mono text-app-muted bg-app-subtle px-2.5 py-1.5 rounded-[8px]">
        {tMessages(language, 'tplVarsHint')}
      </p>

      <div className="space-y-3">
        {KEYS.map((item) => (
          <div key={item.id}>
            <label className="block text-xs font-semibold text-app-text mb-1">
              {tMessages(language, item.labelKey)}
            </label>
            <textarea
              rows={2}
              maxLength={400}
              required
              value={activeMap[item.id]}
              onChange={(e) => setField(item.id, e.target.value)}
              className="w-full p-2.5 rounded-[10px] border border-app-border bg-app-bg text-xs text-app-text"
            />
          </div>
        ))}
      </div>

      <button
        type="submit"
        disabled={isSaving}
        className="w-full min-h-12 rounded-[12px] bg-app-accent text-app-on-accent text-sm font-bold inline-flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
      >
        <Save className="w-4 h-4" />
        <span>{isSaving ? tMessages(language, 'savingLabel') : tMessages(language, 'saveTemplatesBtn')}</span>
      </button>
    </form>
  );
};

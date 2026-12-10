import React from 'react';
import { BellRing } from 'lucide-react';
import type { AppLanguage, UserRole } from '../../../types';
import { tMessages } from '../i18n';
import type { MessageSuggestionItem, MessageTemplateConfig } from '../types';
import { QuickSendMessageActions } from './QuickSendMessageActions';

interface SuggestionsListCardProps {
  language: AppLanguage;
  actorRole: UserRole;
  suggestions: ReadonlyArray<MessageSuggestionItem>;
  templates: MessageTemplateConfig;
  onLogged: (msg: string) => void;
}

export const SuggestionsListCard: React.FC<SuggestionsListCardProps> = ({
  language,
  actorRole,
  suggestions,
  templates,
  onLogged,
}) => {
  if (suggestions.length === 0) {
    return (
      <div className="app-card p-8 text-center space-y-2">
        <div className="w-11 h-11 rounded-[12px] bg-app-accent-soft text-app-accent mx-auto flex items-center justify-center">
          <BellRing className="w-5 h-5" />
        </div>
        <p className="text-sm text-app-muted">{tMessages(language, 'sugEmpty')}</p>
      </div>
    );
  }

  const groups: Array<{
    key: MessageSuggestionItem['kind'];
    title: string;
    items: MessageSuggestionItem[];
  }> = [
    {
      key: 'visit_reminder' as const,
      title: tMessages(language, 'sugVisitHeader'),
      items: suggestions.filter((s) => s.kind === 'visit_reminder'),
    },
    {
      key: 'report_ready' as const,
      title: tMessages(language, 'sugReportHeader'),
      items: suggestions.filter((s) => s.kind === 'report_ready'),
    },
    {
      key: 'due_reminder' as const,
      title: tMessages(language, 'sugDueHeader'),
      items: suggestions.filter((s) => s.kind === 'due_reminder'),
    },
  ].filter((g) => g.items.length > 0);

  return (
    <div className="space-y-3.5">
      {groups.map((group) => (
        <section key={group.key} className="app-card overflow-hidden">
          <div className="px-4 py-2.5 border-b border-app-border flex items-center justify-between">
            <h2 className="text-xs font-bold text-app-text">{group.title}</h2>
            <span className="text-xs font-mono font-bold text-app-accent">{group.items.length}</span>
          </div>
          <div className="divide-y divide-app-border">
            {group.items.map((item) => (
              <div
                key={item.id}
                className="p-3.5 flex flex-wrap items-center justify-between gap-2.5"
              >
                <div className="min-w-0">
                  <p className="text-sm font-bold text-app-text truncate">{item.patientName}</p>
                  <p className="text-xs text-app-muted truncate">
                    {item.subtitle} · <span className="font-mono">{item.phone}</span>
                  </p>
                </div>
                <QuickSendMessageActions
                  language={language}
                  actorRole={actorRole}
                  templateKey={item.kind}
                  templates={templates}
                  vars={item.vars}
                  patientId={item.patientId}
                  patientName={item.patientName}
                  phone={item.phone}
                  refType={item.refType}
                  refId={item.refId}
                  onLogged={onLogged}
                />
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
};

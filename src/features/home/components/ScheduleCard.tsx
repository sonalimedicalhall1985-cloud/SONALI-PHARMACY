import React, { useState } from 'react';
import { CalendarCheck2, CheckSquare, Plus, Square, Trash2 } from 'lucide-react';
import type { AppLanguage } from '../../../types';
import { tHome } from '../i18n';
import type { SupplierScheduleTask } from '../types';

interface ScheduleCardProps {
  language: AppLanguage;
  tasks: SupplierScheduleTask[];
  onAddTask: (supplierName: string, itemSummary: string) => void;
  onToggleDone: (taskId: string) => void;
  onDeleteTask: (taskId: string) => void;
}

export const ScheduleCard: React.FC<ScheduleCardProps> = ({
  language,
  tasks,
  onAddTask,
  onToggleDone,
  onDeleteTask,
}) => {
  const [adding, setAdding] = useState(false);
  const [supplier, setSupplier] = useState('');
  const [summary, setSummary] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!supplier.trim()) return;
    onAddTask(supplier, summary);
    setSupplier('');
    setSummary('');
    setAdding(false);
  };

  return (
    <section
      aria-label={tHome(language, 'scheduleTitle')}
      className="home-fade-up app-card p-4 space-y-3"
      style={{ animationDelay: '250ms' }}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <CalendarCheck2 className="w-4 h-4 text-app-accent shrink-0" aria-hidden="true" />
          <h2 className="text-sm font-bold text-app-text truncate">
            {tHome(language, 'scheduleTitle')}
          </h2>
        </div>
        <button
          type="button"
          onClick={() => setAdding((prev) => !prev)}
          className="min-h-11 px-2.5 rounded-[10px] border border-app-border bg-app-subtle hover:bg-app-card text-xs font-bold text-app-accent inline-flex items-center gap-1 shrink-0 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{tHome(language, 'scheduleAddBtn')}</span>
        </button>
      </div>

      {adding && (
        <form onSubmit={handleSubmit} className="space-y-2 p-3 rounded-[12px] border border-app-border bg-app-subtle">
          <input
            type="text"
            value={supplier}
            onChange={(e) => setSupplier(e.target.value)}
            placeholder={tHome(language, 'scheduleSupplierPlaceholder')}
            className="w-full min-h-11 px-3 rounded-[10px] border border-app-border bg-app-bg text-xs text-app-text"
          />
          <input
            type="text"
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder={tHome(language, 'scheduleItemsPlaceholder')}
            className="w-full min-h-11 px-3 rounded-[10px] border border-app-border bg-app-bg text-xs text-app-text"
          />
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setAdding(false)}
              className="min-h-11 px-3 rounded-[10px] text-xs font-semibold text-app-muted cursor-pointer"
            >
              {tHome(language, 'scheduleCancelBtn')}
            </button>
            <button
              type="submit"
              className="min-h-11 px-4 rounded-[10px] bg-app-accent text-app-on-accent text-xs font-bold cursor-pointer"
            >
              {tHome(language, 'scheduleSaveBtn')}
            </button>
          </div>
        </form>
      )}

      {tasks.length === 0 ? (
        <p className="py-4 text-center text-xs text-app-muted">
          {tHome(language, 'scheduleEmpty')}
        </p>
      ) : (
        <div className="divide-y divide-app-border">
          {tasks.map((task) => (
            <div key={task.id} className="py-2 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => onToggleDone(task.id)}
                className="flex-1 min-h-12 flex items-center gap-2.5 text-left min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-app-accent rounded-[10px] px-1 cursor-pointer"
              >
                {task.done ? (
                  <CheckSquare className="w-5 h-5 text-app-success shrink-0" aria-hidden="true" />
                ) : (
                  <Square className="w-5 h-5 text-app-accent shrink-0" aria-hidden="true" />
                )}
                <div className="min-w-0">
                  <p
                    className={`text-sm font-semibold truncate ${
                      task.done ? 'line-through text-app-muted' : 'text-app-text'
                    }`}
                  >
                    {task.supplierName}
                  </p>
                  {task.itemSummary && (
                    <p className="text-xs text-app-muted truncate">{task.itemSummary}</p>
                  )}
                </div>
              </button>

              <span
                className={`px-2 py-0.5 rounded-[8px] text-xs font-semibold shrink-0 ${
                  task.done
                    ? 'bg-app-success-soft text-app-success'
                    : 'bg-app-warning-soft text-app-warning'
                }`}
              >
                {tHome(language, task.done ? 'scheduleDoneLabel' : 'schedulePendingLabel')}
              </span>

              <button
                type="button"
                onClick={() => onDeleteTask(task.id)}
                aria-label={tHome(language, 'scheduleCancelBtn')}
                className="min-h-11 min-w-11 flex items-center justify-center text-app-muted hover:text-app-danger rounded-[10px] cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};

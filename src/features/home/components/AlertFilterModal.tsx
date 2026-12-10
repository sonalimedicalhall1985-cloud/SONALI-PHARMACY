import React from 'react';
import { CheckSquare, Square, X } from 'lucide-react';
import type { AppLanguage, UserRole } from '../../../types';
import { formatCurrency, formatDateDDMMYYYY, formatGroupedNumber } from '../../../utils/formatters';
import type { FullInvoiceRecord } from '../../billing/types';
import type { LabKitRecord } from '../../kits/types';
import { tHome } from '../i18n';
import type {
  AlertFilterKind, ExpiringBatchAlertItem, HomeNavigateOptions, LowStockAlertItem, SupplierScheduleTask,
} from '../types';
import { KitAlertPanel } from './KitAlertPanel';

interface AlertFilterModalProps {
  language: AppLanguage;
  activeFilter: AlertFilterKind | null;
  lowStockItems: LowStockAlertItem[];
  expiringBatches: ExpiringBatchAlertItem[];
  labKits?: ReadonlyArray<LabKitRecord>;
  centerName?: string;
  actorRole?: UserRole;
  todayDueInvoices: FullInvoiceRecord[];
  supplierTasks: SupplierScheduleTask[];
  onSelectFilter: (kind: AlertFilterKind) => void;
  onToggleTask: (taskId: string) => void;
  onNavigate: (opts: HomeNavigateOptions) => void;
  onClose: () => void;
}

export const AlertFilterModal: React.FC<AlertFilterModalProps> = ({
  language, activeFilter, lowStockItems, expiringBatches, labKits = [],
  centerName = 'SONALI Diagnostic Center', actorRole = 'reception',
  todayDueInvoices, supplierTasks, onSelectFilter, onToggleTask, onNavigate, onClose,
}) => {
  if (!activeFilter) return null;

  const tabs: Array<{ kind: AlertFilterKind; label: string }> = [
    { kind: 'kit_low', label: tHome(language, 'alertKitLow') },
    { kind: 'kit_expiring', label: tHome(language, 'alertKitExpiring') },
    { kind: 'low_stock', label: tHome(language, 'alertLowStock') },
    { kind: 'expiring', label: tHome(language, 'alertExpiring') },
    { kind: 'today_due', label: tHome(language, 'alertTodayDue') },
    { kind: 'order_day', label: tHome(language, 'alertOrderDay') },
  ];
  const pendingOrders = supplierTasks.filter((t) => !t.done);
  const canOpenStock = actorRole === 'owner' || actorRole === 'lab';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={tHome(language, 'alertsSectionTitle')}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 p-0 sm:p-4"
    >
      <div className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-[18px] border border-app-border bg-app-card p-5 space-y-4 max-h-[82vh] flex flex-col app-float">
        <div className="flex items-center justify-between gap-2 border-b border-app-border pb-3">
          <h3 className="text-base font-bold text-app-text">
            {tHome(language, 'alertsSectionTitle')}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label={tHome(language, 'closeBtn')}
            className="min-h-12 min-w-12 rounded-[12px] flex items-center justify-center text-app-muted hover:bg-app-subtle cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {tabs.map((tab) => (
            <button
              key={tab.kind}
              type="button"
              onClick={() => onSelectFilter(tab.kind)}
              className={`min-h-11 px-3 rounded-[10px] text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                activeFilter === tab.kind
                  ? 'bg-app-accent text-app-on-accent'
                  : 'bg-app-subtle text-app-muted hover:text-app-text'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto space-y-2 pr-1">
          {(activeFilter === 'kit_low' || activeFilter === 'kit_expiring') && (
            <KitAlertPanel
              language={language}
              mode={activeFilter}
              labKits={labKits}
              centerName={centerName}
              actorRole={actorRole}
              canOpenStock={canOpenStock}
              onNavigate={onNavigate}
              onClose={onClose}
            />
          )}
          {activeFilter === 'low_stock' &&
            (lowStockItems.length === 0 ? (
              <p className="py-6 text-center text-sm text-app-muted">
                {tHome(language, 'alertEmptyForFilter')}
              </p>
            ) : (
              lowStockItems.map((item) => (
                <div
                  key={item.itemId}
                  className="p-3 rounded-[12px] border border-app-border bg-app-bg flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-app-text truncate">{item.name}</p>
                    <p className="text-xs font-mono text-app-warning">
                      {formatGroupedNumber(item.qtyRemaining, language)}{' '}
                      {tHome(language, 'alertQtyLeft')}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onNavigate({ route: 'billing', billingIntent: 'catalog' });
                    }}
                    className="min-h-11 px-3 rounded-[10px] bg-app-accent text-app-on-accent text-xs font-bold shrink-0 cursor-pointer"
                  >
                    {tHome(language, 'alertOpenCatalog')}
                  </button>
                </div>
              ))
            ))}

          {activeFilter === 'expiring' &&
            (expiringBatches.length === 0 ? (
              <p className="py-6 text-center text-sm text-app-muted">
                {tHome(language, 'alertEmptyForFilter')}
              </p>
            ) : (
              expiringBatches.map((batch) => (
                <div
                  key={batch.batchId}
                  className="p-3 rounded-[12px] border border-app-border bg-app-bg flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-app-text truncate">
                      {batch.itemName} ({batch.batchNumber})
                    </p>
                    <p className="text-xs font-mono text-app-muted">
                      {formatDateDDMMYYYY(batch.expiryDate, language)} ·{' '}
                      {formatGroupedNumber(batch.qtyRemaining, language)}
                    </p>
                  </div>
                  <span
                    className={`px-2 py-1 rounded-[8px] text-xs font-bold shrink-0 ${
                      batch.isExpired
                        ? 'bg-app-danger-soft text-app-danger'
                        : 'bg-app-warning-soft text-app-warning'
                    }`}
                  >
                    {tHome(
                      language,
                      batch.isExpired ? 'alertExpiredBadge' : 'alertExpiringSoonBadge'
                    )}
                  </span>
                </div>
              ))
            ))}

          {activeFilter === 'today_due' &&
            (todayDueInvoices.length === 0 ? (
              <p className="py-6 text-center text-sm text-app-muted">
                {tHome(language, 'alertEmptyForFilter')}
              </p>
            ) : (
              todayDueInvoices.map((inv) => (
                <div
                  key={inv.id}
                  className="p-3 rounded-[12px] border border-app-border bg-app-bg flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-app-text truncate">
                      {inv.customerName} · {inv.invoiceNumber}
                    </p>
                    <p className="text-xs font-mono font-bold text-app-danger">
                      {formatCurrency(inv.dueAmount, language)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onNavigate({ route: 'billing', billingIntent: 'invoices-due' });
                    }}
                    className="min-h-11 px-3 rounded-[10px] bg-app-accent text-app-on-accent text-xs font-bold shrink-0 cursor-pointer"
                  >
                    {tHome(language, 'alertOpenBillingDue')}
                  </button>
                </div>
              ))
            ))}

          {activeFilter === 'order_day' &&
            (pendingOrders.length === 0 ? (
              <p className="py-6 text-center text-sm text-app-muted">
                {tHome(language, 'alertEmptyForFilter')}
              </p>
            ) : (
              pendingOrders.map((task) => (
                <button
                  key={task.id}
                  type="button"
                  onClick={() => onToggleTask(task.id)}
                  className="w-full min-h-12 p-3 rounded-[12px] border border-app-border bg-app-bg flex items-center justify-between gap-3 text-left cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-app-text truncate">
                      {task.supplierName}
                    </p>
                    {task.itemSummary && (
                      <p className="text-xs text-app-muted truncate">{task.itemSummary}</p>
                    )}
                  </div>
                  {task.done ? (
                    <CheckSquare className="w-5 h-5 text-app-success shrink-0" />
                  ) : (
                    <Square className="w-5 h-5 text-app-accent shrink-0" />
                  )}
                </button>
              ))
            ))}
        </div>
      </div>
    </div>
  );
};

import React, { useEffect, useState } from 'react';
import { ConfirmDeleteModal } from '../../components/ConfirmDeleteModal';
import type {
  AppLanguage,
  AppointmentRecord,
  BillingHandoffContext,
  CenterSettings,
  DoctorRecord,
  PatientRecord,
  UserRole,
} from '../../types';
import type { BillingEntryIntent } from '../home/types';
import type { LabKitRecord } from '../kits/types';
import type { MessageTemplateConfig } from '../messages/types';
import { CatalogItemModal } from './components/CatalogItemModal';
import { CatalogManagerTab } from './components/CatalogManagerTab';
import { CounterPosTab } from './components/CounterPosTab';
import { DueCollectionDrawer } from './components/DueCollectionDrawer';
import { InvoiceListTab } from './components/InvoiceListTab';
import { InvoiceReturnModal } from './components/InvoiceReturnModal';
import { PrintShareModal } from './components/PrintShareModal';
import { TestKitLinkModal } from './components/TestKitLinkModal';
import { useBillingWorkspace } from './hooks/useBillingWorkspace';
import { useCounterPosState } from './hooks/useCounterPosState';
import { tBill } from './i18n';
import type { CatalogItemRecord, FullInvoiceRecord } from './types';

interface BillingFeatureProps {
  language: AppLanguage;
  actualRole: UserRole;
  patients: ReadonlyArray<PatientRecord>;
  doctors: ReadonlyArray<DoctorRecord>;
  appointments?: ReadonlyArray<AppointmentRecord>;
  labKits?: ReadonlyArray<LabKitRecord>;
  messageTemplates?: MessageTemplateConfig;
  settings: CenterSettings;
  billingHandoff: BillingHandoffContext | null;
  initialIntent?: BillingEntryIntent | null;
  onClearHandoff: () => void;
  onIntentConsumed?: () => void;
}

type BillingSubTab = 'pos' | 'invoices' | 'catalog';

export const BillingFeature: React.FC<BillingFeatureProps> = ({
  language,
  actualRole,
  patients,
  doctors,
  appointments = [],
  labKits = [],
  messageTemplates,
  settings,
  billingHandoff,
  initialIntent,
  onClearHandoff,
  onIntentConsumed,
}) => {
  const isAdmin = actualRole === 'owner';
  const [activeTab, setActiveTab] = useState<BillingSubTab>('pos');
  const [invoiceStatusFilter, setInvoiceStatusFilter] = useState<string>('all');
  const [catalogModalOpen, setCatalogModalOpen] = useState(false);
  const [batchTarget, setBatchTarget] = useState<CatalogItemRecord | null>(null);
  const [linkTarget, setLinkTarget] = useState<CatalogItemRecord | null>(null);
  const [printTarget, setPrintTarget] = useState<FullInvoiceRecord | null>(null);
  const [dueTarget, setDueTarget] = useState<FullInvoiceRecord | null>(null);
  const [returnTarget, setReturnTarget] = useState<FullInvoiceRecord | null>(null);
  const [cancelTarget, setCancelTarget] = useState<FullInvoiceRecord | null>(null);

  const workspace = useBillingWorkspace({
    language,
    actualRole,
    onInvoiceSaved: (saved) => setPrintTarget(saved),
  });

  const pos = useCounterPosState({
    language,
    isAdmin,
    appointments,
    batches: workspace.batches,
    billingHandoff,
    onClearHandoff,
  });

  useEffect(() => {
    if (!initialIntent) return;
    if (initialIntent === 'pos') setActiveTab('pos');
    else if (initialIntent === 'pos-diagnostic') {
      setActiveTab('pos');
      pos.switchMode('diagnostic');
    } else if (initialIntent === 'invoices' || initialIntent === 'invoices-due') {
      setActiveTab('invoices');
      setInvoiceStatusFilter(initialIntent === 'invoices-due' ? 'due' : 'all');
    } else if (initialIntent === 'catalog') setActiveTab('catalog');
    onIntentConsumed?.();
  }, [initialIntent, onIntentConsumed, pos]);

  if (workspace.isHydrating) {
    return (
      <div className="space-y-3">
        <div className="h-11 app-card animate-pulse" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 h-72 app-card animate-pulse" />
          <div className="lg:col-span-5 h-72 app-card animate-pulse" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {(['pos', 'invoices', 'catalog'] as BillingSubTab[]).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`min-h-11 px-4 rounded-[12px] border text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                activeTab === tab
                  ? 'border-app-accent bg-app-accent text-app-on-accent'
                  : 'border-app-border bg-app-card text-app-text hover:bg-app-subtle'
              }`}
            >
              {tBill(
                language,
                tab === 'pos' ? 'tabCounterPos' : tab === 'invoices' ? 'tabInvoiceList' : 'tabCatalogBatches'
              )}
            </button>
          ))}
        </div>
        {workspace.offlineQueue.length > 0 && (
          <button
            type="button"
            onClick={() => setActiveTab('invoices')}
            className="min-h-11 px-3 rounded-[10px] bg-app-warning-soft text-app-warning text-xs font-bold cursor-pointer"
          >
            {tBill(language, 'pendingSyncBadge')} ({workspace.offlineQueue.length})
          </button>
        )}
      </div>

      {workspace.notice && (
        <div
          className={`p-3 rounded-[12px] text-xs font-semibold border border-app-border ${
            workspace.notice.tone === 'ok'
              ? 'bg-app-success-soft text-app-success'
              : workspace.notice.tone === 'warn'
              ? 'bg-app-warning-soft text-app-warning'
              : 'bg-app-danger-soft text-app-danger'
          }`}
        >
          {workspace.notice.text}
        </div>
      )}

      {activeTab === 'pos' && (
        <CounterPosTab
          language={language}
          pos={pos}
          catalogItems={workspace.catalogItems}
          batches={workspace.batches}
          doctors={doctors}
          patients={patients}
          settings={settings}
          isAdmin={isAdmin}
          isSaving={workspace.isSaving}
          onOpenNewCatalog={() => {
            setBatchTarget(null);
            setCatalogModalOpen(true);
          }}
          onSaveInvoice={() => {
            if (pos.cart.length === 0 || pos.hasStockBlock) return;
            void workspace.saveInvoice(pos.buildPayload, pos.resetForm);
          }}
        />
      )}

      {activeTab === 'invoices' && (
        <InvoiceListTab
          language={language}
          invoices={workspace.invoices}
          offlineQueue={workspace.offlineQueue}
          isAdmin={isAdmin}
          isSyncingOffline={workspace.isSyncingOffline}
          initialStatusFilter={invoiceStatusFilter}
          onSyncOffline={() => void workspace.syncOfflineQueue()}
          onReprint={(inv) => setPrintTarget(inv)}
          onCollectDue={(inv) => setDueTarget(inv)}
          onReturn={(inv) => setReturnTarget(inv)}
          onRequestCancel={(inv) => setCancelTarget(inv)}
          onGoToPos={() => setActiveTab('pos')}
        />
      )}

      {activeTab === 'catalog' && (
        <CatalogManagerTab
          language={language}
          items={workspace.catalogItems}
          batches={workspace.batches}
          onOpenNewItem={() => {
            setBatchTarget(null);
            setCatalogModalOpen(true);
          }}
          onOpenAddBatch={(item) => {
            setBatchTarget(item);
            setCatalogModalOpen(true);
          }}
          onOpenLinkKits={(item) => setLinkTarget(item)}
        />
      )}

      <CatalogItemModal
        language={language}
        open={catalogModalOpen}
        batchTargetItem={batchTarget}
        labKits={labKits}
        onClose={() => {
          setCatalogModalOpen(false);
          setBatchTarget(null);
        }}
      />
      <TestKitLinkModal language={language} item={linkTarget} labKits={labKits} onClose={() => setLinkTarget(null)} />
      <PrintShareModal language={language} invoice={printTarget} settings={settings} onClose={() => setPrintTarget(null)} />
      <DueCollectionDrawer language={language} invoice={dueTarget} actorRole={actualRole} centerName={settings.centerName} messageTemplates={messageTemplates} onClose={() => setDueTarget(null)} />
      <InvoiceReturnModal language={language} invoice={returnTarget} actorRole={actualRole} onClose={() => setReturnTarget(null)} />
      <ConfirmDeleteModal
        language={language}
        open={Boolean(cancelTarget)}
        message={`${tBill(language, 'confirmCancelInvoiceTitle')} — ${tBill(language, 'confirmCancelInvoiceMsg')}`}
        onCancel={() => setCancelTarget(null)}
        onConfirm={() => workspace.cancelInvoice(cancelTarget, () => setCancelTarget(null))}
      />
    </div>
  );
};

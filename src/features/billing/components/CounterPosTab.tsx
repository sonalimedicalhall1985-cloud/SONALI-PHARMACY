import React, { useState } from 'react';
import { RotateCcw, ShoppingCart } from 'lucide-react';
import type {
  AppLanguage,
  CenterSettings,
  DoctorRecord,
  PatientRecord,
} from '../../../types';
import { tBill } from '../i18n';
import type { useCounterPosState } from '../hooks/useCounterPosState';
import type { CatalogItemRecord, StockBatchRecord } from '../types';
import { CartLineRow } from './CartLineRow';
import { CustomerPickerCard } from './CustomerPickerCard';
import { HeldBillsBar } from './HeldBillsBar';
import { MobilePosStickyBar } from './MobilePosStickyBar';
import { PaymentSummaryPanel } from './PaymentSummaryPanel';
import { PosSearchBar } from './PosSearchBar';
import { SlipPreviewDocument } from './SlipPreviewDocument';

interface CounterPosTabProps {
  language: AppLanguage;
  pos: ReturnType<typeof useCounterPosState>;
  catalogItems: ReadonlyArray<CatalogItemRecord>;
  batches: ReadonlyArray<StockBatchRecord>;
  doctors: ReadonlyArray<DoctorRecord>;
  patients: ReadonlyArray<PatientRecord>;
  settings: CenterSettings;
  isAdmin: boolean;
  isSaving: boolean;
  onOpenNewCatalog: () => void;
  onSaveInvoice: () => void;
}

export const CounterPosTab: React.FC<CounterPosTabProps> = ({
  language,
  pos,
  catalogItems,
  batches,
  doctors,
  patients,
  settings,
  isAdmin,
  isSaving,
  onOpenNewCatalog,
  onSaveInvoice,
}) => {
  const [confirmClear, setConfirmClear] = useState(false);

  return (
    <div className="space-y-4 pb-16 lg:pb-0">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 space-y-4">
          <PosSearchBar
            language={language}
            mode={pos.mode}
            catalogItems={catalogItems}
            batches={batches}
            doctors={doctors}
            onChangeMode={pos.switchMode}
            onAddItem={pos.addCatalogItem}
            onAddDoctor={pos.addDoctorConsult}
            onOpenNewCatalog={onOpenNewCatalog}
          />

          <HeldBillsBar
            language={language}
            heldBills={pos.heldBills}
            maxAlert={pos.holdMaxAlert}
            onResume={pos.resumeHeldBill}
            onDiscard={pos.discardHeldBill}
          />

          {pos.lastRemoved && (
            <div className="app-card px-4 py-2.5 flex items-center justify-between gap-2 text-xs">
              <span className="text-app-muted">
                {tBill(language, 'undoRemoveLabel')}:{' '}
                <strong className="text-app-text">{pos.lastRemoved.name}</strong>
              </span>
              <button
                type="button"
                onClick={pos.undoRemove}
                className="min-h-11 px-3 rounded-[10px] bg-app-accent-soft text-app-accent font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{tBill(language, 'undoBtn')}</span>
              </button>
            </div>
          )}

          <div className="app-card p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-app-text">
                {tBill(language, 'cartTitle')} ({pos.cart.length})
              </h3>
              {pos.cart.length > 0 && (
                confirmClear ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        pos.resetForm();
                        setConfirmClear(false);
                      }}
                      className="min-h-11 px-3 rounded-[10px] bg-app-danger-soft text-app-danger text-xs font-bold cursor-pointer"
                    >
                      {tBill(language, 'clearCartBtn')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClear(false)}
                      className="min-h-11 px-2.5 rounded-[10px] border border-app-border text-xs text-app-muted cursor-pointer"
                    >
                      {tBill(language, 'discardHoldBtn')}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmClear(true)}
                    className="min-h-11 px-3 rounded-[10px] text-xs font-semibold text-app-danger hover:bg-app-danger-soft cursor-pointer"
                  >
                    {tBill(language, 'clearCartBtn')}
                  </button>
                )
              )}
            </div>

            {pos.cart.length === 0 ? (
              <div className="py-8 text-center space-y-2">
                <div className="w-11 h-11 rounded-[12px] bg-app-subtle text-app-muted mx-auto flex items-center justify-center">
                  <ShoppingCart className="w-5 h-5" />
                </div>
                <p className="text-sm font-bold text-app-text">
                  {tBill(language, 'cartEmptyTitle')}
                </p>
                <p className="text-xs text-app-muted">{tBill(language, 'cartEmptyDesc')}</p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {pos.cart.map((item) => (
                  <CartLineRow
                    key={item.lineId}
                    language={language}
                    item={item}
                    batches={batches}
                    canOverridePrice={isAdmin}
                    onUpdate={pos.updateCartItem}
                    onRemove={pos.removeCartItem}
                  />
                ))}
              </div>
            )}
          </div>

          <CustomerPickerCard
            language={language}
            patients={patients}
            selected={pos.customer}
            onSelect={pos.setCustomer}
          />

          <PaymentSummaryPanel
            language={language}
            totals={pos.totals}
            invoiceDiscountType={pos.invDiscType}
            invoiceDiscountInput={pos.invDiscInput}
            vatPercentInput={pos.vatInput}
            payments={pos.payments}
            notes={pos.notes}
            seqPrefs={pos.seqPrefs}
            hasStockBlock={pos.hasStockBlock}
            cartEmpty={pos.cart.length === 0}
            isSaving={isSaving}
            futureVisitDate={pos.futureVisitDate}
            isPaymentLockedForFuture={pos.isPaymentLockedForFuture}
            isAdvancePayment={pos.isAdvancePayment}
            onDiscountTypeToggle={() =>
              pos.setInvDiscType((prev) => (prev === 'percent' ? 'flat' : 'percent'))
            }
            onDiscountInputChange={pos.setInvDiscInput}
            onVatChange={pos.setVatInput}
            onUpdatePayment={(id, patch) =>
              pos.setPayments((prev) =>
                prev.map((row) => (row.id === id ? { ...row, ...patch } : row))
              )
            }
            onAddSplitPayment={() =>
              pos.setPayments((prev) => [
                ...prev,
                {
                  id: `pay_${Date.now()}`,
                  method: 'bkash',
                  amountBdtInput: '',
                  reference: '',
                },
              ])
            }
            onRemovePayment={(id) =>
              pos.setPayments((prev) => prev.filter((row) => row.id !== id))
            }
            onNotesChange={pos.setNotes}
            onSeqPrefsChange={pos.setSeqPrefs}
            onHoldBill={pos.holdCurrentBill}
            onSaveInvoice={onSaveInvoice}
          />
        </div>

        <div className="hidden lg:block lg:col-span-5 sticky top-20 app-card p-4 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <h3 className="font-bold text-app-text">{tBill(language, 'slipPreviewTitle')}</h3>
            <span className="font-mono text-app-muted">58mm</span>
          </div>
          <div className="rounded-[12px] bg-app-subtle p-4 overflow-y-auto max-h-[75vh]">
            <SlipPreviewDocument
              language={language}
              invoice={pos.previewInvoice}
              settings={settings}
              format="58mm"
              showQr={pos.totals.grandTotalPaisa > 0}
            />
          </div>
        </div>
      </div>

      <MobilePosStickyBar
        language={language}
        grandTotalPaisa={pos.totals.grandTotalPaisa}
        duePaisa={pos.totals.duePaisa}
        futureVisitDate={pos.futureVisitDate}
        isAdvancePayment={pos.isAdvancePayment}
        disabledHold={pos.cart.length === 0}
        disabledSave={pos.cart.length === 0 || pos.hasStockBlock || isSaving}
        isSaving={isSaving}
        onHoldBill={pos.holdCurrentBill}
        onSaveInvoice={onSaveInvoice}
      />
    </div>
  );
};

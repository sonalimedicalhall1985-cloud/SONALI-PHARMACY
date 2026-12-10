import React, { useMemo, useState } from 'react';
import { Search, UserCheck, UserPlus } from 'lucide-react';
import type { AppLanguage, PatientRecord } from '../../../types';
import { tBill } from '../i18n';
import { quickAddPatientFromBilling } from '../services/catalogService';
import type { InvoiceCustomerSnapshot } from '../types';
import { formatPhoneWith880, normalizeBdMobile } from '../utils/billingFormatters';

interface CustomerPickerCardProps {
  language: AppLanguage;
  patients: ReadonlyArray<PatientRecord>;
  selected: InvoiceCustomerSnapshot;
  onSelect: (customer: InvoiceCustomerSnapshot) => void;
}

export const CustomerPickerCard: React.FC<CustomerPickerCardProps> = ({
  language,
  patients,
  selected,
  onSelect,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [showQuickAdd, setShowQuickAdd] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('+880 ');
  const [errMsg, setErrMsg] = useState<string | null>(null);
  const [isAdding, setIsAdding] = useState(false);

  const matches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const digits = q.replace(/\D/g, '');
    return patients
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.patientCode.toLowerCase().includes(q) ||
          (digits.length >= 3 && p.phone.includes(digits))
      )
      .slice(0, 5);
  }, [patients, searchQuery]);

  const handleQuickCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isAdding) return;
    setErrMsg(null);
    if (!newName.trim()) {
      setErrMsg(tBill(language, 'errCustomerNameReq'));
      return;
    }
    const normalized = normalizeBdMobile(newPhone);
    if (!normalized) {
      setErrMsg(tBill(language, 'errCustomerPhone880'));
      return;
    }

    setIsAdding(true);
    try {
      const created = await quickAddPatientFromBilling({ name: newName.trim(), phone: normalized });
      onSelect({
        patientId: created.id,
        patientCode: created.patientCode,
        name: created.name,
        phone: created.phone,
      });
      setNewName('');
      setNewPhone('+880 ');
      setShowQuickAdd(false);
      setSearchQuery('');
    } catch {
      setErrMsg(tBill(language, 'errCustomerPhone880'));
    } finally {
      setIsAdding(false);
    }
  };

  return (
    <div className="app-card p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-app-text">
          {tBill(language, 'customerSectionTitle')}
        </h3>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() =>
              onSelect({
                patientId: 'walk_in',
                patientCode: 'WALK-IN',
                name: language === 'bn' ? 'ওয়াক-ইন ক্রেতা' : 'Walk-in Customer',
                phone: '',
              })
            }
            className={`min-h-11 px-3 rounded-[10px] border text-xs font-semibold cursor-pointer ${
              selected.patientId === 'walk_in'
                ? 'border-app-accent bg-app-accent-soft text-app-accent'
                : 'border-app-border bg-app-bg text-app-muted'
            }`}
          >
            {tBill(language, 'walkInLabel')}
          </button>
          <button
            type="button"
            onClick={() => setShowQuickAdd((prev) => !prev)}
            className="min-h-11 px-3 rounded-[10px] border border-app-border bg-app-bg hover:bg-app-subtle text-xs font-semibold text-app-text inline-flex items-center gap-1.5 cursor-pointer"
          >
            <UserPlus className="w-4 h-4 text-app-accent" />
            <span>{tBill(language, 'quickAddCustomerBtn')}</span>
          </button>
        </div>
      </div>

      {/* Active Customer Summary */}
      <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-[10px] border border-app-border bg-app-subtle text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <UserCheck className="w-4 h-4 text-app-accent shrink-0" />
          <span className="font-bold text-app-text truncate">{selected.name}</span>
          <span className="font-mono text-app-muted">{selected.patientCode}</span>
        </div>
        {selected.phone && (
          <span className="font-mono text-app-muted shrink-0">
            {formatPhoneWith880(selected.phone)}
          </span>
        )}
      </div>

      {/* Patient Directory Search */}
      <div className="relative">
        <Search className="w-4 h-4 text-app-muted absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={tBill(language, 'searchCustomerPlaceholder')}
          className="w-full min-h-11 pl-9 pr-3 rounded-[10px] border border-app-border bg-app-bg text-xs text-app-text"
        />
      </div>

      {matches.length > 0 && (
        <div className="divide-y divide-app-border border border-app-border rounded-[10px] bg-app-bg overflow-hidden">
          {matches.map((pat) => (
            <button
              key={pat.id}
              type="button"
              onClick={() => {
                onSelect({
                  patientId: pat.id,
                  patientCode: pat.patientCode,
                  name: pat.name,
                  phone: pat.phone,
                });
                setSearchQuery('');
              }}
              className="w-full min-h-11 px-3 py-2 hover:bg-app-subtle flex items-center justify-between gap-2 text-left text-xs cursor-pointer"
            >
              <span className="font-semibold text-app-text truncate">
                {pat.name} · <span className="font-mono text-app-accent">{pat.patientCode}</span>
              </span>
              <span className="font-mono text-app-muted">{formatPhoneWith880(pat.phone)}</span>
            </button>
          ))}
        </div>
      )}

      {/* Quick Add Customer Form with +880 Validation */}
      {showQuickAdd && (
        <form onSubmit={handleQuickCreate} className="p-3 rounded-[10px] border border-app-border bg-app-subtle space-y-2.5">
          <div>
            <label className="block text-xs font-semibold text-app-muted mb-1">
              {tBill(language, 'customerNameInputLabel')} *
            </label>
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="w-full min-h-11 px-3 rounded-[10px] border border-app-border bg-app-bg text-xs text-app-text"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-app-muted mb-1">
              {tBill(language, 'customerPhoneInputLabel')} *
            </label>
            <input
              type="tel"
              value={newPhone}
              onChange={(e) => setNewPhone(e.target.value)}
              placeholder={tBill(language, 'customerPhonePlaceholder')}
              className="w-full min-h-11 px-3 rounded-[10px] border border-app-border bg-app-bg text-xs font-mono text-app-text"
            />
          </div>
          {errMsg && <p className="text-xs font-semibold text-app-danger">{errMsg}</p>}
          <button
            type="submit"
            disabled={isAdding}
            className="w-full min-h-11 rounded-[10px] bg-app-accent text-app-on-accent text-xs font-bold disabled:opacity-50 cursor-pointer"
          >
            {isAdding ? tBill(language, 'savingInvoiceBtn') : tBill(language, 'quickAddCustomerBtn')}
          </button>
        </form>
      )}
    </div>
  );
};

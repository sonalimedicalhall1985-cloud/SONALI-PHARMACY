import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { AppLanguage, UserRole } from '../../../types';
import { getTodayIsoDate } from '../../../utils/formatters';
import { tKits } from '../i18n';
import { saveLabKit } from '../services/kitService';
import type { LabKitRecord } from '../types';

interface KitModalProps {
  language: AppLanguage;
  open: boolean;
  editingKit: LabKitRecord | null;
  actorRole: UserRole;
  onClose: () => void;
}

export const KitModal: React.FC<KitModalProps> = ({
  language, open, editingKit, actorRole, onClose,
}) => {
  const [name, setName] = useState('');
  const [unit, setUnit] = useState('pcs');
  const [stock, setStock] = useState('10');
  const [minLevel, setMinLevel] = useState('5');
  const [expiryDate, setExpiryDate] = useState(getTodayIsoDate());
  const [supplierName, setSupplierName] = useState('');
  const [supplierPhone, setSupplierPhone] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (editingKit) {
      setName(editingKit.name);
      setUnit(editingKit.unit);
      setStock(String(editingKit.stock));
      setMinLevel(String(editingKit.minLevel));
      setExpiryDate(editingKit.expiryDate);
      setSupplierName(editingKit.supplierName);
      setSupplierPhone(editingKit.supplierPhone);
    } else {
      setName('');
      setUnit('pcs');
      setStock('10');
      setMinLevel('5');
      setExpiryDate(getTodayIsoDate());
      setSupplierName('');
      setSupplierPhone('');
    }
    setErrorMsg(null);
  }, [open, editingKit]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;
    if (!name.trim() || !unit.trim() || !expiryDate) {
      setErrorMsg(language === 'bn' ? 'নাম, একক ও মেয়াদ দিন।' : 'Name, unit and expiry are required.');
      return;
    }
    setIsSaving(true);
    setErrorMsg(null);
    try {
      await saveLabKit({
        existingKit: editingKit,
        name,
        unit,
        stock: Number(stock) || 0,
        minLevel: Number(minLevel) || 0,
        expiryDate,
        supplierName,
        supplierPhone,
        actorRole,
      });
      onClose();
    } catch {
      setErrorMsg(language === 'bn' ? 'কিট সংরক্ষণ করা যায়নি।' : 'Could not save kit.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 overflow-y-auto">
      <div className="w-full max-w-md app-card p-5 space-y-4 app-float">
        <div className="flex items-center justify-between border-b border-app-border pb-3">
          <h3 className="text-base font-bold text-app-text">
            {editingKit ? tKits(language, 'editKitTitle') : tKits(language, 'addKitBtn')}
          </h3>
          <button type="button" onClick={onClose} aria-label="Close"
            className="min-h-11 min-w-11 rounded-[10px] flex items-center justify-center text-app-muted hover:bg-app-subtle cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-app-muted mb-1">{tKits(language, 'kitNameLabel')} *</label>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)}
              className="w-full min-h-11 px-3 rounded-[10px] border border-app-border bg-app-bg text-sm text-app-text" />
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="block text-xs font-semibold text-app-muted mb-1">{tKits(language, 'kitUnitLabel')}</label>
              <input type="text" value={unit} onChange={(e) => setUnit(e.target.value)}
                className="w-full min-h-11 px-3 rounded-[10px] border border-app-border bg-app-bg text-sm text-app-text" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-app-muted mb-1">{tKits(language, 'kitStockLabel')}</label>
              <input type="number" min="0" disabled={Boolean(editingKit)} value={stock} onChange={(e) => setStock(e.target.value)}
                className="w-full min-h-11 px-3 rounded-[10px] border border-app-border bg-app-bg text-sm font-mono text-app-text disabled:opacity-60" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-app-muted mb-1">{tKits(language, 'kitMinLevelLabel')}</label>
              <input type="number" min="0" value={minLevel} onChange={(e) => setMinLevel(e.target.value)}
                className="w-full min-h-11 px-3 rounded-[10px] border border-app-border bg-app-bg text-sm font-mono text-app-text" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-app-muted mb-1">{tKits(language, 'kitExpiryLabel')} *</label>
            <input type="date" value={expiryDate} onChange={(e) => setExpiryDate(e.target.value)}
              className="w-full min-h-11 px-3 rounded-[10px] border border-app-border bg-app-bg text-sm font-mono text-app-text" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-semibold text-app-muted mb-1">{tKits(language, 'kitSupplierNameLabel')}</label>
              <input type="text" value={supplierName} onChange={(e) => setSupplierName(e.target.value)}
                className="w-full min-h-11 px-3 rounded-[10px] border border-app-border bg-app-bg text-sm text-app-text" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-app-muted mb-1">{tKits(language, 'kitSupplierPhoneLabel')}</label>
              <input type="tel" value={supplierPhone} onChange={(e) => setSupplierPhone(e.target.value)} placeholder="01XXXXXXXXX"
                className="w-full min-h-11 px-3 rounded-[10px] border border-app-border bg-app-bg text-sm font-mono text-app-text" />
            </div>
          </div>

          {errorMsg && <p className="text-xs font-semibold text-app-danger">{errorMsg}</p>}

          <button type="submit" disabled={isSaving}
            className="w-full min-h-12 rounded-[12px] bg-app-accent text-app-on-accent text-sm font-bold disabled:opacity-50 cursor-pointer">
            {isSaving ? tKits(language, 'savingLabel') : tKits(language, 'saveKitBtn')}
          </button>
        </form>
      </div>
    </div>
  );
};

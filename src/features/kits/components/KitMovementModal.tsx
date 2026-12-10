import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { AppLanguage, UserRole } from '../../../types';
import { tKits } from '../i18n';
import { adjustKitStockTransaction } from '../services/kitService';
import type { LabKitRecord } from '../types';

interface KitMovementModalProps {
  language: AppLanguage;
  kit: LabKitRecord | null;
  moveType: 'in' | 'out';
  actorRole: UserRole;
  onDone: (toastMsg: string) => void;
  onClose: () => void;
}

export const KitMovementModal: React.FC<KitMovementModalProps> = ({
  language, kit, moveType, actorRole, onDone, onClose,
}) => {
  const [qty, setQty] = useState('1');
  const [nextExpiry, setNextExpiry] = useState('');
  const [note, setNote] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!kit) return;
    setQty('1');
    setNextExpiry('');
    setNote('');
    setErrorMsg(null);
  }, [kit, moveType]);

  if (!kit) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;
    const cleanQty = Math.round(Number(qty) || 0);
    if (cleanQty <= 0) {
      setErrorMsg(language === 'bn' ? 'সঠিক সংখ্যা দিন।' : 'Enter quantity >= 1.');
      return;
    }
    setIsSaving(true);
    setErrorMsg(null);
    try {
      const res = await adjustKitStockTransaction({
        kitId: kit.id,
        kitName: kit.name,
        type: moveType,
        qty: cleanQty,
        nextExpiryDate: moveType === 'in' && nextExpiry ? nextExpiry : undefined,
        note,
        actorRole,
      });
      onDone(
        res.queuedOffline
          ? tKits(language, 'offlineQueuedToast')
          : `${kit.name}: ${res.stockAfter} ${kit.unit}`
      );
      onClose();
    } catch {
      setErrorMsg(language === 'bn' ? 'হালনাগাদ করা যায়নি।' : 'Update failed.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-sm app-card p-5 space-y-4 app-float">
        <div className="flex items-center justify-between border-b border-app-border pb-3">
          <div>
            <h3 className="text-base font-bold text-app-text">
              {moveType === 'in' ? tKits(language, 'stockInBtn') : tKits(language, 'stockOutBtn')} · {kit.name}
            </h3>
            <p className="text-xs font-mono text-app-muted">{kit.stock} {kit.unit}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close"
            className="min-h-11 min-w-11 rounded-[10px] flex items-center justify-center text-app-muted hover:bg-app-subtle cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-app-muted mb-1">
              {tKits(language, 'moveQtyLabel')} ({kit.unit}) *
            </label>
            <input type="number" min="1" value={qty} onChange={(e) => setQty(e.target.value)}
              className="w-full min-h-12 px-3 rounded-[10px] border border-app-border bg-app-bg text-base font-mono font-bold text-app-text" />
          </div>

          {moveType === 'in' && (
            <div>
              <label className="block text-xs font-semibold text-app-muted mb-1">{tKits(language, 'moveExpiryOptLabel')}</label>
              <input type="date" value={nextExpiry} onChange={(e) => setNextExpiry(e.target.value)}
                className="w-full min-h-11 px-3 rounded-[10px] border border-app-border bg-app-bg text-sm font-mono text-app-text" />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-app-muted mb-1">{tKits(language, 'moveNoteLabel')}</label>
            <input type="text" value={note} onChange={(e) => setNote(e.target.value)}
              className="w-full min-h-11 px-3 rounded-[10px] border border-app-border bg-app-bg text-sm text-app-text" />
          </div>

          {errorMsg && <p className="text-xs font-semibold text-app-danger">{errorMsg}</p>}

          <button type="submit" disabled={isSaving}
            className="w-full min-h-12 rounded-[12px] bg-app-accent text-app-on-accent text-sm font-bold disabled:opacity-50 cursor-pointer">
            {isSaving
              ? tKits(language, 'savingLabel')
              : moveType === 'in'
              ? tKits(language, 'confirmStockInBtn')
              : tKits(language, 'confirmStockOutBtn')}
          </button>
        </form>
      </div>
    </div>
  );
};

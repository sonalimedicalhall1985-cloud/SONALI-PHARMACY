import React, { useState } from 'react';
import { X } from 'lucide-react';
import type { AppLanguage } from '../../../types';
import { getTodayIsoDate } from '../../../utils/formatters';
import type { LabKitRecord, TestKitLink } from '../../kits/types';
import { TestKitLinkPicker } from '../../kits/components/TestKitLinkPicker';
import { tBill } from '../i18n';
import { createCatalogItem, createStockBatch } from '../services/catalogService';
import type { CatalogCategory, CatalogItemRecord } from '../types';
import { BatchFieldsGroup } from './BatchFieldsGroup';

interface CatalogItemModalProps {
  language: AppLanguage;
  open: boolean;
  batchTargetItem: CatalogItemRecord | null;
  labKits?: ReadonlyArray<LabKitRecord>;
  onClose: () => void;
}

export const CatalogItemModal: React.FC<CatalogItemModalProps> = ({
  language, open, batchTargetItem, labKits = [], onClose,
}) => {
  const [name, setName] = useState('');
  const [genericName, setGenericName] = useState('');
  const [barcode, setBarcode] = useState('');
  const [category, setCategory] = useState<CatalogCategory>('diagnostic_test');
  const [retailPrice, setRetailPrice] = useState('');
  const [wholesalePrice, setWholesalePrice] = useState('');
  const [trackStock, setTrackStock] = useState(false);
  const [linkedKits, setLinkedKits] = useState<TestKitLink[]>([]);
  const [batchNumber, setBatchNumber] = useState('');
  const [expiryDate, setExpiryDate] = useState(getTodayIsoDate());
  const [batchQty, setBatchQty] = useState('10');
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!open) return null;

  const isBatchOnly = Boolean(batchTargetItem);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;
    setErrorMsg(null);

    if (isBatchOnly && batchTargetItem) {
      const qtyNum = Number(batchQty);
      if (!batchNumber.trim() || !expiryDate || !Number.isFinite(qtyNum) || qtyNum < 1) {
        setErrorMsg(language === 'bn' ? 'সঠিক ব্যাচ নম্বর, মেয়াদ ও পরিমাণ দিন।' : 'Enter valid batch number, expiry, and quantity.');
        return;
      }
      setIsSaving(true);
      try {
        await createStockBatch({
          itemId: batchTargetItem.id,
          batchNumber: batchNumber.trim(),
          expiryDate,
          qtyReceived: qtyNum,
        });
        onClose();
      } catch {
        setErrorMsg(language === 'bn' ? 'ব্যাচ সংরক্ষণ করা যায়নি।' : 'Failed to save batch.');
      } finally {
        setIsSaving(false);
      }
      return;
    }

    const retNum = Number(retailPrice);
    const whNum = wholesalePrice.trim() ? Number(wholesalePrice) : retNum;
    if (!name.trim()) {
      setErrorMsg(language === 'bn' ? 'আইটেমের নাম দিন।' : 'Item name is required.');
      return;
    }
    if (!Number.isFinite(retNum) || retNum < 0 || !Number.isFinite(whNum) || whNum < 0) {
      setErrorMsg(language === 'bn' ? 'সঠিক মূল্য লিখুন।' : 'Enter valid non-negative prices.');
      return;
    }

    setIsSaving(true);
    try {
      await createCatalogItem({
        name, genericName, barcode, category,
        retailPriceBdt: retNum, wholesalePriceBdt: whNum,
        trackStock, defaultVatPercent: 0,
        linkedKits: category === 'diagnostic_test' ? linkedKits : undefined,
        initialBatch:
          trackStock && batchNumber.trim() && Number(batchQty) > 0
            ? { batchNumber: batchNumber.trim(), expiryDate, qty: Number(batchQty) }
            : undefined,
      });
      setName('');
      setGenericName('');
      setBarcode('');
      setRetailPrice('');
      setWholesalePrice('');
      setLinkedKits([]);
      setBatchNumber('');
      onClose();
    } catch {
      setErrorMsg(language === 'bn' ? 'আইটেম সংরক্ষণ করা যায়নি।' : 'Failed to save item.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 overflow-y-auto">
      <div className="w-full max-w-lg app-card p-5 space-y-4 app-float">
        <div className="flex items-center justify-between border-b border-app-border pb-3">
          <h3 className="text-base font-bold text-app-text">
            {isBatchOnly && batchTargetItem
              ? `${tBill(language, 'addBatchBtn')}: ${batchTargetItem.name}`
              : tBill(language, 'addCatalogItemBtn')}
          </h3>
          <button type="button" onClick={onClose} aria-label="Close" className="min-h-11 min-w-11 rounded-[10px] flex items-center justify-center text-app-muted hover:bg-app-subtle cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-3">
          {!isBatchOnly && (
            <>
              <div>
                <label className="block text-xs font-semibold text-app-muted mb-1">{tBill(language, 'itemNameLabel')} *</label>
                <input type="text" value={name} onChange={(e) => setName(e.target.value)} className="w-full min-h-11 px-3 rounded-[10px] border border-app-border bg-app-bg text-sm text-app-text" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-app-muted mb-1">{tBill(language, 'itemGenericLabel')}</label>
                  <input type="text" value={genericName} onChange={(e) => setGenericName(e.target.value)} className="w-full min-h-11 px-3 rounded-[10px] border border-app-border bg-app-bg text-sm text-app-text" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-app-muted mb-1">{tBill(language, 'itemBarcodeLabel')}</label>
                  <input type="text" value={barcode} onChange={(e) => setBarcode(e.target.value)} className="w-full min-h-11 px-3 rounded-[10px] border border-app-border bg-app-bg text-sm font-mono text-app-text" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-app-muted mb-1">{tBill(language, 'itemCategoryLabel')}</label>
                  <select
                    value={category}
                    onChange={(e) => {
                      const val = e.target.value as CatalogCategory;
                      setCategory(val);
                      setTrackStock(val !== 'diagnostic_test');
                    }}
                    className="w-full min-h-11 px-2.5 rounded-[10px] border border-app-border bg-app-bg text-xs font-medium text-app-text"
                  >
                    <option value="diagnostic_test">{tBill(language, 'cat_diagnostic_test')}</option>
                    <option value="retail_product">{tBill(language, 'cat_retail_product')}</option>
                    <option value="wholesale_product">{tBill(language, 'cat_wholesale_product')}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-app-muted mb-1">
                    {tBill(language, 'retailPriceLabel')} *
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={retailPrice}
                    onChange={(e) => setRetailPrice(e.target.value)}
                    className="w-full min-h-11 px-3 rounded-[10px] border border-app-border bg-app-bg text-sm font-mono text-app-text"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-app-muted mb-1">
                    {tBill(language, 'wholesalePriceLabel')}
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={wholesalePrice}
                    onChange={(e) => setWholesalePrice(e.target.value)}
                    className="w-full min-h-11 px-3 rounded-[10px] border border-app-border bg-app-bg text-sm font-mono text-app-text"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 min-h-11 cursor-pointer text-xs font-semibold text-app-text">
                <input
                  type="checkbox"
                  checked={trackStock}
                  onChange={(e) => setTrackStock(e.target.checked)}
                  className="w-4 h-4 accent-[var(--app-accent)]"
                />
                <span>{tBill(language, 'trackStockLabel')}</span>
              </label>
            </>
          )}

          {(isBatchOnly || trackStock) && (
            <BatchFieldsGroup
              language={language}
              batchNumber={batchNumber}
              expiryDate={expiryDate}
              batchQty={batchQty}
              onBatchNumberChange={setBatchNumber}
              onExpiryDateChange={setExpiryDate}
              onBatchQtyChange={setBatchQty}
            />
          )}

          {!isBatchOnly && category === 'diagnostic_test' && (
            <TestKitLinkPicker language={language} kits={labKits} links={linkedKits} onChange={setLinkedKits} />
          )}

          {errorMsg && <p className="text-xs font-semibold text-app-danger">{errorMsg}</p>}

          <button
            type="submit"
            disabled={isSaving}
            className="w-full min-h-12 rounded-[12px] bg-app-accent text-app-on-accent font-semibold text-sm disabled:opacity-50 cursor-pointer"
          >
            {isSaving
              ? tBill(language, 'savingInvoiceBtn')
              : isBatchOnly
              ? tBill(language, 'saveBatchBtn')
              : tBill(language, 'saveCatalogBtn')}
          </button>
        </form>
      </div>
    </div>
  );
};

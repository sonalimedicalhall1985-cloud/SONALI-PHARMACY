import React, { useMemo, useState } from 'react';
import { Camera, CameraOff, Plus, Search } from 'lucide-react';
import type { AppLanguage, DoctorRecord } from '../../../types';
import { formatCurrency } from '../../../utils/formatters';
import { useBarcodeScanner } from '../hooks/useBarcodeScanner';
import { tBill } from '../i18n';
import type { BillingMode, CatalogItemRecord, StockBatchRecord } from '../types';
import { formatPaisaCurrency } from '../utils/billingFormatters';

interface PosSearchBarProps {
  language: AppLanguage;
  mode: BillingMode;
  catalogItems: ReadonlyArray<CatalogItemRecord>;
  batches: ReadonlyArray<StockBatchRecord>;
  doctors: ReadonlyArray<DoctorRecord>;
  onChangeMode: (m: BillingMode) => void;
  onAddItem: (item: CatalogItemRecord) => void;
  onAddDoctor: (doc: DoctorRecord) => void;
  onOpenNewCatalog: () => void;
}

export const PosSearchBar: React.FC<PosSearchBarProps> = ({
  language,
  mode,
  catalogItems,
  batches,
  doctors,
  onChangeMode,
  onAddItem,
  onAddDoctor,
  onOpenNewCatalog,
}) => {
  const [queryText, setQueryText] = useState('');

  const { videoRef, isScanning, scanError, startScan, stopScan } = useBarcodeScanner((code) => {
    const exact = catalogItems.find(
      (it) => it.barcode.toLowerCase() === code.toLowerCase()
    );
    if (exact) {
      onAddItem(exact);
      setQueryText('');
    } else {
      setQueryText(code);
    }
  });

  const matchedItems = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    const pool = catalogItems.filter((it) =>
      mode === 'diagnostic'
        ? it.category === 'diagnostic_test' || q.length > 0
        : it.category !== 'diagnostic_test' || q.length > 0
    );
    if (!q) return pool.slice(0, 6);
    return pool
      .filter(
        (it) =>
          it.name.toLowerCase().includes(q) ||
          it.genericName.toLowerCase().includes(q) ||
          it.barcode.toLowerCase() === q ||
          it.barcode.toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [catalogItems, mode, queryText]);

  const matchedDoctors = useMemo(() => {
    if (mode !== 'diagnostic') return [];
    const q = queryText.trim().toLowerCase();
    if (!q) return doctors.slice(0, 3);
    return doctors
      .filter(
        (d) =>
          d.name.toLowerCase().includes(q) ||
          d.speciality.toLowerCase().includes(q) ||
          d.bmdcNumber.toLowerCase().includes(q)
      )
      .slice(0, 4);
  }, [doctors, mode, queryText]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    if (matchedItems.length > 0) {
      onAddItem(matchedItems[0]);
      setQueryText('');
    } else if (matchedDoctors.length > 0) {
      onAddDoctor(matchedDoctors[0]);
      setQueryText('');
    }
  };

  return (
    <div className="app-card p-4 space-y-3">
      {/* Mode Switcher */}
      <div className="grid grid-cols-3 gap-1.5">
        {(['diagnostic', 'retail', 'wholesale'] as BillingMode[]).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => onChangeMode(m)}
            className={`min-h-11 px-2 rounded-[10px] border text-xs font-bold transition-colors cursor-pointer ${
              mode === m
                ? 'border-app-accent bg-app-accent-soft text-app-accent'
                : 'border-app-border bg-app-bg text-app-muted hover:text-app-text'
            }`}
          >
            {tBill(
              language,
              m === 'retail'
                ? 'modeRetail'
                : m === 'wholesale'
                ? 'modeWholesale'
                : 'modeDiagnostic'
            )}
          </button>
        ))}
      </div>

      {/* Top Search + Camera Scan + Add Item */}
      <div className="flex flex-wrap sm:flex-nowrap gap-2">
        <div className="relative flex-1 min-w-[180px]">
          <Search className="w-4 h-4 text-app-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={tBill(language, 'searchItemPlaceholder')}
            className="w-full min-h-12 pl-9 pr-3 rounded-[12px] border border-app-border bg-app-bg text-sm text-app-text focus:outline-none focus:ring-2 focus:ring-app-accent"
          />
        </div>
        <button
          type="button"
          onClick={isScanning ? stopScan : () => void startScan()}
          className="min-h-12 px-3 rounded-[12px] border border-app-border bg-app-bg hover:bg-app-subtle text-xs font-semibold text-app-text inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
        >
          {isScanning ? <CameraOff className="w-4 h-4 text-app-danger" /> : <Camera className="w-4 h-4 text-app-accent" />}
          <span>{isScanning ? tBill(language, 'stopScanBtn') : tBill(language, 'scanBarcodeBtn')}</span>
        </button>
        <button
          type="button"
          onClick={onOpenNewCatalog}
          className="min-h-12 px-3 rounded-[12px] border border-app-border bg-app-bg hover:bg-app-subtle text-xs font-semibold text-app-accent inline-flex items-center gap-1 shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{tBill(language, 'addCustomCatalogBtn')}</span>
        </button>
      </div>

      {scanError && (
        <p className="text-xs font-semibold text-app-warning">
          {tBill(language, 'scannerCameraError')}
        </p>
      )}

      {isScanning && (
        <div className="rounded-[12px] overflow-hidden border border-app-accent bg-black max-h-48">
          <video ref={videoRef} className="w-full h-44 object-cover" muted playsInline />
        </div>
      )}

      {/* Quick Tap Catalog Matches */}
      {(matchedItems.length > 0 || matchedDoctors.length > 0) && (
        <div className="flex flex-wrap gap-1.5 pt-1">
          {matchedItems.map((it) => {
            const avail = batches
              .filter((b) => b.itemId === it.id && !b.isDeleted && b.qtyRemaining > 0)
              .reduce((sum, b) => sum + b.qtyRemaining, 0);
            const price =
              mode === 'wholesale' ? it.wholesalePricePaisa : it.retailPricePaisa;

            return (
              <button
                key={it.id}
                type="button"
                onClick={() => {
                  onAddItem(it);
                  setQueryText('');
                }}
                className="min-h-11 px-3 py-1.5 rounded-[10px] border border-app-border bg-app-bg hover:border-app-accent text-left text-xs flex items-center gap-2 cursor-pointer"
              >
                <span className="font-semibold text-app-text">{it.name}</span>
                <span className="font-mono font-bold text-app-accent">
                  {formatPaisaCurrency(price, language)}
                </span>
                {it.trackStock && (
                  <span className={`font-mono ${avail > 0 ? 'text-app-muted' : 'text-app-danger font-bold'}`}>
                    ({avail})
                  </span>
                )}
              </button>
            );
          })}
          {matchedDoctors.map((docItem) => (
            <button
              key={docItem.id}
              type="button"
              onClick={() => {
                onAddDoctor(docItem);
                setQueryText('');
              }}
              className="min-h-11 px-3 py-1.5 rounded-[10px] border border-app-border bg-app-bg hover:border-app-accent text-left text-xs flex items-center gap-2 cursor-pointer"
            >
              <span className="font-semibold text-app-text">{docItem.name}</span>
              <span className="font-mono font-bold text-app-accent">
                {formatCurrency(docItem.fee, language)}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

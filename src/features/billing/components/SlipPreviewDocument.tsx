import React from 'react';
import { QRCodeSVG } from 'qrcode.react';
import type { AppLanguage, CenterSettings } from '../../../types';
import { formatDateDDMMYYYY, formatTime12Hour } from '../../../utils/formatters';
import { tBill } from '../i18n';
import type { FullInvoiceRecord, PrintFormat } from '../types';
import { formatPaisaCurrency, formatPhoneWith880 } from '../utils/billingFormatters';

interface SlipPreviewDocumentProps {
  language: AppLanguage;
  invoice: FullInvoiceRecord;
  settings: CenterSettings;
  format: PrintFormat;
  showQr: boolean;
  isPrintTarget?: boolean;
}

export const SlipPreviewDocument: React.FC<SlipPreviewDocumentProps> = ({
  language,
  invoice,
  settings,
  format,
  showQr,
  isPrintTarget = false,
}) => {
  const isThermal = format === '58mm';
  const widthClass =
    format === '58mm'
      ? 'w-[58mm] slip-58mm text-[11px] p-3'
      : format === 'a5'
      ? 'w-full max-w-[148mm] slip-a5 text-xs p-5'
      : 'w-full max-w-[210mm] slip-a4 text-sm p-6';

  const qrPayload = `SONALI|${invoice.invoiceNumber}|${invoice.grandTotalPaisa}|DUE:${invoice.duePaisa}`;

  return (
    <div
      className={`${
        isPrintTarget ? 'print-only-slip' : ''
      } bg-white text-black border border-dashed border-neutral-400 print:border-0 mx-auto space-y-2.5 ${widthClass}`}
      style={{ fontFamily: "'Noto Sans Bengali', sans-serif" }}
    >
      {/* Header */}
      <div className="text-center border-b border-dashed border-neutral-400 pb-2 space-y-0.5">
        <p className={`font-bold ${isThermal ? 'text-sm' : 'text-lg'}`}>
          {settings.centerName}
        </p>
        <p className="text-[11px] leading-snug">{settings.address}</p>
        {settings.helplinePhone && (
          <p className="text-[11px] font-mono">
            {formatPhoneWith880(settings.helplinePhone)}
          </p>
        )}
      </div>

      {/* Meta */}
      <div className="space-y-0.5 text-[11px] border-b border-dashed border-neutral-400 pb-2">
        <div className="flex justify-between gap-2">
          <span className="font-bold">
            {invoice.invoiceNumber}
            {invoice.isAdvancePayment ? ` [${tBill(language, 'advanceBadge')}]` : ''}
          </span>
          <span className="font-mono">
            {formatDateDDMMYYYY(invoice.createdDate, language)} ·{' '}
            {formatTime12Hour(invoice.createdAtIso, language)}
          </span>
        </div>
        <div className="flex justify-between gap-2">
          <span>
            {invoice.customerName} ({invoice.patientCode})
          </span>
          {invoice.customerPhone && (
            <span className="font-mono">{formatPhoneWith880(invoice.customerPhone)}</span>
          )}
        </div>
        {invoice.visitDate && (
          <div className="flex justify-between gap-2 font-mono font-semibold">
            <span>{tBill(language, 'visitDateLabel')}:</span>
            <span>{formatDateDDMMYYYY(invoice.visitDate, language)}</span>
          </div>
        )}
        {invoice.visitDate && invoice.visitDate > invoice.createdDate && invoice.duePaisa > 0 && (
          <p className="text-[10px] font-bold pt-0.5">
            {tBill(language, 'paymentDueOnPrefix')} {formatDateDDMMYYYY(invoice.visitDate, language)}
          </p>
        )}
      </div>

      {/* Line Items */}
      <div className="border-b border-dashed border-neutral-400 pb-2">
        {isThermal ? (
          <div className="space-y-1.5">
            {invoice.items.map((item) => {
              const activeQty = Math.max(0, item.qty - item.returnedQty);
              return (
                <div key={item.lineId} className="text-[11px] leading-tight">
                  <div className="flex justify-between gap-1 font-semibold">
                    <span className="truncate">{item.name}</span>
                    <span className="font-mono shrink-0">
                      {formatPaisaCurrency(item.lineNetPaisa, language)}
                    </span>
                  </div>
                  <div className="flex justify-between text-[10px] text-neutral-700 font-mono">
                    <span>
                      {activeQty} x {formatPaisaCurrency(item.unitPricePaisa, language)}
                      {item.batchNumber ? ` (${item.batchNumber})` : ''}
                    </span>
                    {item.lineDiscountPaisa > 0 && (
                      <span>-{formatPaisaCurrency(item.lineDiscountPaisa, language)}</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-neutral-400 text-[11px]">
                <th className="py-1 font-bold">{tBill(language, 'itemNameLabel')}</th>
                <th className="py-1 font-bold text-right">{tBill(language, 'qtyLabel')}</th>
                <th className="py-1 font-bold text-right">{tBill(language, 'unitPriceLabel')}</th>
                <th className="py-1 font-bold text-right">{tBill(language, 'subtotalLabel')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200">
              {invoice.items.map((item) => {
                const activeQty = Math.max(0, item.qty - item.returnedQty);
                return (
                  <tr key={item.lineId}>
                    <td className="py-1.5">
                      <span className="font-semibold">{item.name}</span>
                      {item.batchNumber && (
                        <span className="block text-[10px] text-neutral-600 font-mono">
                          {item.batchNumber}
                        </span>
                      )}
                    </td>
                    <td className="py-1.5 text-right font-mono">{activeQty}</td>
                    <td className="py-1.5 text-right font-mono">
                      {formatPaisaCurrency(item.unitPricePaisa, language)}
                    </td>
                    <td className="py-1.5 text-right font-mono font-semibold">
                      {formatPaisaCurrency(item.lineNetPaisa, language)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Totals */}
      <div className="space-y-0.5 text-[11px] font-mono">
        <div className="flex justify-between">
          <span>{tBill(language, 'subtotalLabel')}</span>
          <span>{formatPaisaCurrency(invoice.subtotalPaisa, language)}</span>
        </div>
        {invoice.totalDiscountPaisa > 0 && (
          <div className="flex justify-between">
            <span>{tBill(language, 'totalDiscountLabel')}</span>
            <span>-{formatPaisaCurrency(invoice.totalDiscountPaisa, language)}</span>
          </div>
        )}
        {invoice.vatPaisa > 0 && (
          <div className="flex justify-between">
            <span>{tBill(language, 'vatAmountLabel')}</span>
            <span>{formatPaisaCurrency(invoice.vatPaisa, language)}</span>
          </div>
        )}
        <div className="flex justify-between font-bold text-sm border-t border-neutral-400 pt-1">
          <span>{tBill(language, 'grandTotalLabel')}</span>
          <span>{formatPaisaCurrency(invoice.grandTotalPaisa, language)}</span>
        </div>
        <div className="flex justify-between">
          <span>{tBill(language, 'paidTotalLabel')}</span>
          <span>{formatPaisaCurrency(invoice.paidPaisa, language)}</span>
        </div>
        {invoice.duePaisa > 0 && (
          <div className="flex justify-between font-bold">
            <span>{tBill(language, 'dueTotalLabel')}</span>
            <span>{formatPaisaCurrency(invoice.duePaisa, language)}</span>
          </div>
        )}
        {invoice.changePaisa > 0 && (
          <div className="flex justify-between">
            <span>{tBill(language, 'changeTotalLabel')}</span>
            <span>{formatPaisaCurrency(invoice.changePaisa, language)}</span>
          </div>
        )}
      </div>

      {showQr && (
        <div className="flex flex-col items-center pt-1.5 border-t border-dashed border-neutral-400">
          <QRCodeSVG value={qrPayload} size={isThermal ? 72 : 92} bgColor="#FFFFFF" fgColor="#000000" />
        </div>
      )}

      {invoice.notes && (
        <p className="text-[10px] text-center border-t border-dashed border-neutral-300 pt-1">
          {invoice.notes}
        </p>
      )}
    </div>
  );
};

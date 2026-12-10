import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Copy, MessageCircle, Printer, QrCode, Smartphone, X } from 'lucide-react';
import type { AppLanguage, CenterSettings } from '../../../types';
import { tBill } from '../i18n';
import type { FullInvoiceRecord, PrintFormat } from '../types';
import {
  buildInvoiceShareText,
  buildSmsShareUrl,
  buildWhatsAppShareUrl,
} from '../utils/billingFormatters';
import { SlipPreviewDocument } from './SlipPreviewDocument';

interface PrintShareModalProps {
  language: AppLanguage;
  invoice: FullInvoiceRecord | null;
  settings: CenterSettings;
  onClose: () => void;
}

export const PrintShareModal: React.FC<PrintShareModalProps> = ({
  language,
  invoice,
  settings,
  onClose,
}) => {
  const [format, setFormat] = useState<PrintFormat>('58mm');
  const [showQr, setShowQr] = useState(true);
  const [copied, setCopied] = useState(false);

  if (!invoice) return null;

  const shareText = buildInvoiceShareText(invoice, settings, language);
  const waHref = buildWhatsAppShareUrl(invoice.customerPhone, shareText);
  const smsHref = buildSmsShareUrl(invoice.customerPhone, shareText);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 overflow-y-auto print:static print:inset-auto print:block print:bg-white print:p-0">
      <div className="w-full max-w-2xl app-card p-5 space-y-4 app-float print:border-0 print:p-0 print:bg-white print:shadow-none print:max-w-none">
        <div className="no-print flex items-center justify-between gap-2">
          <h3 className="text-base font-bold text-app-text">
            {invoice.invoiceNumber}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="min-h-11 min-w-11 rounded-[10px] flex items-center justify-center text-app-muted hover:bg-app-subtle cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Format Switcher + QR Toggle */}
        <div className="no-print flex flex-wrap items-center justify-between gap-2">
          <div className="grid grid-cols-3 gap-1.5 flex-1 min-w-[200px]">
            {(['58mm', 'a5', 'a4'] as PrintFormat[]).map((fmt) => (
              <button
                key={fmt}
                type="button"
                onClick={() => setFormat(fmt)}
                className={`min-h-11 rounded-[10px] border text-xs font-bold cursor-pointer ${
                  format === fmt
                    ? 'border-app-accent bg-app-accent-soft text-app-accent'
                    : 'border-app-border bg-app-bg text-app-muted'
                }`}
              >
                {tBill(
                  language,
                  fmt === '58mm'
                    ? 'printFormat58'
                    : fmt === 'a5'
                    ? 'printFormatA5'
                    : 'printFormatA4'
                )}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setShowQr((prev) => !prev)}
            className={`min-h-11 px-3 rounded-[10px] border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
              showQr
                ? 'border-app-accent bg-app-accent-soft text-app-accent'
                : 'border-app-border bg-app-bg text-app-muted'
            }`}
          >
            <QrCode className="w-4 h-4" />
            <span>{tBill(language, 'toggleQrBtn')}</span>
          </button>
        </div>

        <div className="bg-app-subtle rounded-[12px] p-4 max-h-[55vh] overflow-y-auto print:p-0 print:bg-white print:max-h-none print:overflow-visible">
          <SlipPreviewDocument
            language={language}
            invoice={invoice}
            settings={settings}
            format={format}
            showQr={showQr}
            isPrintTarget
          />
        </div>

        {/* Print & WhatsApp/SMS Share Actions */}
        <div className="no-print grid grid-cols-2 sm:grid-cols-4 gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="min-h-12 px-3 rounded-[12px] bg-app-accent text-app-on-accent text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>{tBill(language, 'printBtn')}</span>
          </button>

          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-12 px-3 rounded-[12px] border border-app-border bg-app-bg hover:bg-app-subtle text-app-text text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5"
          >
            <MessageCircle className="w-4 h-4 text-app-accent" />
            <span>{tBill(language, 'shareWhatsappBtn')}</span>
          </a>

          <a
            href={smsHref}
            className="min-h-12 px-3 rounded-[12px] border border-app-border bg-app-bg hover:bg-app-subtle text-app-text text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5"
          >
            <Smartphone className="w-4 h-4 text-app-accent" />
            <span>{tBill(language, 'shareSmsBtn')}</span>
          </a>

          <button
            type="button"
            onClick={() => {
              void handleCopy();
            }}
            className="min-h-12 px-3 rounded-[12px] border border-app-border bg-app-bg hover:bg-app-subtle text-app-text text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4 text-app-success" /> : <Copy className="w-4 h-4 text-app-muted" />}
            <span>{copied ? tBill(language, 'copiedNotice') : tBill(language, 'copyShareBtn')}</span>
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};

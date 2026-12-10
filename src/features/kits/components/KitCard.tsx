import React from 'react';
import { Edit3, MessageCircle, Send } from 'lucide-react';
import type { AppLanguage, UserRole } from '../../../types';
import { formatDateDDMMYYYY, formatGroupedNumber } from '../../../utils/formatters';
import { buildSmsUrl, buildWhatsAppUrl } from '../../messages/utils/messageLinks';
import { logMessageSend } from '../../messages/services/messageService';
import { tKits } from '../i18n';
import type { LabKitRecord } from '../types';
import { buildSupplierReorderText, classifyKitExpiry, isKitLowStock } from '../utils/kitAlertMath';

interface KitCardProps {
  language: AppLanguage;
  kit: LabKitRecord;
  todayIso: string;
  centerName: string;
  actorRole: UserRole;
  canModify: boolean;
  onStockMove: (kit: LabKitRecord, type: 'in' | 'out') => void;
  onEdit: (kit: LabKitRecord) => void;
  onToast: (msg: string) => void;
}

export const KitCard: React.FC<KitCardProps> = ({
  language, kit, todayIso, centerName, actorRole, canModify, onStockMove, onEdit, onToast,
}) => {
  const low = isKitLowStock(kit);
  const expWindow = classifyKitExpiry(kit.expiryDate, todayIso);
  const reorderText = buildSupplierReorderText({ language, centerName, kit });
  const waUrl = buildWhatsAppUrl(kit.supplierPhone, reorderText);
  const smsUrl = buildSmsUrl(kit.supplierPhone, reorderText);

  const expLabel =
    expWindow === 'expired'
      ? tKits(language, 'expiredTag')
      : expWindow === 'd30'
      ? tKits(language, 'exp30Tag')
      : expWindow === 'd60'
      ? tKits(language, 'exp60Tag')
      : expWindow === 'd90'
      ? tKits(language, 'exp90Tag')
      : '';

  const expColor =
    expWindow === 'expired' || expWindow === 'd30'
      ? 'text-app-danger'
      : expWindow === 'd60' || expWindow === 'd90'
      ? 'text-app-warning'
      : 'text-app-muted';

  const handleReorderTap = (channel: 'whatsapp' | 'sms') => {
    void logMessageSend({
      channel,
      templateKey: 'reorder',
      patientName: kit.supplierName || kit.name,
      phone: kit.supplierPhone,
      messagePreview: reorderText,
      refType: 'reorder',
      refId: kit.id,
      actorRole,
    }).then((res) => {
      onToast(res.queuedOffline ? tKits(language, 'offlineQueuedToast') : `${tKits(language, 'reorderBtn')} ✓`);
    });
  };

  return (
    <div className="app-card p-3.5 space-y-2.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-bold text-app-text truncate">{kit.name}</p>
          <p className="text-xs text-app-muted truncate">
            {kit.supplierName || '-'} · <span className="font-mono">{kit.supplierPhone || '-'}</span>
          </p>
        </div>
        <div className="text-right shrink-0">
          <p className={`text-base font-bold font-mono tabular-nums ${low ? 'text-app-danger' : 'text-app-text'}`}>
            {formatGroupedNumber(kit.stock, language)} {kit.unit}
          </p>
          <p className="text-[11px] font-mono text-app-muted">
            {tKits(language, 'minLabelShort')}: {formatGroupedNumber(kit.minLevel, language)}
            {low ? ` · ${tKits(language, 'lowTag')}` : ''}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs border-t border-app-border pt-2">
        <span className={`font-mono font-semibold ${expColor}`}>
          {tKits(language, 'expiryLabelShort')}: {formatDateDDMMYYYY(kit.expiryDate, language)}
          {expLabel ? ` · ${expLabel}` : ''}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {canModify && (
          <>
            <button type="button" onClick={() => onStockMove(kit, 'in')}
              className="min-h-11 px-3 rounded-[10px] bg-app-accent text-app-on-accent text-xs font-bold whitespace-nowrap cursor-pointer">
              {tKits(language, 'stockInBtn')}
            </button>
            <button type="button" onClick={() => onStockMove(kit, 'out')}
              className="min-h-11 px-3 rounded-[10px] border border-app-border bg-app-bg text-app-text text-xs font-bold whitespace-nowrap cursor-pointer">
              {tKits(language, 'stockOutBtn')}
            </button>
            <button type="button" onClick={() => onEdit(kit)} aria-label={tKits(language, 'editBtn')}
              className="min-h-11 min-w-11 rounded-[10px] border border-app-border bg-app-bg text-app-muted hover:text-app-text flex items-center justify-center cursor-pointer">
              <Edit3 className="w-4 h-4" />
            </button>
          </>
        )}

        {waUrl && smsUrl ? (
          <div className="ml-auto flex items-center gap-1.5">
            <a href={waUrl} target="_blank" rel="noopener noreferrer" onClick={() => handleReorderTap('whatsapp')}
              className="min-h-11 px-3 rounded-[10px] border border-app-accent/40 bg-app-accent-soft text-app-accent text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap">
              <MessageCircle className="w-3.5 h-3.5" />
              <span>{tKits(language, 'reorderBtn')} WA</span>
            </a>
            <a href={smsUrl} onClick={() => handleReorderTap('sms')}
              className="min-h-11 px-2.5 rounded-[10px] border border-app-border bg-app-bg text-app-text text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap">
              <Send className="w-3.5 h-3.5" />
              <span>SMS</span>
            </a>
          </div>
        ) : (
          <span className="ml-auto text-[11px] text-app-muted">{tKits(language, 'noSupplierPhoneHint')}</span>
        )}
      </div>
    </div>
  );
};

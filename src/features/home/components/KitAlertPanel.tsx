import React from 'react';
import { MessageCircle, MessageSquare } from 'lucide-react';
import type { AppLanguage, UserRole } from '../../../types';
import { formatDateDDMMYYYY, formatGroupedNumber, getTodayIsoDate } from '../../../utils/formatters';
import { tKits } from '../../kits/i18n';
import type { LabKitRecord } from '../../kits/types';
import {
  buildSupplierReorderText,
  classifyKitExpiry,
  isKitExpiringWithin,
  isKitLowStock,
} from '../../kits/utils/kitAlertMath';
import { logMessageSend } from '../../messages/services/messageService';
import { buildSmsUrl, buildWhatsAppUrl } from '../../messages/utils/messageLinks';
import { tHome } from '../i18n';
import type { HomeNavigateOptions } from '../types';

export function getHomeKitAlertSummary(labKits: ReadonlyArray<LabKitRecord>, todayIso = getTodayIsoDate()) {
  const active = labKits.filter((k) => !k.isDeleted);
  const lowKits = active.filter(isKitLowStock).sort((a, b) => a.stock - b.stock);
  const expiringKits = active
    .filter((k) => isKitExpiringWithin(k.expiryDate, todayIso, 90))
    .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate));
  return { lowKits, expiringKits };
}

interface KitAlertPanelProps {
  language: AppLanguage;
  mode: 'kit_low' | 'kit_expiring';
  labKits: ReadonlyArray<LabKitRecord>;
  centerName: string;
  actorRole: UserRole;
  canOpenStock: boolean;
  onNavigate: (opts: HomeNavigateOptions) => void;
  onClose: () => void;
}

export const KitAlertPanel: React.FC<KitAlertPanelProps> = ({
  language, mode, labKits, centerName, actorRole, canOpenStock, onNavigate, onClose,
}) => {
  const todayIso = getTodayIsoDate();
  const { lowKits, expiringKits } = getHomeKitAlertSummary(labKits, todayIso);
  const rows = mode === 'kit_low' ? lowKits : expiringKits;

  if (rows.length === 0) {
    return (
      <p className="py-6 text-center text-sm text-app-muted">
        {tHome(language, 'alertEmptyForFilter')}
      </p>
    );
  }

  return (
    <div className="space-y-2">
      {rows.map((kit) => {
        const expWin = classifyKitExpiry(kit.expiryDate, todayIso);
        const expTag =
          expWin === 'expired'
            ? tKits(language, 'expiredTag')
            : expWin === 'd30'
            ? tKits(language, 'exp30Tag')
            : expWin === 'd60'
            ? tKits(language, 'exp60Tag')
            : expWin === 'd90'
            ? tKits(language, 'exp90Tag')
            : null;
        const reorderText = buildSupplierReorderText({ language, centerName, kit });
        const waUrl = buildWhatsAppUrl(kit.supplierPhone, reorderText);
        const smsUrl = buildSmsUrl(kit.supplierPhone, reorderText);

        const handleLog = (channel: 'whatsapp' | 'sms') => {
          void logMessageSend({
            channel,
            templateKey: 'reorder',
            patientName: kit.supplierName || kit.name,
            phone: kit.supplierPhone,
            messagePreview: reorderText,
            refType: 'reorder',
            refId: kit.id,
            actorRole,
          }).catch(() => {});
        };

        return (
          <div
            key={kit.id}
            className="p-3 rounded-[12px] border border-app-border bg-app-bg flex flex-wrap items-center justify-between gap-2"
          >
            <div className="min-w-0">
              <p className="text-sm font-bold text-app-text truncate">{kit.name}</p>
              <p className="text-xs font-mono text-app-muted">
                {formatGroupedNumber(kit.stock, language)} {kit.unit} · {formatDateDDMMYYYY(kit.expiryDate, language)}
                {expTag ? ` (${expTag})` : ''}
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {waUrl && (
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => handleLog('whatsapp')}
                  className="min-h-11 px-2.5 rounded-[10px] bg-app-success-soft text-app-success text-xs font-bold inline-flex items-center gap-1"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>{tKits(language, 'whatsappBtn')}</span>
                </a>
              )}
              {smsUrl && (
                <a
                  href={smsUrl}
                  onClick={() => handleLog('sms')}
                  className="min-h-11 px-2.5 rounded-[10px] bg-app-accent-soft text-app-accent text-xs font-bold inline-flex items-center gap-1"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>{tKits(language, 'smsBtn')}</span>
                </a>
              )}
              {!waUrl && canOpenStock && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onNavigate({ route: 'stock' });
                  }}
                  className="min-h-11 px-3 rounded-[10px] bg-app-accent text-app-on-accent text-xs font-bold cursor-pointer"
                >
                  {tHome(language, 'alertOpenStock')}
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};

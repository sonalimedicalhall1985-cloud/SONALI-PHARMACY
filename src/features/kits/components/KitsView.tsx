import React, { useEffect, useMemo, useState } from 'react';
import { Package, Plus, RefreshCw, Search } from 'lucide-react';
import { useOnlineStatus } from '../../../hooks/useOnlineStatus';
import type { AppLanguage, UserRole } from '../../../types';
import { formatDateDDMMYYYY, formatTime12Hour, getTodayIsoDate } from '../../../utils/formatters';
import { tKits } from '../i18n';
import { loadOfflineKitQueue } from '../services/kitOfflineQueue';
import { subscribeKitMovements } from '../services/kitListeners';
import { flushOfflineKitQueue } from '../services/kitService';
import type { KitMovementRecord, LabKitRecord } from '../types';
import { isKitExpiringWithin, isKitLowStock } from '../utils/kitAlertMath';
import { KitCard } from './KitCard';
import { KitModal } from './KitModal';
import { KitMovementModal } from './KitMovementModal';

type KitFilterTab = 'all' | 'low' | 'd30' | 'd60' | 'd90' | 'history';

interface KitsViewProps {
  language: AppLanguage;
  actualRole: UserRole;
  effectiveRole: UserRole;
  centerName: string;
  kits: ReadonlyArray<LabKitRecord>;
}

export const KitsView: React.FC<KitsViewProps> = ({
  language, actualRole, effectiveRole, centerName, kits,
}) => {
  const isOnline = useOnlineStatus();
  const todayIso = getTodayIsoDate();
  const canModify = actualRole === 'owner' || actualRole === 'lab';
  const [filter, setFilter] = useState<KitFilterTab>('all');
  const [search, setSearch] = useState('');
  const [movements, setMovements] = useState<KitMovementRecord[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingKit, setEditingKit] = useState<LabKitRecord | null>(null);
  const [moveTarget, setMoveTarget] = useState<{ kit: LabKitRecord; type: 'in' | 'out' } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [pendingCount, setPendingCount] = useState(() => loadOfflineKitQueue().length);

  useEffect(() => subscribeKitMovements(effectiveRole === 'owner' || effectiveRole === 'lab', setMovements), [effectiveRole]);

  useEffect(() => {
    if (isOnline && loadOfflineKitQueue().length > 0 && canModify) {
      void flushOfflineKitQueue(actualRole).then(() => setPendingCount(loadOfflineKitQueue().length));
    }
  }, [isOnline, canModify, actualRole]);

  const counts = useMemo(() => ({
    all: kits.length,
    low: kits.filter(isKitLowStock).length,
    d30: kits.filter((k) => isKitExpiringWithin(k.expiryDate, todayIso, 30)).length,
    d60: kits.filter((k) => isKitExpiringWithin(k.expiryDate, todayIso, 60)).length,
    d90: kits.filter((k) => isKitExpiringWithin(k.expiryDate, todayIso, 90)).length,
  }), [kits, todayIso]);

  const filteredKits = useMemo(() => {
    const q = search.trim().toLowerCase();
    return kits.filter((k) => {
      if (filter === 'low' && !isKitLowStock(k)) return false;
      if (filter === 'd30' && !isKitExpiringWithin(k.expiryDate, todayIso, 30)) return false;
      if (filter === 'd60' && !isKitExpiringWithin(k.expiryDate, todayIso, 60)) return false;
      if (filter === 'd90' && !isKitExpiringWithin(k.expiryDate, todayIso, 90)) return false;
      if (!q) return true;
      return k.name.toLowerCase().includes(q) || k.supplierName.toLowerCase().includes(q);
    });
  }, [kits, filter, search, todayIso]);

  const tabs: Array<{ id: KitFilterTab; label: string; badge?: number }> = [
    { id: 'all', label: tKits(language, 'filterAll'), badge: counts.all },
    { id: 'low', label: tKits(language, 'filterLow'), badge: counts.low },
    { id: 'd30', label: tKits(language, 'filter30d'), badge: counts.d30 },
    { id: 'd60', label: tKits(language, 'filter60d'), badge: counts.d60 },
    { id: 'd90', label: tKits(language, 'filter90d'), badge: counts.d90 },
    { id: 'history', label: tKits(language, 'filterHistory') },
  ];

  return (
    <div className="space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-lg sm:text-xl font-bold text-app-text">{tKits(language, 'kitsTitle')}</h1>
          <p className="text-xs text-app-muted">{tKits(language, 'kitsSubtitle')}</p>
        </div>
        <div className="flex items-center gap-2">
          {pendingCount > 0 && (
            <button type="button" onClick={() => void flushOfflineKitQueue(actualRole).then(() => setPendingCount(loadOfflineKitQueue().length))}
              className="min-h-11 px-3 rounded-[10px] border border-app-warning/40 bg-app-warning-soft text-app-warning text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer">
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{tKits(language, 'pendingSyncLabel')} ({pendingCount})</span>
            </button>
          )}
          {canModify && (
            <button type="button" onClick={() => { setEditingKit(null); setModalOpen(true); }}
              className="min-h-11 px-3.5 rounded-[10px] bg-app-accent text-app-on-accent text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer">
              <Plus className="w-4 h-4" />
              <span>{tKits(language, 'addKitBtn')}</span>
            </button>
          )}
        </div>
      </div>

      {toast && <p role="status" className="text-xs font-semibold text-app-success">{toast}</p>}

      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
        {tabs.map((tab) => (
          <button key={tab.id} type="button" onClick={() => setFilter(tab.id)}
            className={`min-h-11 px-3 rounded-[10px] text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer ${
              filter === tab.id ? 'bg-app-accent text-app-on-accent' : 'bg-app-card border border-app-border text-app-muted hover:text-app-text'
            }`}>
            {tab.label}{typeof tab.badge === 'number' ? ` (${tab.badge})` : ''}
          </button>
        ))}
      </div>

      {filter !== 'history' && (
        <div className="relative">
          <Search className="w-4 h-4 text-app-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input type="search" value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder={tKits(language, 'searchKitsPlaceholder')}
            className="w-full min-h-11 pl-9 pr-3 rounded-[10px] border border-app-border bg-app-card text-sm text-app-text" />
        </div>
      )}

      {filter === 'history' ? (
        movements.length === 0 ? (
          <div className="app-card p-6 text-center text-sm text-app-muted">{tKits(language, 'movementsEmpty')}</div>
        ) : (
          <div className="app-card divide-y divide-app-border">
            {movements.map((m) => (
              <div key={m.id} className="p-3.5 flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <p className="font-bold text-app-text truncate">{m.kitName} · {tKits(language, `moveType_${m.type}` as const)}</p>
                  <p className="text-app-muted truncate">{m.note}{m.shortfallQty > 0 ? ` · ${tKits(language, 'shortfallNote')}: ${m.shortfallQty}` : ''}</p>
                </div>
                <div className="text-right shrink-0 font-mono">
                  <p className={m.qtyChange >= 0 ? 'font-bold text-app-success' : 'font-bold text-app-warning'}>
                    {m.qtyChange >= 0 ? `+${m.qtyChange}` : m.qtyChange} → {m.stockAfter}
                  </p>
                  <p className="text-app-muted">{formatDateDDMMYYYY(m.createdAtIso, language)} {formatTime12Hour(m.createdAtIso, language)}</p>
                </div>
              </div>
            ))}
          </div>
        )
      ) : filteredKits.length === 0 ? (
        <div className="app-card p-8 text-center space-y-3">
          <div className="w-11 h-11 rounded-[12px] bg-app-accent-soft text-app-accent mx-auto flex items-center justify-center"><Package className="w-5 h-5" /></div>
          <p className="text-sm text-app-muted">{tKits(language, 'kitsEmpty')}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filteredKits.map((kit) => (
            <KitCard key={kit.id} language={language} kit={kit} todayIso={todayIso} centerName={centerName}
              actorRole={actualRole} canModify={canModify}
              onStockMove={(k, type) => setMoveTarget({ kit: k, type })}
              onEdit={(k) => { setEditingKit(k); setModalOpen(true); }}
              onToast={(msg) => setToast(msg)} />
          ))}
        </div>
      )}

      <KitModal language={language} open={modalOpen} editingKit={editingKit} actorRole={actualRole} onClose={() => setModalOpen(false)} />
      <KitMovementModal language={language} kit={moveTarget?.kit ?? null} moveType={moveTarget?.type ?? 'in'} actorRole={actualRole}
        onDone={(msg) => { setPendingCount(loadOfflineKitQueue().length); setToast(msg); }}
        onClose={() => setMoveTarget(null)} />
    </div>
  );
};

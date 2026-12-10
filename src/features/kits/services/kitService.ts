import {
  auth,
  db,
  doc,
  handleFirestoreError,
  OperationType,
  runTransaction,
  serverTimestamp,
  updateDoc,
} from '../../../firebase';
import type { UserRole } from '../../../types';
import { normalizeEmail } from '../../../utils/roles';
import type { LabKitRecord, OfflineKitMovePayload } from '../types';
import {
  enqueueOfflineKitMove,
  loadOfflineKitQueue,
  removeOfflineKitMove,
} from './kitOfflineQueue';

function makeKitDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`;
}

export async function saveLabKit(params: {
  existingKit?: LabKitRecord | null;
  name: string;
  unit: string;
  stock: number;
  minLevel: number;
  expiryDate: string;
  supplierName: string;
  supplierPhone: string;
  actorRole: UserRole;
}): Promise<string> {
  const user = auth.currentUser;
  const actorEmail = normalizeEmail(user?.email);
  if (!user || !actorEmail) throw new Error('Authentication required');

  const nowIso = new Date().toISOString();
  const cleanName = params.name.trim().slice(0, 120);
  const cleanUnit = params.unit.trim().slice(0, 24) || 'pcs';
  const cleanStock = Math.max(0, Math.round(params.stock));
  const cleanMin = Math.max(0, Math.round(params.minLevel));
  const cleanExpiry = params.expiryDate.trim().slice(0, 10);
  const cleanSupName = params.supplierName.trim().slice(0, 120);
  const cleanSupPhone = params.supplierPhone.trim().slice(0, 20);

  if (params.existingKit) {
    const kitRef = doc(db, 'labKits', params.existingKit.id);
    try {
      await updateDoc(kitRef, {
        name: cleanName,
        unit: cleanUnit,
        minLevel: cleanMin,
        expiryDate: cleanExpiry,
        supplierName: cleanSupName,
        supplierPhone: cleanSupPhone,
        updatedAt: serverTimestamp(),
      });
      return params.existingKit.id;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `labKits/${params.existingKit.id}`);
    }
  }

  const kitId = makeKitDocId('kit');
  try {
    await runTransaction(db, async (tx) => {
      tx.set(doc(db, 'labKits', kitId), {
        name: cleanName,
        unit: cleanUnit,
        stock: cleanStock,
        minLevel: cleanMin,
        expiryDate: cleanExpiry,
        supplierName: cleanSupName,
        supplierPhone: cleanSupPhone,
        isDeleted: false,
        createdAtIso: nowIso,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      if (cleanStock > 0) {
        tx.set(doc(db, 'kitMovements', makeKitDocId('kmov')), {
          kitId,
          kitName: cleanName,
          type: 'in',
          qtyChange: cleanStock,
          stockAfter: cleanStock,
          shortfallQty: 0,
          note: 'Initial kit stock',
          actorEmail,
          actorRole: params.actorRole,
          createdAtIso: nowIso,
          createdAt: serverTimestamp(),
        });
      }

      tx.set(doc(db, 'auditLogs', makeKitDocId('aud_kit')), {
        action: 'kit_stock_in',
        actorUid: user.uid,
        actorEmail,
        actorRole: params.actorRole,
        targetId: kitId,
        details: `Added kit ${cleanName} (${cleanStock} ${cleanUnit}, exp ${cleanExpiry})`.slice(0, 500),
        clientTimestampIso: nowIso,
        createdAt: serverTimestamp(),
      });
    });
    return kitId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `labKits/${kitId}`);
  }
}

export async function adjustKitStockTransaction(params: {
  kitId: string;
  kitName: string;
  type: 'in' | 'out';
  qty: number;
  nextExpiryDate?: string;
  note: string;
  actorRole: UserRole;
  moveIdOverride?: string;
}): Promise<{ queuedOffline: boolean; stockAfter: number }> {
  const user = auth.currentUser;
  const actorEmail = normalizeEmail(user?.email);
  if (!user || !actorEmail) throw new Error('Authentication required');

  const cleanQty = Math.max(1, Math.round(params.qty));
  const nowIso = new Date().toISOString();
  const moveId = params.moveIdOverride || makeKitDocId('kmov');

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    const queued: OfflineKitMovePayload = {
      id: moveId,
      kitId: params.kitId,
      kitName: params.kitName,
      type: params.type,
      qty: cleanQty,
      nextExpiryDate: params.nextExpiryDate,
      note: params.note.trim().slice(0, 200),
      queuedAtIso: nowIso,
    };
    enqueueOfflineKitMove(queued);
    return { queuedOffline: true, stockAfter: 0 };
  }

  try {
    const kitRef = doc(db, 'labKits', params.kitId);
    const moveRef = doc(db, 'kitMovements', moveId);

    const stockAfter = await runTransaction(db, async (tx) => {
      const existingMove = await tx.get(moveRef);
      const kitSnap = await tx.get(kitRef);
      if (!kitSnap.exists()) throw new Error('Lab kit not found');

      const currentStock = Math.max(0, Number(kitSnap.data().stock) || 0);
      if (existingMove.exists()) return currentStock;

      const delta = params.type === 'in' ? cleanQty : -cleanQty;
      const nextStock = Math.max(0, currentStock + delta);
      const shortfall = params.type === 'out' ? Math.max(0, cleanQty - currentStock) : 0;

      const updates: Record<string, unknown> = {
        stock: nextStock,
        updatedAt: serverTimestamp(),
      };
      if (params.type === 'in' && params.nextExpiryDate && /^\d{4}-\d{2}-\d{2}$/.test(params.nextExpiryDate)) {
        updates.expiryDate = params.nextExpiryDate;
      }

      tx.update(kitRef, updates);
      tx.set(moveRef, {
        kitId: params.kitId,
        kitName: String(kitSnap.data().name || params.kitName).slice(0, 120),
        type: params.type,
        qtyChange: delta,
        stockAfter: nextStock,
        shortfallQty: shortfall,
        note: params.note.trim().slice(0, 200) || (params.type === 'in' ? 'Manual stock in' : 'Manual stock out'),
        actorEmail,
        actorRole: params.actorRole,
        createdAtIso: nowIso,
        createdAt: serverTimestamp(),
      });

      tx.set(doc(db, 'auditLogs', makeKitDocId('aud_km')), {
        action: params.type === 'in' ? 'kit_stock_in' : 'kit_stock_out',
        actorUid: user.uid,
        actorEmail,
        actorRole: params.actorRole,
        targetId: params.kitId,
        details: `${params.type === 'in' ? '+' : '-'}${cleanQty} on ${params.kitName} -> ${nextStock}`.slice(0, 500),
        clientTimestampIso: nowIso,
        createdAt: serverTimestamp(),
      });

      return nextStock;
    });

    return { queuedOffline: false, stockAfter };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `labKits/${params.kitId}`);
  }
}

export async function flushOfflineKitQueue(actorRole: UserRole): Promise<number> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return 0;
  const queued = loadOfflineKitQueue();
  if (queued.length === 0) return 0;

  let flushed = 0;
  for (const item of queued) {
    try {
      await adjustKitStockTransaction({
        kitId: item.kitId,
        kitName: item.kitName,
        type: item.type,
        qty: item.qty,
        nextExpiryDate: item.nextExpiryDate,
        note: item.note,
        actorRole,
        moveIdOverride: item.id,
      });
      removeOfflineKitMove(item.id);
      flushed += 1;
    } catch {
      break;
    }
  }
  return flushed;
}

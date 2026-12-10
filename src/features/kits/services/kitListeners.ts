import {
  buildFirestoreErrorInfo,
  collection,
  db,
  limit,
  onSnapshot,
  OperationType,
  query,
  where,
} from '../../../firebase';
import type { KitMovementRecord, LabKitRecord } from '../types';

export function subscribeLabKits(
  enabled: boolean,
  onData: (kits: LabKitRecord[]) => void
): () => void {
  if (!enabled) {
    onData([]);
    return () => {};
  }
  const path = 'labKits';
  const q = query(collection(db, path), where('isDeleted', '==', false), limit(300));
  return onSnapshot(
    q,
    (snap) => {
      const rows: LabKitRecord[] = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<LabKitRecord, 'id'>),
      }));
      rows.sort((a, b) => a.expiryDate.localeCompare(b.expiryDate));
      onData(rows);
    },
    (error) => {
      console.error(
        'Lab Kits Listener Error:',
        JSON.stringify(buildFirestoreErrorInfo(error, OperationType.LIST, path))
      );
    }
  );
}

export function subscribeKitMovements(
  enabled: boolean,
  onData: (items: KitMovementRecord[]) => void
): () => void {
  if (!enabled) {
    onData([]);
    return () => {};
  }
  const path = 'kitMovements';
  const q = query(collection(db, path), limit(150));
  return onSnapshot(
    q,
    (snap) => {
      const rows: KitMovementRecord[] = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<KitMovementRecord, 'id'>),
      }));
      rows.sort((a, b) => (b.createdAtIso || '').localeCompare(a.createdAtIso || ''));
      onData(rows);
    },
    (error) => {
      console.error(
        'Kit Movements Listener Error:',
        JSON.stringify(buildFirestoreErrorInfo(error, OperationType.LIST, path))
      );
    }
  );
}

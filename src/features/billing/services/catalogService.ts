import {
  buildFirestoreErrorInfo,
  collection,
  db,
  doc,
  handleFirestoreError,
  limit,
  onSnapshot,
  OperationType,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from '../../../firebase';
import type { GenderOption, PatientRecord } from '../../../types';
import type { TestKitLink } from '../../kits/types';
import type { CatalogCategory, CatalogItemRecord, StockBatchRecord } from '../types';
import { bdtToPaisa } from '../utils/billingMath';

function makeBillingDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`;
}

export function subscribeCatalogItems(
  enabled: boolean,
  onData: (items: CatalogItemRecord[]) => void
): () => void {
  if (!enabled) {
    onData([]);
    return () => {};
  }
  const path = 'catalogItems';
  const q = query(collection(db, path), where('isDeleted', '==', false), limit(300));
  return onSnapshot(
    q,
    (snap) => {
      const items: CatalogItemRecord[] = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<CatalogItemRecord, 'id'>),
      }));
      items.sort((a, b) => a.name.localeCompare(b.name));
      onData(items);
    },
    (error) => {
      console.error(
        'Catalog Listener Error:',
        JSON.stringify(buildFirestoreErrorInfo(error, OperationType.LIST, path))
      );
    }
  );
}

export function subscribeStockBatches(
  enabled: boolean,
  onData: (batches: StockBatchRecord[]) => void
): () => void {
  if (!enabled) {
    onData([]);
    return () => {};
  }
  const path = 'stockBatches';
  const q = query(collection(db, path), where('isDeleted', '==', false), limit(500));
  return onSnapshot(
    q,
    (snap) => {
      const batches: StockBatchRecord[] = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<StockBatchRecord, 'id'>),
      }));
      batches.sort((a, b) => a.expiryDate.localeCompare(b.expiryDate));
      onData(batches);
    },
    (error) => {
      console.error(
        'Stock Batches Listener Error:',
        JSON.stringify(buildFirestoreErrorInfo(error, OperationType.LIST, path))
      );
    }
  );
}

export async function createCatalogItem(params: {
  name: string;
  genericName: string;
  barcode: string;
  category: CatalogCategory;
  retailPriceBdt: number;
  wholesalePriceBdt: number;
  trackStock: boolean;
  defaultVatPercent: number;
  linkedKits?: TestKitLink[];
  initialBatch?: {
    batchNumber: string;
    expiryDate: string;
    qty: number;
  };
}): Promise<string> {
  const itemId = makeBillingDocId('cat');
  const path = `catalogItems/${itemId}`;
  const nowIso = new Date().toISOString();
  const cleanLinks = (params.linkedKits ?? []).slice(0, 20);

  try {
    await setDoc(doc(db, 'catalogItems', itemId), {
      name: params.name.trim().slice(0, 120),
      genericName: params.genericName.trim().slice(0, 120),
      barcode: params.barcode.trim().slice(0, 64),
      category: params.category,
      retailPricePaisa: bdtToPaisa(params.retailPriceBdt),
      wholesalePricePaisa: bdtToPaisa(params.wholesalePriceBdt),
      trackStock: params.trackStock,
      defaultVatPercent: Math.max(0, Math.min(100, params.defaultVatPercent)),
      ...(cleanLinks.length > 0 ? { linkedKits: cleanLinks } : {}),
      isDeleted: false,
      createdAtIso: nowIso,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    if (params.trackStock && params.initialBatch && params.initialBatch.qty > 0) {
      await createStockBatch({
        itemId,
        batchNumber: params.initialBatch.batchNumber,
        expiryDate: params.initialBatch.expiryDate,
        qtyReceived: params.initialBatch.qty,
      });
    }
    return itemId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateCatalogItemLinks(itemId: string, linkedKits: TestKitLink[]): Promise<void> {
  const path = `catalogItems/${itemId}`;
  try {
    await updateDoc(doc(db, 'catalogItems', itemId), {
      linkedKits: linkedKits.slice(0, 20),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createStockBatch(params: {
  itemId: string;
  batchNumber: string;
  expiryDate: string;
  qtyReceived: number;
}): Promise<string> {
  const batchId = makeBillingDocId('bat');
  const path = `stockBatches/${batchId}`;
  const cleanQty = Math.max(1, Math.round(params.qtyReceived));

  try {
    await setDoc(doc(db, 'stockBatches', batchId), {
      itemId: params.itemId,
      batchNumber: params.batchNumber.trim().slice(0, 48),
      expiryDate: params.expiryDate.trim().slice(0, 10),
      qtyReceived: cleanQty,
      qtyRemaining: cleanQty,
      isDeleted: false,
      createdAtIso: new Date().toISOString(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return batchId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function quickAddPatientFromBilling(params: {
  name: string;
  phone: string; // normalized 01[3-9]XXXXXXXX
  age?: number;
  gender?: GenderOption;
}): Promise<PatientRecord> {
  const counterRef = doc(db, 'counters', 'patientSerial');
  const patientId = makeBillingDocId('pat');
  const nowIso = new Date().toISOString();

  try {
    return await runTransaction(db, async (tx) => {
      const snap = await tx.get(counterRef);
      const nextNum = snap.exists() ? Number(snap.data().nextSequence) || 1001 : 1001;
      const patientCode = `SDC-${nextNum}`;

      if (snap.exists()) {
        tx.update(counterRef, {
          nextSequence: nextNum + 1,
          updatedAt: serverTimestamp(),
        });
      } else {
        tx.set(counterRef, {
          nextSequence: 1002,
          prefix: 'SDC',
          updatedAt: serverTimestamp(),
        });
      }

      const age = typeof params.age === 'number' ? Math.max(0, Math.min(150, params.age)) : 30;
      const gender: GenderOption = params.gender ?? 'other';

      tx.set(doc(db, 'patients', patientId), {
        patientCode,
        name: params.name.trim().slice(0, 120),
        phone: params.phone,
        age,
        gender,
        address: '',
        symptoms: '',
        notes: '',
        totalDuePaisa: 0,
        isDeleted: false,
        createdAtIso: nowIso,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      return {
        id: patientId,
        patientCode,
        name: params.name.trim().slice(0, 120),
        phone: params.phone,
        age,
        gender,
        address: '',
        symptoms: '',
        notes: '',
        totalDuePaisa: 0,
        isDeleted: false,
        createdAtIso: nowIso,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `patients/${patientId}`);
  }
}

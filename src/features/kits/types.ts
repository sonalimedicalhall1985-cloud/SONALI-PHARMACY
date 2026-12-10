export type KitExpiryWindow = 'expired' | 'd30' | 'd60' | 'd90' | 'ok';

export type KitMovementType = 'in' | 'out' | 'test_deduct';

export interface TestKitLink {
  kitId: string;
  kitName: string;
  qtyPerTest: number;
}

export interface LabKitRecord {
  id: string;
  name: string;
  unit: string;
  stock: number;
  minLevel: number;
  expiryDate: string; // YYYY-MM-DD
  supplierName: string;
  supplierPhone: string;
  isDeleted: boolean;
  createdAtIso: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface KitMovementRecord {
  id: string;
  kitId: string;
  kitName: string;
  type: KitMovementType;
  qtyChange: number;
  stockAfter: number;
  shortfallQty: number;
  refReportId?: string;
  note: string;
  actorEmail: string;
  actorRole: string;
  createdAtIso: string;
  createdAt?: unknown;
}

export interface KitDeductionPlanItem {
  kitId: string;
  kitName: string;
  unit: string;
  beforeStock: number;
  requestedQty: number;
  deductedQty: number;
  afterStock: number;
  shortfallQty: number;
  hitLowStock: boolean;
  hitEmptyWarning: boolean;
}

export interface OfflineKitMovePayload {
  id: string;
  kitId: string;
  kitName: string;
  type: 'in' | 'out';
  qty: number;
  nextExpiryDate?: string;
  note: string;
  queuedAtIso: string;
}

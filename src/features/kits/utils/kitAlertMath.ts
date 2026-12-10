import type { AppLanguage } from '../../../types';
import type {
  KitDeductionPlanItem,
  KitExpiryWindow,
  LabKitRecord,
  TestKitLink,
} from '../types';

export function getDaysUntilExpiry(expiryDateIso: string, todayIso: string): number {
  const expMs = Date.parse(`${expiryDateIso}T00:00:00Z`);
  const todayMs = Date.parse(`${todayIso}T00:00:00Z`);
  if (!Number.isFinite(expMs) || !Number.isFinite(todayMs)) return 9999;
  return Math.round((expMs - todayMs) / 86_400_000);
}

export function classifyKitExpiry(
  expiryDateIso: string,
  todayIso: string
): KitExpiryWindow {
  const diffDays = getDaysUntilExpiry(expiryDateIso, todayIso);
  if (diffDays <= 0) return 'expired';
  if (diffDays <= 30) return 'd30';
  if (diffDays <= 60) return 'd60';
  if (diffDays <= 90) return 'd90';
  return 'ok';
}

export function isKitExpiringWithin(
  expiryDateIso: string,
  todayIso: string,
  maxDays: 30 | 60 | 90
): boolean {
  const diffDays = getDaysUntilExpiry(expiryDateIso, todayIso);
  return diffDays <= maxDays;
}

export function isKitLowStock(kit: Pick<LabKitRecord, 'stock' | 'minLevel' | 'isDeleted'>): boolean {
  if (kit.isDeleted) return false;
  return (Number(kit.stock) || 0) <= Math.max(0, Number(kit.minLevel) || 0);
}

export function planTestKitDeductions(
  kitsById: ReadonlyMap<string, LabKitRecord>,
  links: ReadonlyArray<TestKitLink>
): KitDeductionPlanItem[] {
  const plan: KitDeductionPlanItem[] = [];

  for (const link of links) {
    const kit = kitsById.get(link.kitId);
    if (!kit || kit.isDeleted) continue;

    const requestedQty = Math.max(1, Math.round(Number(link.qtyPerTest) || 1));
    const beforeStock = Math.max(0, Number(kit.stock) || 0);
    const deductedQty = Math.min(beforeStock, requestedQty);
    const afterStock = Math.max(0, beforeStock - requestedQty);
    const shortfallQty = Math.max(0, requestedQty - beforeStock);
    const hitLowStock = afterStock <= Math.max(0, Number(kit.minLevel) || 0);
    const hitEmptyWarning = beforeStock < requestedQty || afterStock === 0;

    plan.push({
      kitId: kit.id,
      kitName: kit.name,
      unit: kit.unit,
      beforeStock,
      requestedQty,
      deductedQty,
      afterStock,
      shortfallQty,
      hitLowStock,
      hitEmptyWarning,
    });
  }

  return plan;
}

export function buildSupplierReorderText(params: {
  language: AppLanguage;
  centerName: string;
  kit: Pick<LabKitRecord, 'name' | 'unit' | 'stock' | 'minLevel' | 'supplierName'>;
}): string {
  const { language, centerName, kit } = params;
  const suggestedOrder = Math.max(10, (Number(kit.minLevel) || 5) * 2 - (Number(kit.stock) || 0));

  if (language === 'bn') {
    const greeting = kit.supplierName ? `আসসালামু আলাইকুম ${kit.supplierName},` : 'আসসালামু আলাইকুম,';
    return `${greeting}\n${centerName} থেকে বলছি।\nল্যাব কিট রিঅর্ডার:\n• আইটেম: ${kit.name}\n• বর্তমান স্টক: ${kit.stock} ${kit.unit}\n• প্রয়োজন: আনুমানিক ${suggestedOrder} ${kit.unit}\nদয়া করে মূল্য ও ডেলিভারির সময় জানাবেন। ধন্যবাদ।`;
  }

  const greeting = kit.supplierName ? `Hello ${kit.supplierName},` : 'Hello,';
  return `${greeting}\nReorder request from ${centerName}:\n• Kit: ${kit.name}\n• Current stock: ${kit.stock} ${kit.unit}\n• Requested qty: ~${suggestedOrder} ${kit.unit}\nPlease share price and delivery time. Thank you.`;
}

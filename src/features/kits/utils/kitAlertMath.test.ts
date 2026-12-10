import test from 'node:test';
import assert from 'node:assert/strict';
import type { LabKitRecord } from '../types';
import {
  buildSupplierReorderText,
  classifyKitExpiry,
  isKitExpiringWithin,
  isKitLowStock,
  planTestKitDeductions,
} from './kitAlertMath';

const TODAY = '2026-12-10';

function makeKit(overrides: Partial<LabKitRecord> = {}): LabKitRecord {
  return {
    id: 'kit_1',
    name: 'CBC Reagent',
    unit: 'pcs',
    stock: 10,
    minLevel: 5,
    expiryDate: '2027-06-01',
    supplierName: 'MedLab Supply',
    supplierPhone: '01711112222',
    isDeleted: false,
    createdAtIso: '2026-12-01T10:00:00Z',
    ...overrides,
  };
}

test('classifyKitExpiry separates expired, 30d, 60d, 90d, and ok windows', () => {
  assert.equal(classifyKitExpiry('2026-12-10', TODAY), 'expired');
  assert.equal(classifyKitExpiry('2026-12-05', TODAY), 'expired');
  assert.equal(classifyKitExpiry('2027-01-05', TODAY), 'd30');
  assert.equal(classifyKitExpiry('2027-02-01', TODAY), 'd60');
  assert.equal(classifyKitExpiry('2027-03-01', TODAY), 'd90');
  assert.equal(classifyKitExpiry('2027-06-01', TODAY), 'ok');

  assert.equal(isKitExpiringWithin('2027-01-20', TODAY, 30), false);
  assert.equal(isKitExpiringWithin('2027-01-20', TODAY, 60), true);
  assert.equal(isKitExpiringWithin('2027-02-25', TODAY, 90), true);
});

test('isKitLowStock checks stock <= minLevel and ignores deleted kits', () => {
  assert.equal(isKitLowStock(makeKit({ stock: 5, minLevel: 5 })), true);
  assert.equal(isKitLowStock(makeKit({ stock: 6, minLevel: 5 })), false);
  assert.equal(isKitLowStock(makeKit({ stock: 0, minLevel: 5, isDeleted: true })), false);
});

test('planTestKitDeductions clamps at zero and records shortfall warnings', () => {
  const map = new Map<string, LabKitRecord>([
    ['kit_ok', makeKit({ id: 'kit_ok', stock: 8, minLevel: 3 })],
    ['kit_empty', makeKit({ id: 'kit_empty', name: 'Dengue NS1', stock: 1, minLevel: 4 })],
  ]);

  const plan = planTestKitDeductions(map, [
    { kitId: 'kit_ok', kitName: 'CBC Reagent', qtyPerTest: 2 },
    { kitId: 'kit_empty', kitName: 'Dengue NS1', qtyPerTest: 3 },
  ]);

  assert.equal(plan.length, 2);
  assert.equal(plan[0].afterStock, 6);
  assert.equal(plan[0].shortfallQty, 0);
  assert.equal(plan[0].hitEmptyWarning, false);

  assert.equal(plan[1].deductedQty, 1);
  assert.equal(plan[1].afterStock, 0);
  assert.equal(plan[1].shortfallQty, 2);
  assert.equal(plan[1].hitLowStock, true);
  assert.equal(plan[1].hitEmptyWarning, true);
});

test('buildSupplierReorderText formats bn and en messages cleanly', () => {
  const kit = makeKit({ stock: 2, minLevel: 5 });
  const enText = buildSupplierReorderText({ language: 'en', centerName: 'SONALI', kit });
  const bnText = buildSupplierReorderText({ language: 'bn', centerName: 'SONALI', kit });

  assert.match(enText, /CBC Reagent/);
  assert.match(enText, /~10 pcs/);
  assert.match(bnText, /রিঅর্ডার/);
  assert.match(bnText, /CBC Reagent/);
});

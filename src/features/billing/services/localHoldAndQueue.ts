import type { HeldBillRecord, OfflineInvoicePayload } from '../types';

const HELD_BILLS_KEY = 'sonali_billing_held_v1';
const OFFLINE_QUEUE_KEY = 'sonali_billing_offline_queue_v1';
const SEQ_PREFS_KEY = 'sonali_billing_seq_prefs_v1';

export const MAX_HELD_BILLS = 5;

export interface InvoiceSequencePrefs {
  prefix: string;
  mode: 'daily' | 'sequential';
}

export function loadSequencePrefs(): InvoiceSequencePrefs {
  try {
    const raw = localStorage.getItem(SEQ_PREFS_KEY);
    if (!raw) return { prefix: 'INV', mode: 'daily' };
    const parsed = JSON.parse(raw) as Partial<InvoiceSequencePrefs>;
    const prefix =
      typeof parsed.prefix === 'string' && parsed.prefix.trim()
        ? parsed.prefix.trim().toUpperCase().slice(0, 8)
        : 'INV';
    const mode = parsed.mode === 'sequential' ? 'sequential' : 'daily';
    return { prefix, mode };
  } catch {
    return { prefix: 'INV', mode: 'daily' };
  }
}

export function saveSequencePrefs(prefs: InvoiceSequencePrefs): void {
  try {
    localStorage.setItem(
      SEQ_PREFS_KEY,
      JSON.stringify({
        prefix: prefs.prefix.trim().toUpperCase().slice(0, 8) || 'INV',
        mode: prefs.mode,
      })
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function loadHeldBills(): HeldBillRecord[] {
  try {
    const raw = localStorage.getItem(HELD_BILLS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as HeldBillRecord[]).slice(0, MAX_HELD_BILLS) : [];
  } catch {
    return [];
  }
}

export function parkHeldBill(bill: HeldBillRecord): { list: HeldBillRecord[]; capped: boolean } {
  const existing = loadHeldBills().filter((b) => b.id !== bill.id);
  if (existing.length >= MAX_HELD_BILLS) {
    return { list: existing, capped: true };
  }
  const next = [bill, ...existing].slice(0, MAX_HELD_BILLS);
  try {
    localStorage.setItem(HELD_BILLS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage write errors
  }
  return { list: next, capped: false };
}

export function deleteHeldBill(billId: string): HeldBillRecord[] {
  const next = loadHeldBills().filter((b) => b.id !== billId);
  try {
    localStorage.setItem(HELD_BILLS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage write errors
  }
  return next;
}

export function loadOfflineInvoiceQueue(): OfflineInvoicePayload[] {
  try {
    const raw = localStorage.getItem(OFFLINE_QUEUE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as OfflineInvoicePayload[]) : [];
  } catch {
    return [];
  }
}

export function enqueueOfflineInvoice(payload: OfflineInvoicePayload): OfflineInvoicePayload[] {
  const existing = loadOfflineInvoiceQueue().filter(
    (item) => item.idempotencyInvoiceId !== payload.idempotencyInvoiceId
  );
  const next = [...existing, payload];
  try {
    localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage write errors
  }
  return next;
}

export function removeOfflineInvoice(idempotencyInvoiceId: string): OfflineInvoicePayload[] {
  const next = loadOfflineInvoiceQueue().filter(
    (item) => item.idempotencyInvoiceId !== idempotencyInvoiceId
  );
  try {
    localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage write errors
  }
  return next;
}

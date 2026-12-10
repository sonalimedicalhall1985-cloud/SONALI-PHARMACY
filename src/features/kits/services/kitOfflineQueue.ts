import type { OfflineKitMovePayload } from '../types';

const KIT_OFFLINE_KEY = 'sonali_dc_kit_moves_queue_v1';

export function loadOfflineKitQueue(): OfflineKitMovePayload[] {
  try {
    const raw = localStorage.getItem(KIT_OFFLINE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as OfflineKitMovePayload[]) : [];
  } catch {
    return [];
  }
}

export function enqueueOfflineKitMove(entry: OfflineKitMovePayload): OfflineKitMovePayload[] {
  const existing = loadOfflineKitQueue();
  const next = [...existing, entry];
  try {
    localStorage.setItem(KIT_OFFLINE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export function removeOfflineKitMove(id: string): OfflineKitMovePayload[] {
  const next = loadOfflineKitQueue().filter((item) => item.id !== id);
  try {
    localStorage.setItem(KIT_OFFLINE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  return next;
}

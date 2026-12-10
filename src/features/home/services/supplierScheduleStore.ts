import { getTodayIsoDate } from '../../../utils/formatters';
import type { SupplierScheduleTask } from '../types';

const STORAGE_SCHEDULE_KEY = 'sonali_home_supplier_schedule_v1';

export function loadSupplierTasks(): SupplierScheduleTask[] {
  try {
    const raw = localStorage.getItem(STORAGE_SCHEDULE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SupplierScheduleTask =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as SupplierScheduleTask).id === 'string' &&
        typeof (item as SupplierScheduleTask).supplierName === 'string'
    );
  } catch {
    return [];
  }
}

function saveSupplierTasks(tasks: SupplierScheduleTask[]): SupplierScheduleTask[] {
  try {
    localStorage.setItem(STORAGE_SCHEDULE_KEY, JSON.stringify(tasks.slice(0, 40)));
  } catch {
    // Ignore storage quota errors
  }
  return tasks;
}

export function addSupplierTask(
  supplierName: string,
  itemSummary: string
): SupplierScheduleTask[] {
  const cleanSupplier = supplierName.trim().slice(0, 80);
  const cleanItems = itemSummary.trim().slice(0, 140);
  if (!cleanSupplier) return loadSupplierTasks();

  const nextTask: SupplierScheduleTask = {
    id: `sup_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    supplierName: cleanSupplier,
    itemSummary: cleanItems,
    dueDateIso: getTodayIsoDate(),
    done: false,
    createdAtIso: new Date().toISOString(),
  };

  return saveSupplierTasks([nextTask, ...loadSupplierTasks()]);
}

export function toggleSupplierTaskDone(taskId: string): SupplierScheduleTask[] {
  const next = loadSupplierTasks().map((task) =>
    task.id === taskId ? { ...task, done: !task.done } : task
  );
  return saveSupplierTasks(next);
}

export function deleteSupplierTask(taskId: string): SupplierScheduleTask[] {
  const next = loadSupplierTasks().filter((task) => task.id !== taskId);
  return saveSupplierTasks(next);
}

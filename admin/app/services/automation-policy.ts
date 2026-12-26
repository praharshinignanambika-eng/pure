export type AutomationProduct = {
  id: string;
  name: string;
  category: string;
  sku?: string;
  description?: string;
  price?: number;
  stock?: number;
  minimumOrderQuantity?: number;
  warranty?: string;
  specifications?: Record<string, unknown>;
};

export type AutomationStatus = 'reserved' | 'generated' | 'publishing' | 'published' | 'failed';

export const AUTOMATION_RESERVATION_STALE_AFTER_MS = 15 * 60 * 1000;

export function isStaleAutomationReservation(updatedAtMillis: unknown, nowMillis = Date.now()): boolean {
  if (typeof updatedAtMillis !== 'number' || !Number.isFinite(updatedAtMillis) || !Number.isFinite(nowMillis)) return false;
  const age = nowMillis - updatedAtMillis;
  return age >= AUTOMATION_RESERVATION_STALE_AFTER_MS;
}

export function canRecoverGeneratedAutomationRun(
  status: unknown,
  updatedAtMillis: unknown,
  nowMillis = Date.now(),
): boolean {
  return status === 'generated' && isStaleAutomationReservation(updatedAtMillis, nowMillis);
}

export function isValidAutomationRunDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export function chooseDailyAutomationProduct(
  products: AutomationProduct[],
  runDate: string,
  publishedProductIds: ReadonlySet<string>,
): AutomationProduct | null {
  const ordered = [...products].filter((product) => product.id && product.name).sort((a, b) => a.id.localeCompare(b.id));
  const unposted = ordered.filter((product) => !publishedProductIds.has(product.id));
  const pool = unposted.length ? unposted : ordered;
  if (!pool.length) return null;
  const dayIndex = Math.floor(Date.parse(`${runDate}T00:00:00.000Z`) / 86_400_000);
  return pool[dayIndex % pool.length] ?? null;
}

export function isAutomationTransitionAllowed(from: AutomationStatus, to: AutomationStatus): boolean {
  const transitions: Record<AutomationStatus, AutomationStatus[]> = {
    reserved: ['generated', 'failed'],
    generated: ['reserved', 'publishing', 'failed'],
    publishing: ['published', 'failed'],
    published: [],
    failed: ['reserved'],
  };
  return transitions[from].includes(to);
}

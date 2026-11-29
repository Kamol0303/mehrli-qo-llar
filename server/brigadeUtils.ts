export type OrderMode = 'single' | 'brigada';

export const MIN_BRIGADE_WORKERS = 2;
export const MAX_BRIGADE_WORKERS = 100;
export const DEFAULT_BRIGADE_WORKERS = 15;

/**
 * Normalizes order mode input from clients or database rows.
 * Accepts 'brigada', 'brigade', or 'group' as brigade mode; everything else maps to 'single'.
 */
export function normalizeOrderMode(raw: unknown): OrderMode {
  const val = String(raw || '').trim().toLowerCase();
  if (val === 'brigada' || val === 'brigade' || val === 'group') {
    return 'brigada';
  }
  return 'single';
}

/**
 * Parses and validates brigade worker count. Returns null if outside [min, max] or non-numeric.
 */
export function parseBrigadeWorkerCount(
  raw: unknown,
  min = MIN_BRIGADE_WORKERS,
  max = MAX_BRIGADE_WORKERS,
): number | null {
  if (raw === null || raw === undefined || raw === '') return null;
  const num = Number(raw);
  if (!Number.isFinite(num)) return null;
  const rounded = Math.round(num);
  if (rounded < min || rounded > max) return null;
  return rounded;
}

/**
 * Computes total order recommended rate in UZS based on single vs brigade mode.
 * For single orders, always returns unitRateSom.
 * For brigade orders, multiplies unitRateSom by validated workerCount (clamped to safe bounds).
 */
export function computeOrderTotalRate(
  unitRateSom: number,
  orderMode: OrderMode,
  workerCount: number,
): number {
  const safeUnit = Math.max(0, Math.round(Number(unitRateSom) || 0));
  if (orderMode !== 'brigada') return safeUnit;
  const count = parseBrigadeWorkerCount(workerCount) ?? DEFAULT_BRIGADE_WORKERS;
  return safeUnit * count;
}

/**
 * Builds the display label stored on an order's worker_name when a brigade handles it.
 */
export function formatBrigadeOrderWorkerLabel(brigadeName: string, workerCount: number): string {
  const cleanName = brigadeName.trim();
  const safeCount = Math.max(MIN_BRIGADE_WORKERS, Math.round(Number(workerCount) || DEFAULT_BRIGADE_WORKERS));
  return `${cleanName} (${safeCount} kishi)`;
}

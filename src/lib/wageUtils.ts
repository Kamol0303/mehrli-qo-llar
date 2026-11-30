/** Uzbekistan Labor Code standard average monthly workdays divisor for daily wage calculations */
export const LABOR_CODE_MONTHLY_WORKDAYS = 25.3;

/** Typical Uzbekistan / Samarkand daily wage benchmark for service & helper work (UZS/day) */
export const UZBEKISTAN_DAILY_WAGE_BENCHMARK = {
  minDailySom: 150000,
  maxDailySom: 200000,
} as const;

/**
 * Calculates average daily wage under Uzbekistan Labor Code:
 * O'rtacha kunlik ish haqi = O'rtacha oylik ish haqi / 25.3
 * Example: 5,000,000 / 25.3 ≈ 197,628 UZS
 */
export function calculateAverageDailyWage(monthlySalarySom: number): number {
  if (!Number.isFinite(monthlySalarySom) || monthlySalarySom <= 0) return 0;
  return Math.round(monthlySalarySom / LABOR_CODE_MONTHLY_WORKDAYS);
}

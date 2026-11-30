export const OTHER_SERVICE_NOTE_MIN_LEN = 3;
export const OTHER_SERVICE_NOTE_MAX_LEN = 500;

export type OtherServiceNoteValidation =
  | { ok: true; note: string | null }
  | {
      ok: false;
      code: 'OTHER_SERVICE_NOTE_REQUIRED' | 'OTHER_SERVICE_NOTE_TOO_SHORT';
      message: string;
    };

/**
 * Validates the order note. When `serviceType === 'other'`, a concise manual
 * description of the exact work is mandatory (3..500 trimmed characters).
 */
export function validateOtherServiceNote(
  serviceType: string,
  rawNote: unknown,
): OtherServiceNoteValidation {
  const cleaned =
    rawNote === null || rawNote === undefined
      ? ''
      : String(rawNote).trim().slice(0, OTHER_SERVICE_NOTE_MAX_LEN);

  if (serviceType !== 'other') {
    return { ok: true, note: cleaned || null };
  }

  if (!cleaned) {
    return {
      ok: false,
      code: 'OTHER_SERVICE_NOTE_REQUIRED',
      message: '«Boshqa uy xizmatlari» tanlanganda qanday ishligini qisqa izoh bilan kiriting',
    };
  }

  if (cleaned.length < OTHER_SERVICE_NOTE_MIN_LEN) {
    return {
      ok: false,
      code: 'OTHER_SERVICE_NOTE_TOO_SHORT',
      message: 'Ish tavsifi kamida 3 ta belgidan iborat bo‘lishi kerak',
    };
  }

  return { ok: true, note: cleaned };
}

/**
 * Samarkand & Uzbekistan daily (one-off) labor market rates (150,000–200,000 UZS/day)
 * and Uzbekistan Labor Code average workday divisor (25.3 days/month),
 * with a strict 50,000 UZS minimum floor across hourly, half-day, and full-day tiers.
 */
export const UZ_MIN_MONTHLY_WAGE_SOM = 1_155_000;
export const LABOR_CODE_WORKDAYS_PER_MONTH = 25.3;
export const SAMARKAND_DAILY_RATE_RANGE = { min: 150_000, max: 200_000 } as const;
export const MIN_ORDER_RATE_SOM = 50_000;
export const MAX_ORDER_RATE_SOM = 50_000_000;

export const DEFAULT_MINIMUM_WAGE_TARIFFS: Record<
  string,
  Record<'hourly' | 'half_day' | 'full_day', number>
> = {
  childcare: { hourly: 50_000, half_day: 90_000, full_day: 150_000 },
  house_cleaning: { hourly: 50_000, half_day: 100_000, full_day: 170_000 },
  hotel_cleaning: { hourly: 55_000, half_day: 115_000, full_day: 190_000 },
  postpartum_care: { hourly: 60_000, half_day: 120_000, full_day: 200_000 },
  elder_care: { hourly: 50_000, half_day: 110_000, full_day: 180_000 },
  other: { hourly: 50_000, half_day: 90_000, full_day: 150_000 },
};

export function getDefaultTariffRateSom(serviceType: string, durationType: string): number {
  const byService = DEFAULT_MINIMUM_WAGE_TARIFFS[serviceType];
  if (
    byService &&
    (durationType === 'hourly' || durationType === 'half_day' || durationType === 'full_day')
  ) {
    return Math.max(MIN_ORDER_RATE_SOM, byService[durationType]);
  }
  if (durationType === 'half_day') return 100_000;
  if (durationType === 'full_day') return 170_000;
  return MIN_ORDER_RATE_SOM;
}

export type CustomOrderRateValidation =
  | { ok: true; customRateSom: number | null }
  | {
      ok: false;
      code: 'RATE_INVALID' | 'RATE_TOO_LOW' | 'RATE_TOO_HIGH';
      message: string;
    };

/**
 * Validates optional custom order price per worker (`ixtiyoriy narx`).
 * Blank/null/undefined returns `{ ok: true, customRateSom: null }` so recommended tariff applies.
 * Non-empty values must be valid numbers >= 50,000 UZS and <= 50,000,000 UZS.
 */
export function validateCustomOrderRate(rawRate: unknown): CustomOrderRateValidation {
  if (rawRate === undefined || rawRate === null) {
    return { ok: true, customRateSom: null };
  }

  let numeric: number;
  if (typeof rawRate === 'number') {
    numeric = rawRate;
  } else {
    const cleaned = String(rawRate).replace(/[\s,_'\u00A0]/g, '').trim();
    if (!cleaned) {
      return { ok: true, customRateSom: null };
    }
    if (!/^-?\d+(\.\d+)?$/.test(cleaned)) {
      return {
        ok: false,
        code: 'RATE_INVALID',
        message: 'Ixtiyoriy narx faqat raqamlardan iborat bo‘lishi kerak (kamida 50 000 so‘m)',
      };
    }
    numeric = Number(cleaned);
  }

  if (!Number.isFinite(numeric)) {
    return {
      ok: false,
      code: 'RATE_INVALID',
      message: 'To‘g‘ri narx kiriting (kamida 50 000 so‘m)',
    };
  }

  const rounded = Math.round(numeric);
  if (rounded < MIN_ORDER_RATE_SOM) {
    return {
      ok: false,
      code: 'RATE_TOO_LOW',
      message: 'Ixtiyoriy narx eng kamida 50 000 so‘m bo‘lishi kerak',
    };
  }

  if (rounded > MAX_ORDER_RATE_SOM) {
    return {
      ok: false,
      code: 'RATE_TOO_HIGH',
      message: 'Kiritilgan narx juda katta (maksimal 50 000 000 so‘m)',
    };
  }

  return { ok: true, customRateSom: rounded };
}


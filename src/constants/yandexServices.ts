import type { YandexDurationType, YandexServiceType } from '../types';

export const YANDEX_SERVICES: Array<{
  id: YandexServiceType;
  labelKey: string;
  descKey: string;
  iconName: 'baby' | 'home' | 'building' | 'heart' | 'users' | 'sparkles';
}> = [
  { id: 'childcare', labelKey: 'services.childcare', descKey: 'services.childcare_desc', iconName: 'baby' },
  { id: 'house_cleaning', labelKey: 'services.house_cleaning', descKey: 'services.house_cleaning_desc', iconName: 'home' },
  { id: 'hotel_cleaning', labelKey: 'services.hotel_cleaning', descKey: 'services.hotel_cleaning_desc', iconName: 'building' },
  { id: 'postpartum_care', labelKey: 'services.postpartum_care', descKey: 'services.postpartum_care_desc', iconName: 'heart' },
  { id: 'elder_care', labelKey: 'services.elder_care', descKey: 'services.elder_care_desc', iconName: 'users' },
  { id: 'other', labelKey: 'services.other', descKey: 'services.other_desc', iconName: 'sparkles' },
];

export const YANDEX_DURATIONS: Array<{
  id: YandexDurationType;
  labelKey: string;
  hoursHint: string;
}> = [
  { id: 'hourly', labelKey: 'durations.hourly', hoursHint: '1-3 soat' },
  { id: 'half_day', labelKey: 'durations.half_day', hoursHint: '4 soat' },
  { id: 'full_day', labelKey: 'durations.full_day', hoursHint: '8 soat' },
];

export const SAMARKAND_DEFAULT_COORDS: [number, number] = [39.6542, 66.9597];

export const SAMARKAND_DISTRICTS: Array<{ name: string; lat: number; lng: number }> = [
  { name: 'Samarqand shahar', lat: 39.6542, lng: 66.9597 },
  { name: 'Urgut', lat: 39.4022, lng: 67.2431 },
  { name: 'Toyloq', lat: 39.5878, lng: 67.0856 },
  { name: 'Jomboy', lat: 39.7003, lng: 67.0933 },
  { name: 'Pastdarg‘om', lat: 39.7133, lng: 66.7439 },
  { name: 'Bulung‘ur', lat: 39.7647, lng: 67.2714 },
  { name: 'Kattaqo‘rg‘on', lat: 39.8989, lng: 66.2561 },
  { name: 'Payariq', lat: 39.9881, lng: 66.8489 },
  { name: 'Ishtixon', lat: 39.9658, lng: 66.4883 },
  { name: 'Narpay', lat: 39.8972, lng: 65.9875 },
  { name: 'Qo‘shrabot', lat: 40.3547, lng: 66.6433 },
];

export function formatSom(amount: number | undefined | null, lang?: string): string {
  const n = Math.round(Number(amount || 0));
  const l = (lang || (typeof window !== 'undefined' ? (localStorage.getItem('i18nextLng') || document.documentElement.lang) : 'uz') || 'uz').toLowerCase();
  const unit = l.startsWith('ru') ? 'сум' : l.startsWith('en') ? 'UZS' : 'so‘m';
  const numLocale = l.startsWith('ru') ? 'ru-RU' : l.startsWith('en') ? 'en-US' : 'uz-UZ';
  return `${n.toLocaleString(numLocale)} ${unit}`;
}

export const UZ_MIN_MONTHLY_WAGE_SOM = 1_155_000;
export const LABOR_CODE_WORKDAYS_PER_MONTH = 25.3;
export const SAMARKAND_DAILY_RATE_RANGE = { min: 150_000, max: 200_000 } as const;
export const MIN_ORDER_RATE_SOM = 50_000;
export const MAX_ORDER_RATE_SOM = 50_000_000;

export const DEFAULT_MINIMUM_WAGE_TARIFFS: Record<
  YandexServiceType,
  Record<YandexDurationType, number>
> = {
  childcare: { hourly: 50_000, half_day: 90_000, full_day: 150_000 },
  house_cleaning: { hourly: 50_000, half_day: 100_000, full_day: 170_000 },
  hotel_cleaning: { hourly: 55_000, half_day: 115_000, full_day: 190_000 },
  postpartum_care: { hourly: 60_000, half_day: 120_000, full_day: 200_000 },
  elder_care: { hourly: 50_000, half_day: 110_000, full_day: 180_000 },
  other: { hourly: 50_000, half_day: 90_000, full_day: 150_000 },
};

export function getDefaultTariffRate(
  serviceType: YandexServiceType,
  durationType: YandexDurationType,
): number {
  const svc = DEFAULT_MINIMUM_WAGE_TARIFFS[serviceType];
  if (svc) return Math.max(MIN_ORDER_RATE_SOM, svc[durationType]);
  return durationType === 'half_day' ? 100_000 : durationType === 'full_day' ? 170_000 : MIN_ORDER_RATE_SOM;
}

export function parseCustomRateInput(raw: string): {
  ok: boolean;
  value: number | null;
  errorKey?: 'custom_rate_invalid_error' | 'custom_rate_min_error' | 'custom_rate_too_high_error';
} {
  const cleaned = raw.replace(/[\s,_'\u00A0]/g, '').trim();
  if (!cleaned) return { ok: true, value: null };
  if (!/^-?\d+(\.\d+)?$/.test(cleaned)) {
    return { ok: false, value: null, errorKey: 'custom_rate_invalid_error' };
  }
  const num = Math.round(Number(cleaned));
  if (!Number.isFinite(num)) {
    return { ok: false, value: null, errorKey: 'custom_rate_invalid_error' };
  }
  if (num < MIN_ORDER_RATE_SOM) {
    return { ok: false, value: null, errorKey: 'custom_rate_min_error' };
  }
  if (num > MAX_ORDER_RATE_SOM) {
    return { ok: false, value: null, errorKey: 'custom_rate_too_high_error' };
  }
  return { ok: true, value: num };
}

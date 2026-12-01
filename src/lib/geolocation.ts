import { Capacitor } from '@capacitor/core';
import i18n from '../i18n';
import { confirmDialog } from './appDialog';

const DISCLOSURE_KEY = 'mq_location_disclosure_accepted_v1';

export interface Coords {
  latitude: number;
  longitude: number;
  accuracy?: number;
}

/**
 * Google Play Prominent Disclosure: shown before requesting runtime location
 * permissions on native or web so users understand background/safety usage.
 */
export async function ensureLocationDisclosureConsent(): Promise<boolean> {
  try {
    if (typeof localStorage !== 'undefined' && localStorage.getItem(DISCLOSURE_KEY) === '1') {
      return true;
    }
  } catch {
    /* ignore storage errors */
  }
  const accepted = await confirmDialog(
    i18n.t('location_disclosure.message', {
      defaultValue:
        'Mehrli Qollar collects location data to enable safety tracking during active orders and SOS emergency alerts even when the app is closed or not in use. Continue to grant permission?',
    }),
  );
  if (accepted) {
    try {
      localStorage.setItem(DISCLOSURE_KEY, '1');
    } catch {
      /* ignore */
    }
  }
  return accepted;
}

/**
 * Get the device location once. Uses the Capacitor Geolocation plugin on native
 * (APK/iOS) with a runtime permission prompt, and falls back to the browser
 * Geolocation API on the web. Battery-friendly (coarse accuracy, cached briefly).
 */
export async function getCurrentPosition(options?: { highAccuracy?: boolean }): Promise<Coords> {
  const highAccuracy = options?.highAccuracy ?? false;

  const consented = await ensureLocationDisclosureConsent();
  if (!consented) {
    throw new Error('Lokatsiya ruxsati berilmadi');
  }

  if (Capacitor.isNativePlatform()) {
    const { Geolocation } = await import('@capacitor/geolocation');
    let perm = await Geolocation.checkPermissions();
    if (perm.location !== 'granted' && perm.coarseLocation !== 'granted') {
      perm = await Geolocation.requestPermissions({ permissions: ['location'] });
    }
    if (perm.location !== 'granted' && perm.coarseLocation !== 'granted') {
      throw new Error('Lokatsiya ruxsati berilmadi');
    }
    const pos = await Geolocation.getCurrentPosition({
      enableHighAccuracy: highAccuracy,
      timeout: 15000,
      maximumAge: 60000,
    });
    return {
      latitude: pos.coords.latitude,
      longitude: pos.coords.longitude,
      accuracy: pos.coords.accuracy,
    };
  }

  return new Promise<Coords>((resolve, reject) => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      reject(new Error('Brauzer lokatsiyani qöllab-quvvatlamaydi'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (p) =>
        resolve({
          latitude: p.coords.latitude,
          longitude: p.coords.longitude,
          accuracy: p.coords.accuracy,
        }),
      (err) => reject(new Error(err.message || 'Lokatsiya olinmadi')),
      { enableHighAccuracy: highAccuracy, timeout: 15000, maximumAge: 60000 },
    );
  });
}

export function isGeolocationAvailable(): boolean {
  if (Capacitor.isNativePlatform()) return true;
  return typeof navigator !== 'undefined' && 'geolocation' in navigator;
}

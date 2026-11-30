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

import { ApiError } from './client';

/** Foydalanuvchiga ko'rsatiladigan xabar — texnik tafsilotlarsiz */
export function toUserMessage(error: unknown, fallback = "Ma'lumotlarni yuklab bölmadi. Keyinroq qayta urinib köring."): string {
  if (error instanceof ApiError) {
    if (error.status === 401 || error.status === 403) {
      return error.message && error.message.length < 180
        ? error.message
        : "Kiriş huquqi yöq yoki sessiya tugagan.";
    }
    if (error.status === 400 || error.status === 409 || error.status === 422 || error.status === 429) {
      return error.message || fallback;
    }
    if (error.status >= 500) {
      return "Server vaqtinça javob bermayapti. Birozdan keyin qayta urinib köring.";
    }
    return error.message || fallback;
  }
  return fallback;
}

export function ensureArray<T>(value: unknown): T[] {
  return Array.isArray(value) ? value : [];
}

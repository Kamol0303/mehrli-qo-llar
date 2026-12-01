import { GoogleGenAI, ThinkingLevel, type Content } from '@google/genai';
import type { AppDatabase } from './db';

export const GEMINI_ASSISTANT_MODEL = 'gemini-4-hydrogen';
export const GEMINI_EXPRESS_FALLBACK_MODEL = 'gemini-3.1-flash-lite';
export const GEMINI_VERTEX_COMPAT_MODEL = 'gemini-2.5-flash';

export interface AssistantHistoryItem {
  role: string;
  content: string;
}

export interface GroundedPlatformStats {
  verifiedWorkers: number;
  onlineWorkers: number;
  activeBrigades: number;
  totalOrders: number;
}

const PLACEHOLDER_KEY_EXACT = new Set([
  'none',
  'null',
  'undefined',
  'my_gemini_api_key',
  'ai studio free tier',
]);

export function sanitizeGeminiApiKey(raw?: string | null): string | null {
  if (!raw) return null;
  let key = raw.trim().replace(/^['"`]+|['"`]+$/g, '').trim();
  if (key.toLowerCase().startsWith('gemini_api_key=')) {
    key = key.slice('gemini_api_key='.length).trim().replace(/^['"`]+|['"`]+$/g, '').trim();
  }
  if (/^bearer\s+/i.test(key)) {
    key = key.replace(/^bearer\s+/i, '').trim();
  }
  const lower = key.toLowerCase();
  if (
    !key ||
    PLACEHOLDER_KEY_EXACT.has(lower) ||
    lower.startsWith('your_') ||
    lower.startsWith('replace_')
  ) {
    return null;
  }
  return key;
}

export function parseGeminiApiKeys(raw?: string | null): string[] {
  if (!raw) return [];
  const trimmed = raw.trim();
  if (!trimmed) return [];
  // Split comma/semicolon/newline-separated multi-key strings without splitting single valid keys
  const parts = /[,;\n\r]/.test(trimmed) ? trimmed.split(/[,;\n\r]+/) : [trimmed];
  const out: string[] = [];
  for (const part of parts) {
    const clean = sanitizeGeminiApiKey(part);
    if (clean && !out.includes(clean)) {
      out.push(clean);
    }
  }
  return out;
}

const GEMINI_KEY_ENV_NAMES = [
  'GEMINI_API_KEY',
  'GEMINI_API_KEY_2',
  'GEMINI_FALLBACK_API_KEY',
  'GEMINI_API_KEY_FALLBACK',
  'GEMINI_SECONDARY_API_KEY',
  'GOOGLE_API_KEY',
  'GOOGLE_API_KEY_2',
  'GOOGLE_GENAI_API_KEY',
  'API_KEY',
] as const;

export function getConfiguredGeminiApiKeys(): string[] {
  const keys: string[] = [];
  for (const envName of GEMINI_KEY_ENV_NAMES) {
    for (const key of parseGeminiApiKeys(process.env[envName])) {
      if (!keys.includes(key)) {
        keys.push(key);
      }
    }
  }
  return keys;
}

export function getConfiguredGeminiApiKey(): string | null {
  return getConfiguredGeminiApiKeys()[0] ?? null;
}

export function hasGeminiApiKey(): boolean {
  return getConfiguredGeminiApiKeys().length > 0;
}

export function isVertexExpressApiKey(apiKey: string): boolean {
  return (sanitizeGeminiApiKey(apiKey) ?? '').startsWith('AQ.');
}

export function collectGroundedStats(db: AppDatabase): GroundedPlatformStats {
  try {
    const verifiedWorkers = Number(
      (
        db.sqlite
          .prepare("SELECT COUNT(*) AS c FROM users WHERE role = 'worker' AND verification_status = 'verified'")
          .get() as { c: number } | undefined
      )?.c ?? 0,
    );
    const onlineWorkers = Number(
      (
        db.sqlite
          .prepare("SELECT COUNT(*) AS c FROM users WHERE role = 'worker' AND verification_status = 'verified' AND is_online = 1")
          .get() as { c: number } | undefined
      )?.c ?? 0,
    );
    const activeBrigades = Number(
      (
        db.sqlite
          .prepare('SELECT COUNT(*) AS c FROM brigades WHERE is_active = 1')
          .get() as { c: number } | undefined
      )?.c ?? 0,
    );
    const totalOrders = Number(
      (db.sqlite.prepare('SELECT COUNT(*) AS c FROM orders').get() as { c: number } | undefined)?.c ?? 0,
    );
    return { verifiedWorkers, onlineWorkers, activeBrigades, totalOrders };
  } catch {
    return { verifiedWorkers: 0, onlineWorkers: 0, activeBrigades: 0, totalOrders: 0 };
  }
}

export function buildPlatformSystemInstruction(lang: string, stats: GroundedPlatformStats): string {
  const languageGuide =
    lang === 'ru'
      ? 'Отвечай на русском языке (кратко, дружелюбно, 2–5 предложений или короткий список).'
      : lang === 'en'
        ? 'Reply in English (concise, friendly, 2–5 sentences or a short bullet list).'
        : 'O‘zbek tilida (lotin yozuvida), qisqa, tushunarli va samimiy javob ber (2–5 jumla yoki qisqa bandlar).';

  return [
    'You are "AI Yordamchi" (Mehrli Assistant), the 24/7 smart support assistant for the "Mehrli Qo‘llar" platform in Uzbekistan.',
    languageGuide,
    'Platform facts you MUST rely on accurately:',
    '- Purpose: Safe, map-first digital labor marketplace connecting KYC-verified women workers with households and organizations across Uzbekistan.',
    '- 6 core services: Bola parvarishi (Childcare), Uy tozalash (House cleaning), Mehmonxona tozalash (Hotel cleaning), Chilla parvarishi (Postpartum care), Keksalar parvarishi (Elder care), Boshqa uy xizmatlari (Other home services — requires a short note of 3+ chars).',
    '- Duration tariffs (base daily market rates per worker): Soatlik (Hourly) = 50,000–60,000 so‘m, Yarim kun (Half day) = 90,000–120,000 so‘m (e.g. Uy tozalash 100,000 so‘m), To‘liq kun (Full day) = 150,000–200,000 so‘m (e.g. Uy tozalash 170,000 so‘m). Users can also enter a custom price ("Ixtiyoriy narx") starting from at least 50,000 so‘m.',
    '- Brigade (Guruh) mode: Users can switch between "Yakka ishchi" (Single worker) and "Brigada (Guruh)" on the home map to call an organized brigade of 15–20 (or configured) workers. Total brigade price scales by worker count; verified brigade leaders accept and coordinate the team.',
    '- Authentication: Simple +998 phone number and password registration/login with persistent device session and optional 4-digit PIN lock.',
    '- Worker KYC: Workers upload an ID/passport photo and a live selfie on the Verification page. Super Admin reviews and verifies them before they can go online.',
    '- Order lifecycle & safety: Orders auto-match nearby verified online workers (5 -> 10 -> 15 km), offers have no forced expiry penalty, live GPS tracking starts only after acceptance, and an SOS button alerts trusted contacts and Super Admins immediately.',
    '- Privacy: Never invent personal names, phone numbers, or addresses. Never ask users for passwords, PINs, or API keys.',
    `Live platform snapshot: verified_workers=${stats.verifiedWorkers}, online_workers=${stats.onlineWorkers}, active_brigades=${stats.activeBrigades}, total_orders=${stats.totalOrders}.`,
  ].join('\n');
}

export function buildConversationContents(
  history: AssistantHistoryItem[] | undefined,
  message: string,
): Content[] {
  const contents: Content[] = [];
  if (Array.isArray(history)) {
    for (const item of history.slice(-6)) {
      const text = typeof item.content === 'string' ? item.content.trim() : '';
      if (!text) continue;
      const role = item.role === 'assistant' || item.role === 'model' ? 'model' : 'user';
      if (contents.length === 0 && role === 'model') continue;
      contents.push({
        role,
        parts: [{ text: text.slice(0, 1000) }],
      });
    }
  }
  contents.push({
    role: 'user',
    parts: [{ text: message }],
  });
  return contents;
}

export class GeminiConfigError extends Error {
  readonly statusCode: number;

  constructor(message: string, statusCode = 503) {
    super(message);
    this.name = 'GeminiConfigError';
    this.statusCode = statusCode;
  }
}

export function isGeminiAuthKeyError(err: unknown): boolean {
  const raw = err instanceof Error ? err.message : String(err ?? '');
  const lower = raw.toLowerCase();
  const status =
    err && typeof err === 'object' && 'status' in err
      ? String((err as { status: unknown }).status)
      : '';
  return (
    lower.includes('api_key_invalid') ||
    lower.includes('api key not valid') ||
    (lower.includes('invalid_argument') && lower.includes('api key')) ||
    lower.includes('permission_denied') ||
    status === '401' ||
    status === '403' ||
    lower.includes('"code":401') ||
    lower.includes('"code":403')
  );
}

export interface GeminiAttempt {
  vertexai: boolean;
  model: string;
  useThinkingConfig: boolean;
}

export function getAssistantAttempts(apiKey: string): GeminiAttempt[] {
  // AQ.* keys are Google Cloud / Vertex AI Express API keys; AIza* keys use Gemini Developer API.
  if (isVertexExpressApiKey(apiKey)) {
    return [
      { vertexai: true, model: GEMINI_VERTEX_COMPAT_MODEL, useThinkingConfig: false },
      { vertexai: true, model: GEMINI_ASSISTANT_MODEL, useThinkingConfig: true },
      { vertexai: true, model: GEMINI_EXPRESS_FALLBACK_MODEL, useThinkingConfig: true },
      { vertexai: false, model: GEMINI_ASSISTANT_MODEL, useThinkingConfig: true },
    ];
  }
  return [
    { vertexai: false, model: GEMINI_ASSISTANT_MODEL, useThinkingConfig: true },
    { vertexai: false, model: GEMINI_EXPRESS_FALLBACK_MODEL, useThinkingConfig: true },
    { vertexai: false, model: GEMINI_VERTEX_COMPAT_MODEL, useThinkingConfig: false },
  ];
}

export type GeminiCallerFn = (params: {
  apiKey: string;
  vertexai: boolean;
  model: string;
  contents: Content[];
  systemInstruction: string;
  useThinkingConfig: boolean;
}) => Promise<{
  text?: string;
  usageMetadata?: {
    promptTokenCount?: number;
    candidatesTokenCount?: number;
    totalTokenCount?: number;
  };
}>;

async function callGeminiOnce(params: {
  apiKey: string;
  vertexai: boolean;
  model: string;
  contents: Content[];
  systemInstruction: string;
  useThinkingConfig: boolean;
}) {
  const ai = new GoogleGenAI({
    apiKey: params.apiKey,
    ...(params.vertexai ? { vertexai: true } : {}),
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  return ai.models.generateContent({
    model: params.model,
    contents: params.contents,
    config: params.useThinkingConfig
      ? {
          systemInstruction: params.systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        }
      : {
          systemInstruction: params.systemInstruction,
        },
  });
}

export function isGeminiQuotaError(err: unknown): boolean {
  const raw = err instanceof Error ? err.message : String(err ?? '');
  const lower = raw.toLowerCase();
  const status =
    err && typeof err === 'object' && 'status' in err
      ? String((err as { status: unknown }).status)
      : '';
  return (
    status === '429' ||
    lower.includes('resource_exhausted') ||
    lower.includes('"code":429') ||
    lower.includes('quota')
  );
}

export async function generateGeminiAssistantReply(
  params: {
    message: string;
    lang: string;
    history?: AssistantHistoryItem[];
    db: AppDatabase;
  },
  caller: GeminiCallerFn = callGeminiOnce,
): Promise<{
  engine: string;
  model: string;
  lang: string;
  reply: string;
  latency_ms: number;
  usage: { prompt_tokens: number; completion_tokens: number; total_tokens: number };
  grounded_stats: Record<string, unknown>;
  generated_at: string;
}> {
  const apiKeys = getConfiguredGeminiApiKeys();
  if (apiKeys.length === 0) {
    throw new GeminiConfigError(
      params.lang === 'ru'
        ? 'Ключ GEMINI_API_KEY не настроен на сервере. Укажите действительный ключ Gemini API (или резервный GEMINI_API_KEY_2) в Settings > Secrets.'
        : params.lang === 'en'
          ? 'GEMINI_API_KEY is not configured on the server. Please set a valid Gemini API key (and optional backup GEMINI_API_KEY_2) in Settings > Secrets.'
          : 'AI Yordamchi uchun serverda GEMINI_API_KEY ulanmagan. Settings > Secrets bo‘limiga Google AI Studio API kalitini (hamda zaxira uchun GEMINI_API_KEY_2 ni) kiriting.',
      503,
    );
  }

  const startedAt = Date.now();
  const stats = collectGroundedStats(params.db);
  const systemInstruction = buildPlatformSystemInstruction(params.lang, stats);
  const contents = buildConversationContents(params.history, params.message);

  let lastErr: unknown = null;
  let usedModel = GEMINI_ASSISTANT_MODEL;
  let response: Awaited<ReturnType<GeminiCallerFn>> | null = null;

  for (let keyIdx = 0; keyIdx < apiKeys.length; keyIdx += 1) {
    const apiKey = apiKeys[keyIdx];
    const attempts = getAssistantAttempts(apiKey);
    const authRejectedModes = new Set<boolean>();

    for (const attempt of attempts) {
      // Never spam the API across multiple models in the same mode once the key itself was rejected.
      if (authRejectedModes.has(attempt.vertexai)) {
        continue;
      }
      try {
        usedModel = attempt.model;
        response = await caller({
          apiKey,
          vertexai: attempt.vertexai,
          model: attempt.model,
          contents,
          systemInstruction,
          useThinkingConfig: attempt.useThinkingConfig,
        });
        lastErr = null;
        break;
      } catch (err) {
        lastErr = err;
        if (isGeminiAuthKeyError(err)) {
          authRejectedModes.add(attempt.vertexai);
          continue;
        }
        // If quota is exhausted and a backup key is available, switch to the next key immediately.
        if (isGeminiQuotaError(err) && keyIdx + 1 < apiKeys.length) {
          break;
        }
      }
    }

    if (response) {
      break;
    }

    if (keyIdx + 1 < apiKeys.length) {
      console.warn(
        `[Gemini Assistant] Key slot #${keyIdx + 1} failed (${usedModel}); falling back to backup key #${keyIdx + 2}.`,
      );
    }
  }

  if (!response) {
    const raw = lastErr instanceof Error ? lastErr.message : String(lastErr ?? 'Gemini API error');
    const errStatus =
      lastErr && typeof lastErr === 'object' && 'status' in lastErr
        ? String((lastErr as { status: unknown }).status)
        : '';
    if (isGeminiAuthKeyError(lastErr)) {
      console.warn(
        `[Gemini Assistant] All configured Gemini API keys rejected (${errStatus || '400/403'}). Update GEMINI_API_KEY / GEMINI_API_KEY_2 in Settings > Secrets.`,
      );
      throw new GeminiConfigError(
        params.lang === 'ru'
          ? `Настроенные ключи GEMINI_API_KEY / GEMINI_API_KEY_2 недействительны или нет доступа (${errStatus || '400'}). Проверьте ключи в Settings > Secrets.`
          : params.lang === 'en'
            ? `Configured GEMINI_API_KEY / GEMINI_API_KEY_2 failed authorization (${errStatus || '400'}). Please check your keys in Settings > Secrets.`
            : `Ulangan GEMINI_API_KEY / GEMINI_API_KEY_2 kalitlari yaroqsiz yoki ruxsati yo‘q (${errStatus || '400'}). Settings > Secrets bo‘limini tekshiring.`,
        503,
      );
    }
    if (isGeminiQuotaError(lastErr)) {
      console.warn('[Gemini Assistant] Gemini API quota exhausted (429) across configured keys.');
      throw new GeminiConfigError(
        params.lang === 'ru'
          ? 'Превышена квота Gemini API для настроенных ключей. Попробуйте позже или добавьте резервный GEMINI_API_KEY_2 в Settings > Secrets.'
          : params.lang === 'en'
            ? 'Gemini API quota exceeded across configured keys. Please retry shortly or add a backup GEMINI_API_KEY_2 in Settings > Secrets.'
            : 'Sozlangan Gemini API kalitlari bo‘yicha limit tugadi. Birozdan so‘ng qayta urinib ko‘ring yoki Settings > Secrets bo‘limiga zaxira GEMINI_API_KEY_2 qo‘shing.',
        429,
      );
    }
    console.warn(`[Gemini Assistant] upstream request failed (${usedModel}):`, raw.slice(0, 200));
    throw lastErr instanceof Error ? lastErr : new Error(raw);
  }

  const reply = (response.text ?? '').trim();
  if (!reply) {
    throw new Error('Empty response from Gemini');
  }

  const usageMeta = response.usageMetadata;
  const promptTokens = Number(usageMeta?.promptTokenCount ?? 0);
  const completionTokens = Number(usageMeta?.candidatesTokenCount ?? 0);
  const totalTokens = Number(usageMeta?.totalTokenCount ?? promptTokens + completionTokens);

  return {
    engine: 'Gemini API',
    model: usedModel,
    lang: params.lang,
    reply,
    latency_ms: Date.now() - startedAt,
    usage: {
      prompt_tokens: promptTokens,
      completion_tokens: completionTokens,
      total_tokens: totalTokens,
    },
    grounded_stats: stats as unknown as Record<string, unknown>,
    generated_at: new Date().toISOString(),
  };
}

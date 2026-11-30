import { GoogleGenAI, ThinkingLevel, type Content } from '@google/genai';
import type { AppDatabase } from './db';

export const GEMINI_ASSISTANT_MODEL = 'gemini-4-hydrogen';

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

export function getConfiguredGeminiApiKey(): string | null {
  const key = process.env.GEMINI_API_KEY?.trim() || '';
  if (!key || key.toLowerCase() === 'none') return null;
  return key;
}

export function hasGeminiApiKey(): boolean {
  return getConfiguredGeminiApiKey() !== null;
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
    'You are "AI Yordamchi" (Mehrli Assistant), the 24/7 smart support assistant for the "Mehrli Qo‘llar" platform in Samarkand / Uzbekistan.',
    languageGuide,
    'Platform facts you MUST rely on accurately:',
    '- Purpose: Safe, map-first digital labor marketplace connecting KYC-verified women workers with households and organizations.',
    '- 6 core services: Bola parvarishi (Childcare), Uy tozalash (House cleaning), Mehmonxona tozalash (Hotel cleaning), Chilla parvarishi (Postpartum care), Keksalar parvarishi (Elder care), Boshqa uy xizmatlari (Other home services — requires a short note of 3+ chars).',
    '- Duration tariffs (base rates per worker): Soatlik (Hourly) = 50,000 so‘m, Yarim kun (Half day) = 180,000 so‘m, To‘liq kun (Full day) = 320,000 so‘m.',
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
      // Ensure conversation starts with a user turn when providing prior history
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

export async function generateGeminiAssistantReply(params: {
  message: string;
  lang: string;
  history?: AssistantHistoryItem[];
  db: AppDatabase;
}): Promise<{
  engine: string;
  model: string;
  lang: string;
  reply: string;
  latency_ms: number;
  usage: { prompt_tokens: number; completion_tokens: number; total_tokens: number };
  grounded_stats: Record<string, unknown>;
  generated_at: string;
}> {
  const apiKey = getConfiguredGeminiApiKey();
  if (!apiKey) {
    throw new GeminiConfigError(
      params.lang === 'ru'
        ? 'Ключ GEMINI_API_KEY не настроен на сервере. Проверьте раздел Settings > Secrets.'
        : params.lang === 'en'
          ? 'GEMINI_API_KEY is not configured on the server. Please check Settings > Secrets.'
          : 'AI Yordamchi uchun serverda GEMINI_API_KEY ulanmagan. Settings > Secrets bo‘limidan API kalitni tekshiring.',
      503,
    );
  }

  const startedAt = Date.now();
  const stats = collectGroundedStats(params.db);
  const systemInstruction = buildPlatformSystemInstruction(params.lang, stats);
  const contents = buildConversationContents(params.history, params.message);

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  try {
    const response = await ai.models.generateContent({
      model: GEMINI_ASSISTANT_MODEL,
      contents,
      config: {
        systemInstruction,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });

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
      model: GEMINI_ASSISTANT_MODEL,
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
  } catch (err) {
    const raw = err instanceof Error ? err.message : String(err);
    const lower = raw.toLowerCase();
    if (
      lower.includes('api_key_invalid') ||
      lower.includes('api key not valid') ||
      lower.includes('permission_denied') ||
      lower.includes('403') ||
      lower.includes('401')
    ) {
      throw new GeminiConfigError(
        params.lang === 'ru'
          ? 'Недействительный GEMINI_API_KEY. Проверьте ключ в Settings > Secrets.'
          : params.lang === 'en'
            ? 'Invalid GEMINI_API_KEY. Please verify the key in Settings > Secrets.'
            : 'GEMINI_API_KEY noto‘g‘ri yoki ruxsati yo‘q. Settings > Secrets bo‘limidan kalitni tekshiring.',
        502,
      );
    }
    if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
      throw new GeminiConfigError(
        params.lang === 'ru'
          ? 'Превышена квота Gemini API. Попробуйте чуть позже или проверьте Settings > Secrets.'
          : params.lang === 'en'
            ? 'Gemini API quota exceeded. Please try again shortly or check Settings > Secrets.'
            : 'Gemini API limiti tugadi. Birozdan so‘ng qayta urinib ko‘ring yoki Settings > Secrets bo‘limini tekshiring.',
        429,
      );
    }
    throw err;
  }
}

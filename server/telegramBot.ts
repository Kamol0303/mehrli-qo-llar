import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs';
import https from 'node:https';
import { basename, dirname, extname, resolve } from 'node:path';
import type { AppDatabase } from './db';
import {
  generateGeminiAssistantReply,
  hasGeminiApiKey,
  type AssistantHistoryItem,
} from './geminiAssistant';

interface TgUser {
  id: number;
  is_bot?: boolean;
  first_name?: string;
  last_name?: string;
  username?: string;
}

interface TgChat {
  id: number;
  type: 'private' | 'group' | 'supergroup' | 'channel';
  title?: string;
  username?: string;
}

interface TgPhotoSize {
  file_id: string;
  file_size?: number;
  width: number;
  height: number;
}

interface TgDocument {
  file_id: string;
  file_name?: string;
  mime_type?: string;
  file_size?: number;
}

interface TgMediaFile {
  file_id: string;
  mime_type?: string;
  file_size?: number;
}

interface TgMessage {
  message_id: number;
  date?: number;
  from?: TgUser;
  chat: TgChat;
  text?: string;
  caption?: string;
  photo?: TgPhotoSize[];
  document?: TgDocument;
  voice?: TgMediaFile;
  audio?: TgDocument;
  video?: TgMediaFile;
  sticker?: { file_id: string; emoji?: string };
  reply_to_message?: { from?: TgUser; text?: string };
}

interface TgUpdate {
  update_id: number;
  message?: TgMessage;
  edited_message?: TgMessage;
}

interface DownloadedMedia {
  mediaType: string;
  mediaPath: string;
  fileName: string;
}

let activePollerStarted = false;

const LOG_FILE_PATH = resolve(process.cwd(), 'data', 'telegram-chat.log');
const FILES_DIR_PATH = resolve(process.cwd(), 'data', 'telegram-files');
const MAX_BOT_DOWNLOAD_BYTES = 20 * 1024 * 1024;

function ensureTelegramStorage(db: AppDatabase) {
  db.sqlite.exec(`
    CREATE TABLE IF NOT EXISTS telegram_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      update_id INTEGER UNIQUE,
      chat_id TEXT NOT NULL,
      chat_type TEXT NOT NULL,
      chat_title TEXT,
      message_id INTEGER NOT NULL,
      sender_id TEXT,
      sender_name TEXT NOT NULL,
      sender_username TEXT,
      text TEXT NOT NULL,
      media_type TEXT,
      media_path TEXT,
      file_name TEXT,
      telegram_date TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_tg_msg_chat ON telegram_messages(chat_id, id);
    CREATE INDEX IF NOT EXISTS idx_tg_msg_created ON telegram_messages(created_at);
  `);

  const cols = db.sqlite
    .prepare('PRAGMA table_info(telegram_messages)')
    .all() as Array<{ name?: string }>;
  const existing = new Set(cols.map((c) => String(c.name || '')));
  if (!existing.has('media_type')) {
    db.sqlite.exec('ALTER TABLE telegram_messages ADD COLUMN media_type TEXT');
  }
  if (!existing.has('media_path')) {
    db.sqlite.exec('ALTER TABLE telegram_messages ADD COLUMN media_path TEXT');
  }
  if (!existing.has('file_name')) {
    db.sqlite.exec('ALTER TABLE telegram_messages ADD COLUMN file_name TEXT');
  }

  mkdirSync(dirname(LOG_FILE_PATH), { recursive: true });
  mkdirSync(FILES_DIR_PATH, { recursive: true });
}

function sanitizeFileName(raw: string, fallbackExt = ''): string {
  const base = basename(raw || 'file').replace(/[^a-zA-Z0-9._-]/g, '_');
  const clean = base.replace(/^_+|_+$/g, '') || 'file';
  if (!extname(clean) && fallbackExt) {
    return `${clean}${fallbackExt.startsWith('.') ? fallbackExt : `.${fallbackExt}`}`;
  }
  return clean.slice(0, 100);
}

function formatSenderName(user?: TgUser): string {
  if (!user) return 'Noma’lum';
  const full = [user.first_name, user.last_name].filter(Boolean).join(' ').trim();
  if (full) return full;
  if (user.username) return `@${user.username}`;
  return String(user.id);
}

function httpsRequestBuffer(
  urlStr: string,
  options: { method?: 'GET' | 'POST'; body?: string; timeoutMs?: number } = {},
): Promise<{ statusCode: number; body: Buffer }> {
  return new Promise((resolvePromise, rejectPromise) => {
    const url = new URL(urlStr);
    const method = options.method ?? 'GET';
    const payload = options.body ? Buffer.from(options.body, 'utf8') : null;
    const timeoutMs = options.timeoutMs ?? 25000;

    const req = https.request(
      {
        protocol: url.protocol,
        hostname: url.hostname,
        port: url.port || 443,
        path: `${url.pathname}${url.search}`,
        method,
        family: 4,
        timeout: timeoutMs,
        headers: payload
          ? {
              'Content-Type': 'application/json',
              'Content-Length': String(payload.length),
              Connection: 'close',
            }
          : { Connection: 'close' },
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on('data', (chunk: Buffer) => chunks.push(chunk));
        res.on('end', () => {
          resolvePromise({
            statusCode: res.statusCode ?? 0,
            body: Buffer.concat(chunks),
          });
        });
        res.on('error', rejectPromise);
      },
    );

    req.on('timeout', () => {
      req.destroy(new Error(`Request timed out after ${timeoutMs}ms`));
    });
    req.on('error', rejectPromise);

    if (payload) {
      req.write(payload);
    }
    req.end();
  });
}

async function tgApi<T = unknown>(
  token: string,
  method: string,
  body?: Record<string, unknown>,
  timeoutMs = 25000,
): Promise<{ ok: boolean; result?: T; description?: string; error_code?: number }> {
  const { statusCode, body: rawBuf } = await httpsRequestBuffer(
    `https://api.telegram.org/bot${token}/${method}`,
    {
      method: body ? 'POST' : 'GET',
      body: body ? JSON.stringify(body) : undefined,
      timeoutMs,
    },
  );
  const rawText = rawBuf.toString('utf8');
  try {
    return JSON.parse(rawText) as {
      ok: boolean;
      result?: T;
      description?: string;
      error_code?: number;
    };
  } catch {
    return {
      ok: false,
      error_code: statusCode || 500,
      description: `Invalid response from Telegram (HTTP ${statusCode})`,
    };
  }
}

async function downloadTelegramMedia(
  token: string,
  updateId: number,
  msg: TgMessage,
): Promise<DownloadedMedia | null> {
  let mediaType = '';
  let fileId = '';
  let preferredName = '';
  let fileSize = 0;

  if (msg.photo && msg.photo.length > 0) {
    const largest = msg.photo[msg.photo.length - 1];
    mediaType = 'photo';
    fileId = largest.file_id;
    fileSize = largest.file_size || 0;
    preferredName = `photo_${msg.message_id}.jpg`;
  } else if (msg.document) {
    mediaType = 'document';
    fileId = msg.document.file_id;
    fileSize = msg.document.file_size || 0;
    preferredName = msg.document.file_name || `document_${msg.message_id}`;
  } else if (msg.voice) {
    mediaType = 'voice';
    fileId = msg.voice.file_id;
    fileSize = msg.voice.file_size || 0;
    preferredName = `voice_${msg.message_id}.ogg`;
  } else if (msg.audio) {
    mediaType = 'audio';
    fileId = msg.audio.file_id;
    fileSize = msg.audio.file_size || 0;
    preferredName = msg.audio.file_name || `audio_${msg.message_id}.mp3`;
  } else if (msg.video) {
    mediaType = 'video';
    fileId = msg.video.file_id;
    fileSize = msg.video.file_size || 0;
    preferredName = `video_${msg.message_id}.mp4`;
  }

  if (!fileId) return null;
  if (fileSize > MAX_BOT_DOWNLOAD_BYTES) {
    return {
      mediaType,
      mediaPath: '',
      fileName: `${preferredName} (>20MB limit)`,
    };
  }

  try {
    const info = await tgApi<{ file_path?: string }>(token, 'getFile', { file_id: fileId });
    if (!info.ok || !info.result?.file_path) return null;

    const remotePath = info.result.file_path;
    const remoteExt = extname(remotePath);
    const safeName = sanitizeFileName(preferredName, remoteExt);
    const localFileName = `${updateId}_${safeName}`;
    const absPath = resolve(FILES_DIR_PATH, localFileName);
    const relPath = `data/telegram-files/${localFileName}`;

    const fileRes = await httpsRequestBuffer(
      `https://api.telegram.org/file/bot${token}/${remotePath}`,
      { method: 'GET', timeoutMs: 45000 },
    );
    if (fileRes.statusCode < 200 || fileRes.statusCode >= 300) return null;
    writeFileSync(absPath, fileRes.body);

    return {
      mediaType,
      mediaPath: relPath,
      fileName: safeName,
    };
  } catch (err) {
    console.warn(
      '[Telegram Bot] Media download failed:',
      err instanceof Error ? err.message : String(err),
    );
    return null;
  }
}

function persistTelegramMessage(
  db: AppDatabase,
  updateId: number,
  msg: TgMessage,
  content: string,
  media: DownloadedMedia | null,
  isEdited: boolean,
) {
  const chatId = String(msg.chat.id);
  const chatType = msg.chat.type;
  const chatTitle =
    msg.chat.title || (msg.chat.username ? `@${msg.chat.username}` : 'Shaxsiy chat');
  const senderId = msg.from ? String(msg.from.id) : null;
  const senderName = formatSenderName(msg.from);
  const senderUsername = msg.from?.username ? `@${msg.from.username}` : null;
  const telegramDate = msg.date
    ? new Date(msg.date * 1000).toISOString()
    : new Date().toISOString();
  const createdAt = new Date().toISOString();

  const mediaTag = media
    ? media.mediaPath
      ? `[${media.mediaType}: ${media.mediaPath}]`
      : `[${media.mediaType}: ${media.fileName}]`
    : '';
  const combined = [isEdited ? '[Tahrirlangan]' : '', content, mediaTag]
    .filter(Boolean)
    .join(' ')
    .trim();

  try {
    const result = db.sqlite
      .prepare(
        `INSERT OR IGNORE INTO telegram_messages (
           update_id, chat_id, chat_type, chat_title, message_id,
           sender_id, sender_name, sender_username, text,
           media_type, media_path, file_name, telegram_date, created_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        updateId,
        chatId,
        chatType,
        chatTitle,
        msg.message_id,
        senderId,
        senderName,
        senderUsername,
        combined,
        media?.mediaType ?? null,
        media?.mediaPath || null,
        media?.fileName ?? null,
        telegramDate,
        createdAt,
      );

    if (result.changes > 0) {
      const who = senderUsername ? `${senderName} (${senderUsername})` : senderName;
      const singleLine = combined.replace(/\s+/g, ' ').trim();
      const logLine = `[${telegramDate}] [${chatType}: ${chatTitle} (${chatId})] ${who}: ${singleLine}\n`;
      appendFileSync(LOG_FILE_PATH, logLine, 'utf8');
    }
  } catch (err) {
    console.warn(
      '[Telegram Bot] Persist error:',
      err instanceof Error ? err.message : String(err),
    );
  }
}

function getRecentChatLines(db: AppDatabase, chatId: number, limit = 25): string[] {
  try {
    const rows = db.sqlite
      .prepare(
        `SELECT sender_name, text
         FROM telegram_messages
         WHERE chat_id = ?
         ORDER BY id DESC
         LIMIT ?`,
      )
      .all(String(chatId), limit) as Array<{ sender_name: string; text: string }>;
    return rows.reverse().map((r) => `${r.sender_name}: ${r.text.slice(0, 400)}`);
  } catch {
    return [];
  }
}

function buildStatsMessage(db: AppDatabase): string {
  const users = db.listUsers();
  const workers = users.filter((u) => u.role === 'worker');
  const verifiedWorkers = workers.filter((u) => u.isVerified);
  const employers = users.filter((u) => u.role === 'employer');
  const jobs = db.listJobs();
  const openJobs = jobs.filter((j) => j.status === 'open' || j.status === 'active');
  const contracts = db.listContracts();

  return [
    'Mehrli Qo‘llar — Joriy Platforma Holati:',
    '',
    `• Jami foydalanuvchilar: ${users.length}`,
    `• Ishchi ayollar: ${workers.length} (tasdiqlangan: ${verifiedWorkers.length})`,
    `• Ish beruvchilar: ${employers.length}`,
    `• Jami e’lonlar: ${jobs.length} (faol: ${openJobs.length})`,
    `• Shartnomalar: ${contracts.length}`,
    '• Monetizatsiya: Faqat ish beruvchilar uchun pullik (10K / 20K / 30K reklama va 100K / 300K obuna). Ishchilar uchun 100% BEPUL (0 UZS).',
  ].join('\n');
}

function buildTariffMessage(): string {
  return [
    'Mehrli Qo‘llar — Rasmiy Tariflar (UZS):',
    '',
    'Reklama / TOP xizmatlar (e’londan oldin):',
    '• 24 soat TOP — 10 000 so‘m',
    '• Hududiy Highlight — 20 000 so‘m',
    '• Banner + Push xabar — 30 000 so‘m',
    '',
    'Oylik obunalar (ish beruvchilar uchun):',
    '• Standard — 100 000 so‘m/oy (1 200 000 so‘m/yil)',
    '• Premium — 300 000 so‘m/oy (3 600 000 so‘m/yil)',
    '',
    'Ish izlovchi ayollar uchun: 0 so‘m (100% BEPUL).',
  ].join('\n');
}

function parseCommand(rawText: string, botUsername: string): { cmd: string; arg: string } | null {
  const trimmed = rawText.trim();
  if (!trimmed.startsWith('/')) return null;
  const firstSpace = trimmed.search(/\s/);
  const head = firstSpace === -1 ? trimmed : trimmed.slice(0, firstSpace);
  const arg = firstSpace === -1 ? '' : trimmed.slice(firstSpace).trim();
  const [cmdPart, targetBot] = head.split('@');
  if (targetBot && botUsername && targetBot.toLowerCase() !== botUsername.toLowerCase()) {
    return null;
  }
  return { cmd: cmdPart.toLowerCase(), arg };
}

export function initTelegramBot(db: AppDatabase) {
  const token = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
  if (!token) {
    console.log('[Telegram Bot] TELEGRAM_BOT_TOKEN is not set; skipping Telegram poller.');
    return null;
  }

  ensureTelegramStorage(db);

  if (activePollerStarted) {
    return { active: true };
  }
  activePollerStarted = true;

  const chatHistory = new Map<number, AssistantHistoryItem[]>();
  let stopped = false;
  let offset = 0;
  let botUsername = (process.env.TELEGRAM_BOT_USERNAME || 'MehrliQollarbot_bot').replace(/^@/, '');
  let botId = 0;

  async function sendReply(chatId: number, text: string, replyToMessageId?: number) {
    const safeText = text.slice(0, 4000);
    await tgApi(token, 'sendMessage', {
      chat_id: chatId,
      text: safeText,
      ...(replyToMessageId ? { reply_to_message_id: replyToMessageId } : {}),
    });
  }

  async function handleMessage(updateId: number, msg: TgMessage, isEdited: boolean) {
    if (msg.from?.is_bot) return;

    const textOrCaption = (msg.text || msg.caption || '').trim();
    const hasMedia = Boolean(msg.photo?.length || msg.document || msg.voice || msg.audio || msg.video);
    if (!textOrCaption && !hasMedia) return;

    const media = hasMedia ? await downloadTelegramMedia(token, updateId, msg) : null;
    persistTelegramMessage(db, updateId, msg, textOrCaption, media, isEdited);

    if (isEdited) return;

    const chatId = msg.chat.id;
    const isPrivate = msg.chat.type === 'private';

    if (!textOrCaption) {
      if (isPrivate && media?.mediaPath) {
        await sendReply(chatId, `Qabul qilindi va saqlandi: ${media.mediaPath}`);
      }
      return;
    }

    const parsed = parseCommand(textOrCaption, botUsername);
    const senderName = formatSenderName(msg.from);

    const mentionRegex = botUsername ? new RegExp(`@${botUsername}\\b`, 'i') : null;
    const isMention = Boolean(mentionRegex && mentionRegex.test(textOrCaption));
    const isReplyToBot = Boolean(botId && msg.reply_to_message?.from?.id === botId);

    // In groups, stay silent on normal chatter unless explicitly invoked
    if (!isPrivate && !parsed && !isMention && !isReplyToBot) {
      return;
    }

    if (parsed?.cmd === '/start' || parsed?.cmd === '/help') {
      await sendReply(
        chatId,
        [
          'Assalomu alaykum! Men "Mehrli Qo‘llar" loyihasining yordamchi botiman.',
          '',
          'Mavjud buyruqlar:',
          '• /stats — Platformaning hozirgi real statistikasi',
          '• /tarif — Amaldagi narxlar va obunalar',
          '• /ai <savol> — Guruh suhbati va loyiha bo‘yicha AI javob',
          '',
          'Barcha matnlar, rasmlar va fayllar (20 MB gacha) avtomatik data/telegram-files/ hamda bazaga saqlab boriladi.',
        ].join('\n'),
        isPrivate ? undefined : msg.message_id,
      );
      return;
    }

    if (parsed?.cmd === '/stats' || (isPrivate && textOrCaption.toLowerCase() === 'statistika')) {
      await sendReply(chatId, buildStatsMessage(db), isPrivate ? undefined : msg.message_id);
      return;
    }

    if (
      parsed?.cmd === '/tarif' ||
      parsed?.cmd === '/tariflar' ||
      (isPrivate && ['tarif', 'tariflar', 'narx', 'narxlar'].includes(textOrCaption.toLowerCase()))
    ) {
      await sendReply(chatId, buildTariffMessage(), isPrivate ? undefined : msg.message_id);
      return;
    }

    let question = textOrCaption;
    if (parsed?.cmd === '/ai') {
      question = parsed.arg || 'Guruhda nimalar muhokama qilindi va loyiha holati qanday?';
    } else if (mentionRegex) {
      question = textOrCaption.replace(mentionRegex, '').trim() || 'Loyiha holati qanday?';
    }

    const recentGroupNotes = getRecentChatLines(db, chatId, 25);
    const contextualQuestion =
      recentGroupNotes.length > 0
        ? `Telegram chatdagi so'nggi xabarlar:\n${recentGroupNotes.join('\n')}\n\n${senderName}ning savoli: ${question}`
        : question;

    if (hasGeminiApiKey()) {
      try {
        const history = chatHistory.get(chatId) ?? [];
        const aiResult = await generateGeminiAssistantReply({
          message: contextualQuestion,
          lang: 'uz',
          history,
          db,
        });
        const updatedHistory = [
          ...history,
          { role: 'user', content: question },
          { role: 'assistant', content: aiResult.reply },
        ].slice(-10);
        chatHistory.set(chatId, updatedHistory);
        await sendReply(chatId, aiResult.reply, isPrivate ? undefined : msg.message_id);
        return;
      } catch (err) {
        console.warn(
          '[Telegram Bot] Gemini reply fallback:',
          err instanceof Error ? err.message : String(err),
        );
      }
    }

    const recentCount = recentGroupNotes.length;
    const savedMediaNote = media?.mediaPath ? `\nSaqlangan fayl: ${media.mediaPath}` : '';
    await sendReply(
      chatId,
      `${buildStatsMessage(db)}${savedMediaNote}\n\nSaqlangan chat xabarlari: ${recentCount} ta\nSavolingiz: "${question}"\nTezkor buyruqlar: /stats, /tarif, /ai <savol>`,
      isPrivate ? undefined : msg.message_id,
    );
  }

  async function pollLoop() {
    let initialized = false;
    let consecutiveNetworkErrors = 0;

    async function ensureStartupMetadata() {
      if (initialized) return;
      const me = await tgApi<TgUser>(token, 'getMe', undefined, 15000);
      if (me.ok && me.result) {
        botId = me.result.id;
        if (me.result.username) botUsername = me.result.username;
      }
      await tgApi(token, 'deleteWebhook', { drop_pending_updates: false }, 15000);
      initialized = true;
      console.log(`[Telegram Bot] Polling & media logging active for @${botUsername}`);
    }

    while (!stopped) {
      try {
        await ensureStartupMetadata();

        const resp = await tgApi<TgUpdate[]>(
          token,
          'getUpdates',
          {
            offset,
            timeout: 15,
            allowed_updates: ['message', 'edited_message'],
          },
          25000,
        );

        consecutiveNetworkErrors = 0;

        if (!resp.ok) {
          if (resp.error_code === 409) {
            await new Promise((r) => setTimeout(r, 4000));
            continue;
          }
          console.log('[Telegram Bot] getUpdates retry:', resp.description || resp.error_code);
          await new Promise((r) => setTimeout(r, 3000));
          continue;
        }

        const updates = resp.result || [];
        for (const update of updates) {
          offset = Math.max(offset, update.update_id + 1);
          const msg = update.message || update.edited_message;
          if (msg) {
            await handleMessage(update.update_id, msg, Boolean(update.edited_message)).catch((err) => {
              console.log(
                '[Telegram Bot] handleMessage notice:',
                err instanceof Error ? err.message : String(err),
              );
            });
          }
        }
      } catch (err) {
        consecutiveNetworkErrors += 1;
        const backoffMs = Math.min(30000, 2000 * consecutiveNetworkErrors);
        if (consecutiveNetworkErrors === 5 || consecutiveNetworkErrors % 15 === 0) {
          console.log(
            `[Telegram Bot] Reconnecting (${consecutiveNetworkErrors}): ${err instanceof Error ? err.message : String(err)}`,
          );
        }
        await new Promise((r) => setTimeout(r, backoffMs));
      }
    }
  }

  void pollLoop();

  return {
    stop() {
      stopped = true;
      activePollerStarted = false;
    },
  };
}

import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { basename } from 'node:path';
import type { Request, Response, Router } from 'express';
import type { AppDatabase, UserRole } from './db';
import { aiBridge } from './aiBridge';
import {
  GeminiConfigError,
  generateGeminiAssistantReply,
  hasGeminiApiKey,
} from './geminiAssistant';

export interface AiRouteContext {
  db: AppDatabase;
  getAuth: (req: Request) => { userId: string; role: UserRole; email?: string | null } | null;
  requireAuth: (req: Request, res: Response) => { userId: string; role: UserRole; email?: string | null } | null;
}

const SAFE_FILENAME_REGEX = /^[a-zA-Z0-9._-]{1,120}$/;

function createRateLimiter(maxPerMinute: number) {
  const buckets = new Map<string, { count: number; resetAt: number }>();
  return (key: string): boolean => {
    const now = Date.now();
    const entry = buckets.get(key);
    if (!entry || entry.resetAt <= now) {
      buckets.set(key, { count: 1, resetAt: now + 60_000 });
      return true;
    }
    if (entry.count >= maxPerMinute) return false;
    entry.count += 1;
    return true;
  };
}

const checkChatRate = createRateLimiter(12);
const checkOcrRate = createRateLimiter(20);

function parseUploadKeyFromPrivateUrl(url: string): { ownerId: string; filename: string; key: string } | null {
  const trimmed = url.trim();
  const match = trimmed.match(/^\/api\/uploads\/private\/([^/]+)\/([^/?#]+)$/);
  if (!match) return null;
  const ownerId = basename(match[1]);
  const filename = basename(match[2]);
  if (ownerId !== match[1] || filename !== match[2] || !SAFE_FILENAME_REGEX.test(filename)) {
    return null;
  }
  return { ownerId, filename, key: `${ownerId}/${filename}` };
}

function recordModelRun(
  db: AppDatabase,
  modelType: string,
  status: string,
  summary: Record<string, unknown>,
  createdBy: string | null,
): void {
  try {
    db.sqlite
      .prepare(
        `INSERT INTO ai_model_runs (id, model_type, status, summary_json, created_by, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
      )
      .run(randomUUID(), modelType, status, JSON.stringify(summary), createdBy, new Date().toISOString());
  } catch {
    /* non-fatal audit logging */
  }
}

export function attachAiRoutes(router: Router, ctx: AiRouteContext): void {
  const { db, getAuth, requireAuth } = ctx;

  const requireSuperAdmin = (req: Request, res: Response) => {
    const auth = requireAuth(req, res);
    if (!auth) return null;
    if (auth.role !== 'super_admin') {
      res.status(403).json({ message: 'Faqat Super Admin ushbu AI/ML moduliga kira oladi' });
      return null;
    }
    return auth;
  };

  // 1. Live AI/ML engine health + DB metrics (Super Admin)
  router.get('/ai/status', async (req, res) => {
    const auth = requireSuperAdmin(req, res);
    if (!auth) return;

    try {
      const health = await aiBridge.getHealth();
      const ocrCount = Number(
        (db.sqlite.prepare('SELECT COUNT(*) AS c FROM ai_kyc_ocr_results').get() as { c: number } | undefined)?.c ?? 0,
      );
      const chatCount = Number(
        (db.sqlite.prepare('SELECT COUNT(*) AS c FROM ai_assistant_logs').get() as { c: number } | undefined)?.c ?? 0,
      );
      const recentRuns = (
        db.sqlite
          .prepare(
            `SELECT id, model_type, status, summary_json, created_by, created_at
             FROM ai_model_runs ORDER BY created_at DESC LIMIT 12`,
          )
          .all() as Array<{
          id: string;
          model_type: string;
          status: string;
          summary_json: string;
          created_by: string | null;
          created_at: string;
        }>
      ).map((r) => ({
        id: r.id,
        modelType: r.model_type,
        status: r.status,
        summary: (() => {
          try {
            return JSON.parse(r.summary_json);
          } catch {
            return {};
          }
        })(),
        createdBy: r.created_by,
        createdAt: r.created_at,
      }));

      res.json({
        ...health,
        dbStats: {
          ocrScans: ocrCount,
          assistantMessages: chatCount,
          recentRuns,
        },
      });
    } catch (err) {
      res.status(503).json({
        ok: false,
        message: err instanceof Error ? err.message : 'Python AI xizmati bilan aloqa uzildi',
      });
    }
  });

  // 2. Real XGBoost Matching Training (Super Admin)
  router.post('/ai/matching/train', async (req, res) => {
    const auth = requireSuperAdmin(req, res);
    if (!auth) return;

    try {
      const result = await aiBridge.trainMatching(db.dbPath);
      recordModelRun(
        db,
        'xgboost_matching',
        'success',
        {
          version: result.xgboost_version,
          validation_rmse: result.validation_rmse,
          validation_r2: result.validation_r2,
          samples: result.samples,
        },
        auth.userId,
      );
      res.json(result);
    } catch (err) {
      res.status(500).json({
        message: err instanceof Error ? err.message : 'XGBoost modelini o‘qitishda xatolik',
      });
    }
  });

  // 3. Real XGBoost Matching Prediction (Employer / Admin / Super Admin)
  router.post('/ai/matching/predict', async (req, res) => {
    const auth = requireAuth(req, res);
    if (!auth) return;
    if (!['employer', 'admin', 'super_admin'].includes(auth.role)) {
      return res.status(403).json({ message: 'AI matching faqat buyurtmachi va adminlar uchun ochiq' });
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const serviceType = typeof body.serviceType === 'string' && body.serviceType.trim()
      ? body.serviceType.trim()
      : 'house_cleaning';
    const lat = Number.isFinite(Number(body.lat)) ? Number(body.lat) : 39.6542;
    const lng = Number.isFinite(Number(body.lng)) ? Number(body.lng) : 66.9597;
    const orderMode = body.orderMode === 'brigade' ? 'brigade' : 'single';
    const limit = Math.max(1, Math.min(30, Number(body.limit) || 10));

    try {
      const result = await aiBridge.predictMatching({
        service_type: serviceType,
        lat,
        lng,
        order_mode: orderMode,
        limit,
        db_path: db.dbPath,
      });
      res.json(result);
    } catch (err) {
      res.status(500).json({
        message: err instanceof Error ? err.message : 'XGBoost bashoratida xatolik',
      });
    }
  });

  // 4. Real Meta Prophet + PyTorch LSTM Demand Forecasting (Super Admin)
  router.get('/ai/forecast/demand', async (req, res) => {
    const auth = requireSuperAdmin(req, res);
    if (!auth) return;

    const horizonRaw = Number(req.query.horizonDays ?? req.query.horizon_days ?? 14);
    const horizonDays = Number.isFinite(horizonRaw) ? Math.max(3, Math.min(30, Math.round(horizonRaw))) : 14;
    const serviceType =
      typeof req.query.serviceType === 'string' && req.query.serviceType.trim() && req.query.serviceType !== 'all'
        ? req.query.serviceType.trim()
        : null;
    const district =
      typeof req.query.district === 'string' && req.query.district.trim() && req.query.district !== 'all'
        ? req.query.district.trim()
        : null;

    try {
      const result = await aiBridge.forecastDemand({
        horizon_days: horizonDays,
        service_type: serviceType,
        district,
        db_path: db.dbPath,
      });
      recordModelRun(
        db,
        'prophet_lstm_forecast',
        'success',
        {
          horizonDays,
          serviceType: serviceType || 'all',
          district: district || 'all',
          sourceOrders: result.source_orders_count,
          lstmMeta: result.lstm_meta,
        },
        auth.userId,
      );
      res.json(result);
    } catch (err) {
      res.status(500).json({
        message: err instanceof Error ? err.message : 'Prophet + LSTM prognozida xatolik',
      });
    }
  });

  // 5. Real Tesseract OCR for KYC & Certificates (Owner or Super Admin)
  router.post('/ai/kyc/ocr', async (req, res) => {
    const auth = requireAuth(req, res);
    if (!auth) return;

    if (!checkOcrRate(auth.userId)) {
      return res.status(429).json({ message: 'Juda ko‘p OCR so‘rovlari. 1 daqiqadan so‘ng urinib ko‘ring.' });
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const verificationId = typeof body.verificationId === 'string' && body.verificationId.trim()
      ? body.verificationId.trim()
      : null;
    const uploadUrl = typeof body.uploadUrl === 'string' && body.uploadUrl.trim() ? body.uploadUrl.trim() : null;
    let imageBase64 = typeof body.imageBase64 === 'string' && body.imageBase64.trim() ? body.imageBase64.trim() : null;
    let targetUserId = auth.userId;
    let expectedName = typeof body.expectedName === 'string' ? body.expectedName.trim() : null;
    let expectedPassport = typeof body.expectedPassport === 'string' ? body.expectedPassport.trim() : null;
    let expectedPinfl = typeof body.expectedPinfl === 'string' ? body.expectedPinfl.trim() : null;
    let resolvedDocUrl = uploadUrl;

    if (verificationId) {
      const verReq = db.getVerification(verificationId);
      if (!verReq) {
        return res.status(404).json({ message: 'KYC arizasi topilmadi' });
      }
      if (auth.role !== 'super_admin' && verReq.userId !== auth.userId) {
        return res.status(403).json({ message: 'Ushbu KYC hujjatini tekshirishga ruxsatingiz yo‘q' });
      }
      targetUserId = verReq.userId;
      if (!resolvedDocUrl) {
        resolvedDocUrl = verReq.idPhotoUrl || verReq.documentUrl || null;
      }
      const pd = (verReq.passportData ?? {}) as Record<string, unknown>;
      if (!expectedName) {
        expectedName =
          (typeof pd.fullName === 'string' && pd.fullName.trim()) ||
          verReq.userName ||
          null;
      }
      if (!expectedPassport && typeof pd.series === 'string' && typeof pd.number === 'string') {
        expectedPassport = `${pd.series}${pd.number}`;
      }
      if (!expectedPinfl && typeof pd.pinfl === 'string' && pd.pinfl.trim()) {
        expectedPinfl = pd.pinfl.trim();
      }
    }

    if (!imageBase64 && resolvedDocUrl) {
      const parsed = parseUploadKeyFromPrivateUrl(resolvedDocUrl);
      if (!parsed) {
        return res.status(400).json({ message: 'Noto‘g‘ri hujjat havolasi' });
      }
      if (auth.role !== 'super_admin' && parsed.ownerId !== auth.userId) {
        return res.status(403).json({ message: 'Bu faylga kirish huquqingiz yo‘q' });
      }
      const upload = db.getUpload(parsed.key);
      if (!upload) {
        return res.status(404).json({ message: 'Yuklangan hujjat bazadan topilmadi' });
      }
      if (upload.mimeType === 'application/pdf') {
        return res.status(400).json({ message: 'Tesseract OCR rasm formatlarini (JPG/PNG/WebP) qo‘llab-quvvatlaydi' });
      }
      imageBase64 = upload.data.toString('base64');
    }

    if (!imageBase64) {
      return res.status(400).json({ message: 'OCR uchun rasm (imageBase64) yoki hujjat havolasi (uploadUrl) kerak' });
    }
    if (imageBase64.length > 14_000_000) {
      return res.status(413).json({ message: 'Rasm hajmi juda katta (maks. 10MB)' });
    }

    try {
      const ocrResult = await aiBridge.runKycOcr({
        image_base64: imageBase64,
        expected_name: expectedName,
        expected_passport: expectedPassport,
        expected_pinfl: expectedPinfl,
      });

      const id = randomUUID();
      const now = new Date().toISOString();
      db.sqlite
        .prepare(
          `INSERT INTO ai_kyc_ocr_results (
            id, verification_id, user_id, document_url, engine, tesseract_version,
            confidence, extracted_json, raw_text, cross_check_json, recommendation,
            created_by, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(
          id,
          verificationId,
          targetUserId,
          resolvedDocUrl,
          String(ocrResult.engine || 'Tesseract OCR'),
          String(ocrResult.tesseract_version || ''),
          Number(ocrResult.confidence || 0),
          JSON.stringify(ocrResult.extracted || {}),
          String(ocrResult.raw_text || ''),
          JSON.stringify(ocrResult.cross_check || []),
          String(ocrResult.recommendation || 'manual_review'),
          auth.userId,
          now,
        );

      recordModelRun(
        db,
        'tesseract_ocr',
        'success',
        {
          verificationId,
          confidence: ocrResult.confidence,
          recommendation: ocrResult.recommendation,
        },
        auth.userId,
      );

      res.json({
        id,
        verificationId,
        userId: targetUserId,
        documentUrl: resolvedDocUrl,
        ...ocrResult,
      });
    } catch (err) {
      res.status(500).json({
        message: err instanceof Error ? err.message : 'Tesseract OCR tahlilida xatolik yuz berdi',
      });
    }
  });

  // 6. Saved Tesseract OCR scan history (Super Admin)
  router.get('/ai/kyc/ocr', (req, res) => {
    const auth = requireSuperAdmin(req, res);
    if (!auth) return;

    const verificationId = typeof req.query.verificationId === 'string' ? req.query.verificationId.trim() : '';
    const limit = Math.max(1, Math.min(50, Number(req.query.limit) || 20));

    const rows = (
      verificationId
        ? db.sqlite
            .prepare(
              `SELECT * FROM ai_kyc_ocr_results WHERE verification_id = ? ORDER BY created_at DESC LIMIT ?`,
            )
            .all(verificationId, limit)
        : db.sqlite
            .prepare(`SELECT * FROM ai_kyc_ocr_results ORDER BY created_at DESC LIMIT ?`)
            .all(limit)
    ) as Array<{
      id: string;
      verification_id: string | null;
      user_id: string;
      document_url: string | null;
      engine: string;
      tesseract_version: string | null;
      confidence: number;
      extracted_json: string;
      raw_text: string;
      cross_check_json: string;
      recommendation: string;
      created_by: string | null;
      created_at: string;
    }>;

    res.json({
      items: rows.map((r) => ({
        id: r.id,
        verificationId: r.verification_id,
        userId: r.user_id,
        documentUrl: r.document_url,
        engine: r.engine,
        tesseractVersion: r.tesseract_version,
        confidence: r.confidence,
        extracted: (() => {
          try {
            return JSON.parse(r.extracted_json);
          } catch {
            return {};
          }
        })(),
        rawText: r.raw_text,
        crossCheck: (() => {
          try {
            return JSON.parse(r.cross_check_json);
          } catch {
            return [];
          }
        })(),
        recommendation: r.recommendation,
        createdBy: r.created_by,
        createdAt: r.created_at,
      })),
    });
  });

  // 7. 24/7 AI Assistant Chat (Gemini API primary, local LLaMA fallback when local GGUF runtime exists)
  router.post('/ai/assistant/chat', async (req, res) => {
    const auth = getAuth(req);
    const rateKey = auth?.userId || req.ip || 'anon';
    if (!checkChatRate(rateKey)) {
      return res.status(429).json({
        message: 'AI Yordamchiga juda ko‘p so‘rov yuborildi. Biroz kuting.',
      });
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const message = typeof body.message === 'string' ? body.message.trim() : '';
    if (!message) {
      return res.status(400).json({ message: 'Savol matni kiritilishi shart' });
    }
    if (message.length > 1000) {
      return res.status(400).json({ message: 'Savol matni 1000 belgidan oshmasligi kerak' });
    }

    const langRaw = typeof body.lang === 'string' ? body.lang.trim().toLowerCase().slice(0, 2) : 'uz';
    const lang = ['uz', 'ru', 'en'].includes(langRaw) ? langRaw : 'uz';
    const history = Array.isArray(body.history)
      ? body.history
          .slice(-6)
          .filter(
            (item): item is { role: string; content: string } =>
              Boolean(item) &&
              typeof item === 'object' &&
              typeof (item as Record<string, unknown>).role === 'string' &&
              typeof (item as Record<string, unknown>).content === 'string',
          )
      : undefined;

    try {
      const workspaceModelPath = `${process.cwd()}/data/models/Llama-3.2-1B-Instruct-Q4_K_M.gguf`;
      const localModelPath =
        process.env.LLAMA_MODEL_PATH?.trim() ||
        (existsSync(workspaceModelPath) && process.env.PREFER_LOCAL_LLAMA === '1'
          ? workspaceModelPath
          : '/opt/ai-models/Llama-3.2-1B-Instruct-Q4_K_M.gguf');
      const hasLocalLlama =
        existsSync(localModelPath) &&
        (Boolean(process.env.AI_PYTHON_BIN?.trim() && existsSync(process.env.AI_PYTHON_BIN.trim())) ||
          (process.env.PREFER_LOCAL_LLAMA === '1' && existsSync(`${process.cwd()}/.venv/bin/python`)) ||
          existsSync('/opt/ai-venv/bin/python'));

      const useGemini = hasGeminiApiKey() && (process.env.PREFER_LOCAL_LLAMA !== '1' || !hasLocalLlama);

      const result = useGemini
        ? await generateGeminiAssistantReply({
            message,
            lang,
            history,
            db,
          })
        : hasLocalLlama
          ? await aiBridge.chatAssistant({
              message,
              lang,
              history,
              user_id: auth?.userId ?? null,
              db_path: db.dbPath,
            })
          : await generateGeminiAssistantReply({
              message,
              lang,
              history,
              db,
            });

      const usage = (result.usage ?? {}) as Record<string, unknown>;
      const totalTokens = Number(usage.total_tokens || 0);
      const latencyMs = Math.round(Number(result.latency_ms || 0));

      try {
        db.sqlite
          .prepare(
            `INSERT INTO ai_assistant_logs (
              id, user_id, user_role, lang, user_message, assistant_reply,
              model_name, latency_ms, total_tokens, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          )
          .run(
            randomUUID(),
            auth?.userId ?? null,
            auth?.role ?? 'guest',
            lang,
            message.slice(0, 500),
            String(result.reply || '').slice(0, 2000),
            String(result.model || 'gemini-4-hydrogen'),
            latencyMs,
            totalTokens,
            new Date().toISOString(),
          );
      } catch {
        /* ignore log failure */
      }

      res.json(result);
    } catch (err) {
      const status = err instanceof GeminiConfigError ? err.statusCode : 503;
      res.status(status).json({
        message: err instanceof Error ? err.message : 'AI Yordamchi xizmati vaqtincha band',
      });
    }
  });

  // 8. Local LLaMA Assistant Activity Logs (Super Admin)
  router.get('/ai/assistant/logs', (req, res) => {
    const auth = requireSuperAdmin(req, res);
    if (!auth) return;

    const limit = Math.max(1, Math.min(100, Number(req.query.limit) || 30));
    const rows = db.sqlite
      .prepare(
        `SELECT id, user_id, user_role, lang, user_message, assistant_reply,
                model_name, latency_ms, total_tokens, created_at
         FROM ai_assistant_logs
         ORDER BY created_at DESC LIMIT ?`,
      )
      .all(limit) as Array<{
      id: string;
      user_id: string | null;
      user_role: string | null;
      lang: string;
      user_message: string;
      assistant_reply: string;
      model_name: string;
      latency_ms: number;
      total_tokens: number;
      created_at: string;
    }>;

    const stats = db.sqlite
      .prepare(
        `SELECT COUNT(*) AS total,
                COALESCE(AVG(latency_ms), 0) AS avg_latency,
                COALESCE(SUM(total_tokens), 0) AS sum_tokens
         FROM ai_assistant_logs`,
      )
      .get() as { total: number; avg_latency: number; sum_tokens: number };

    res.json({
      summary: {
        totalConversations: Number(stats?.total || 0),
        avgLatencyMs: Math.round(Number(stats?.avg_latency || 0)),
        totalTokens: Number(stats?.sum_tokens || 0),
      },
      items: rows.map((r) => ({
        id: r.id,
        userId: r.user_id,
        userRole: r.user_role,
        lang: r.lang,
        userMessage: r.user_message,
        assistantReply: r.assistant_reply,
        modelName: r.model_name,
        latencyMs: r.latency_ms,
        totalTokens: r.total_tokens,
        createdAt: r.created_at,
      })),
    });
  });

  // 9. Real Safety & SOS AI Analysis (IsolationForest + XGBoost) (Super Admin)
  router.post('/ai/safety/analyze', async (req, res) => {
    const auth = requireSuperAdmin(req, res);
    if (!auth) return;

    const body = (req.body ?? {}) as Record<string, unknown>;
    const customText = typeof body.customText === 'string' && body.customText.trim()
      ? body.customText.trim().slice(0, 1000)
      : null;
    const sourceType = typeof body.sourceType === 'string' && body.sourceType.trim()
      ? body.sourceType.trim().slice(0, 40)
      : 'manual';

    try {
      const result = await aiBridge.analyzeSafety({
        custom_text: customText,
        source_type: sourceType,
        db_path: db.dbPath,
      });
      recordModelRun(
        db,
        'safety_isolation_xgboost',
        'success',
        { summary: result.summary },
        auth.userId,
      );
      res.json(result);
    } catch (err) {
      res.status(500).json({
        message: err instanceof Error ? err.message : 'Xavfsizlik AI tahlilida xatolik yuz berdi',
      });
    }
  });
}

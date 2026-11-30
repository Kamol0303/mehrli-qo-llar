import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { createApiApp } from '../server';
import { aiBridge } from '../server/aiBridge';

async function startTestServer(dbPath: string) {
  const { app, db } = createApiApp(dbPath);
  const server: Server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const addr = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${addr.port}/api`;
  const close = async () => {
    await new Promise<void>((resolve, reject) => server.close((e) => (e ? reject(e) : resolve())));
    db.close();
  };
  return { baseUrl, db, close };
}

function resolvePythonBin(): string {
  const envBin = process.env.AI_PYTHON_BIN?.trim();
  if (envBin && existsSync(envBin)) return envBin;
  const workspaceVenv = join(process.cwd(), '.venv', 'bin', 'python');
  if (existsSync(workspaceVenv)) return workspaceVenv;
  if (existsSync('/opt/ai-venv/bin/python')) return '/opt/ai-venv/bin/python';
  return 'python3';
}

function resolveLlamaModelPath(): string {
  const envPath = process.env.LLAMA_MODEL_PATH?.trim();
  if (envPath && existsSync(envPath)) return envPath;
  const workspaceModel = join(process.cwd(), 'data', 'models', 'Llama-3.2-1B-Instruct-Q4_K_M.gguf');
  if (existsSync(workspaceModel)) return workspaceModel;
  return '/opt/ai-models/Llama-3.2-1B-Instruct-Q4_K_M.gguf';
}

function hasFullPythonAiRuntime(): { ok: boolean; reason?: string } {
  const py = resolvePythonBin();
  const check = spawnSync(
    py,
    [
      '-c',
      'import uvicorn, fastapi, xgboost, prophet, torch, pytesseract, llama_cpp, PIL; print("OK")',
    ],
    { encoding: 'utf8', timeout: 15_000 },
  );
  if (check.status !== 0) {
    return {
      ok: false,
      reason: `Python AI/ML packages not installed for ${py} (install ai_service/requirements.txt + tesseract-ocr)`,
    };
  }
  const modelPath = resolveLlamaModelPath();
  if (!existsSync(modelPath)) {
    return {
      ok: false,
      reason: `Local LLaMA GGUF model not present at ${modelPath}`,
    };
  }
  return { ok: true };
}

function generateTestPassportPngBase64(): string {
  const pyCode = [
    'import base64, io',
    'from PIL import Image, ImageDraw, ImageFont',
    'img = Image.new("RGB", (920, 340), color="white")',
    'draw = ImageDraw.Draw(img)',
    'font = ImageFont.load_default(size=28)',
    'draw.text((40, 28), "REPUBLIC OF UZBEKISTAN PASSPORT", fill="black", font=font)',
    'draw.text((40, 86), "SURNAME: KARIMOVA", fill="black", font=font)',
    'draw.text((40, 138), "NAME: DILNOZA", fill="black", font=font)',
    'draw.text((40, 192), "NO: AA1234567  PINFL: 31405951234567", fill="black", font=font)',
    'draw.text((40, 246), "DATE: 12.05.2024", fill="black", font=font)',
    'buf = io.BytesIO()',
    'img.save(buf, format="PNG")',
    'print(base64.b64encode(buf.getvalue()).decode())',
  ].join('\n');
  return execFileSync(resolvePythonBin(), ['-c', pyCode], { encoding: 'utf8' }).trim();
}

test('AI/ML API RBAC, input validation, and SQLite persistence endpoints', async () => {
  const tempDir = mkdtempSync(join(tmpdir(), 'mq-ai-rbac-'));
  const dbPath = join(tempDir, 'ai-rbac.db');
  const srv = await startTestServer(dbPath);

  const authHeaders = (token: string) => ({
    'Content-Type': 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
    Authorization: `Bearer ${token}`,
  });

  try {
    const regRes = await fetch(`${srv.baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
      body: JSON.stringify({
        identifier: 'ai-rbac-emp@mq.uz',
        password: 'Password123!',
        firstName: 'Malika',
        lastName: 'Tursunova',
        role: 'employer',
      }),
    });
    assert.equal(regRes.status, 201);
    const emp = (await regRes.json()) as { accessToken: string };

    const saSetup = await fetch(`${srv.baseUrl}/auth/super-admin/setup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
      body: JSON.stringify({
        email: 'ai-rbac-sa@mq.uz',
        password: 'SuperPassword123!',
        fullName: 'AI Super Admin',
      }),
    });
    assert.equal(saSetup.status, 201);
    const sa = (await saSetup.json()) as { accessToken: string };

    // Non-super-admin must receive 403 on Super Admin AI routes
    assert.equal(
      (await fetch(`${srv.baseUrl}/ai/status`, { headers: authHeaders(emp.accessToken) })).status,
      403,
    );
    assert.equal(
      (await fetch(`${srv.baseUrl}/ai/forecast/demand`, { headers: authHeaders(emp.accessToken) })).status,
      403,
    );
    assert.equal(
      (
        await fetch(`${srv.baseUrl}/ai/matching/train`, {
          method: 'POST',
          headers: authHeaders(emp.accessToken),
          body: JSON.stringify({}),
        })
      ).status,
      403,
    );
    assert.equal(
      (
        await fetch(`${srv.baseUrl}/ai/safety/analyze`, {
          method: 'POST',
          headers: authHeaders(emp.accessToken),
          body: JSON.stringify({}),
        })
      ).status,
      403,
    );

    // Input validation checks
    assert.equal(
      (
        await fetch(`${srv.baseUrl}/ai/assistant/chat`, {
          method: 'POST',
          headers: authHeaders(emp.accessToken),
          body: JSON.stringify({ message: '   ', lang: 'uz' }),
        })
      ).status,
      400,
    );
    assert.equal(
      (
        await fetch(`${srv.baseUrl}/ai/kyc/ocr`, {
          method: 'POST',
          headers: authHeaders(sa.accessToken),
          body: JSON.stringify({}),
        })
      ).status,
      400,
    );

    // SQLite persistence read endpoints for Super Admin
    const ocrList = await fetch(`${srv.baseUrl}/ai/kyc/ocr`, { headers: authHeaders(sa.accessToken) });
    assert.equal(ocrList.status, 200);
    const ocrJson = (await ocrList.json()) as { items: unknown[] };
    assert.ok(Array.isArray(ocrJson.items));

    const chatLogs = await fetch(`${srv.baseUrl}/ai/assistant/logs`, {
      headers: authHeaders(sa.accessToken),
    });
    assert.equal(chatLogs.status, 200);
    const logsJson = (await chatLogs.json()) as {
      summary: { totalConversations: number };
      items: unknown[];
    };
    assert.equal(logsJson.summary.totalConversations, 0);
    assert.ok(Array.isArray(logsJson.items));
  } finally {
    await srv.close();
    rmSync(tempDir, { recursive: true, force: true });
  }
});

test('Real AI/ML Stack E2E: XGBoost, Prophet, PyTorch LSTM, Tesseract OCR, Local LLaMA & Safety', async (t) => {
  const runtime = hasFullPythonAiRuntime();
  if (!runtime.ok) {
    t.skip(runtime.reason || 'Python AI/ML runtime not installed in this environment');
    return;
  }

  const prevPreferLocal = process.env.PREFER_LOCAL_LLAMA;
  process.env.PREFER_LOCAL_LLAMA = '1';
  aiBridge.setPort(Number(process.env.TEST_AI_SERVICE_PORT || 8019));

  const tempDir = mkdtempSync(join(tmpdir(), 'mq-ai-ml-'));
  const dbPath = join(tempDir, 'ai-test.db');
  const srv = await startTestServer(dbPath);

  const authHeaders = (token: string) => ({
    'Content-Type': 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
    Authorization: `Bearer ${token}`,
  });

  try {
    const regRes = await fetch(`${srv.baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
      body: JSON.stringify({
        identifier: 'ai-employer@mq.uz',
        password: 'Password123!',
        firstName: 'Malika',
        lastName: 'Tursunova',
        role: 'employer',
      }),
    });
    assert.equal(regRes.status, 201);
    const emp = (await regRes.json()) as { accessToken: string; user: { id: string } };

    const saSetup = await fetch(`${srv.baseUrl}/auth/super-admin/setup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
      body: JSON.stringify({
        email: 'ai-superadmin@mq.uz',
        password: 'SuperPassword123!',
        fullName: 'AI Super Admin',
      }),
    });
    assert.equal(saSetup.status, 201);
    const sa = (await saSetup.json()) as { accessToken: string; user: { id: string } };

    // 1. Status verifies all 5 mandatory engines are LIVE
    const statusRes = await fetch(`${srv.baseUrl}/ai/status`, {
      headers: authHeaders(sa.accessToken),
    });
    assert.equal(statusRes.status, 200);
    const statusJson = (await statusRes.json()) as {
      ok: boolean;
      engines: {
        xgboost: { engine: string; version: string };
        prophet: { engine: string; available: boolean };
        lstm: { engine: string; available: boolean };
        tesseract: { engine: string; available: boolean; version: string };
        local_llama: { engine: string; model_exists: boolean };
      };
    };
    assert.equal(statusJson.ok, true);
    assert.equal(statusJson.engines.xgboost.engine, 'XGBoost');
    assert.equal(statusJson.engines.prophet.available, true);
    assert.equal(statusJson.engines.lstm.available, true);
    assert.equal(statusJson.engines.tesseract.available, true);
    assert.equal(statusJson.engines.local_llama.model_exists, true);

    // 2. Real XGBoost train + predict
    const trainRes = await fetch(`${srv.baseUrl}/ai/matching/train`, {
      method: 'POST',
      headers: authHeaders(sa.accessToken),
      body: JSON.stringify({}),
    });
    assert.equal(trainRes.status, 200);
    const trainJson = (await trainRes.json()) as {
      engine: string;
      xgboost_version: string;
      validation_rmse: number;
      feature_importances: Record<string, number>;
    };
    assert.equal(trainJson.engine, 'XGBoost');
    assert.ok(trainJson.xgboost_version.length > 0);
    assert.equal(typeof trainJson.validation_rmse, 'number');
    assert.ok(Object.keys(trainJson.feature_importances).length >= 5);

    const predRes = await fetch(`${srv.baseUrl}/ai/matching/predict`, {
      method: 'POST',
      headers: authHeaders(emp.accessToken),
      body: JSON.stringify({
        serviceType: 'house_cleaning',
        lat: 39.6542,
        lng: 66.9597,
        orderMode: 'single',
        limit: 5,
      }),
    });
    assert.equal(predRes.status, 200);
    const predJson = (await predRes.json()) as {
      engine: string;
      recommendations: Array<{ worker_id: string; match_score: number }>;
    };
    assert.equal(predJson.engine, 'XGBoost');
    assert.ok(predJson.recommendations.length > 0);
    assert.ok(
      predJson.recommendations[0].match_score >=
        predJson.recommendations[predJson.recommendations.length - 1].match_score,
    );

    // 3. Real Meta Prophet + PyTorch LSTM forecast
    const fcRes = await fetch(`${srv.baseUrl}/ai/forecast/demand?horizonDays=7`, {
      headers: authHeaders(sa.accessToken),
    });
    assert.equal(fcRes.status, 200);
    const fcJson = (await fcRes.json()) as {
      engines: string[];
      forecast: Array<{ date: string; prophet: number; lstm: number; ensemble: number }>;
      lstm_meta: { engine: string; initial_mse_loss: number; final_mse_loss: number };
    };
    assert.ok(fcJson.engines.some((e) => e.includes('Prophet')));
    assert.ok(fcJson.engines.some((e) => e.includes('LSTM')));
    assert.equal(fcJson.forecast.length, 7);
    assert.ok(fcJson.lstm_meta.final_mse_loss <= fcJson.lstm_meta.initial_mse_loss);

    // 4. Real Tesseract OCR on Pillow-rendered passport PNG + SQLite persistence
    const pngBase64 = generateTestPassportPngBase64();
    const ocrRes = await fetch(`${srv.baseUrl}/ai/kyc/ocr`, {
      method: 'POST',
      headers: authHeaders(sa.accessToken),
      body: JSON.stringify({
        imageBase64: pngBase64,
        expectedName: 'Karimova Dilnoza',
        expectedPassport: 'AA1234567',
        expectedPinfl: '31405951234567',
      }),
    });
    assert.equal(ocrRes.status, 200);
    const ocrJson = (await ocrRes.json()) as {
      engine: string;
      extracted: {
        first_name: string | null;
        last_name: string | null;
        passport_series: string | null;
        passport_number: string | null;
        pinfl: string | null;
      };
      recommendation: string;
    };
    assert.equal(ocrJson.engine, 'Tesseract OCR');
    assert.equal(ocrJson.extracted.last_name?.toUpperCase(), 'KARIMOVA');
    assert.equal(ocrJson.extracted.first_name?.toUpperCase(), 'DILNOZA');
    assert.equal(ocrJson.extracted.passport_series, 'AA');
    assert.equal(ocrJson.extracted.passport_number, '1234567');
    assert.equal(ocrJson.extracted.pinfl, '31405951234567');
    assert.equal(ocrJson.recommendation, 'verified_match');

    // 5. Real Safety Analysis (IsolationForest + XGBoost)
    const safetyRes = await fetch(`${srv.baseUrl}/ai/safety/analyze`, {
      method: 'POST',
      headers: authHeaders(sa.accessToken),
      body: JSON.stringify({
        customText: 'SOS yordam bering xavfli holat tahdid!',
        sourceType: 'sos_test',
      }),
    });
    assert.equal(safetyRes.status, 200);
    const safetyJson = (await safetyRes.json()) as {
      summary: { total: number; xavfli: number };
      items: Array<{ risk_level: string; source_type: string }>;
    };
    assert.ok(safetyJson.summary.xavfli >= 1);
    const flagged = safetyJson.items.find((i) => i.source_type === 'sos_test');
    assert.equal(flagged?.risk_level, 'xavfli');

    // 6. Real Local LLaMA 24/7 Assistant + activity log persistence
    const chatRes = await fetch(`${srv.baseUrl}/ai/assistant/chat`, {
      method: 'POST',
      headers: authHeaders(emp.accessToken),
      body: JSON.stringify({
        message: 'How do I book a 15 worker brigade on Mehrli Qollar? Reply in 1 short sentence.',
        lang: 'en',
      }),
    });
    assert.equal(chatRes.status, 200);
    const chatJson = (await chatRes.json()) as { engine: string; model: string; reply: string };
    assert.ok(chatJson.engine.toLowerCase().includes('llama'));
    assert.ok(chatJson.model.includes('Llama'));
    assert.ok(chatJson.reply.trim().length > 5);

    const logsRes = await fetch(`${srv.baseUrl}/ai/assistant/logs`, {
      headers: authHeaders(sa.accessToken),
    });
    assert.equal(logsRes.status, 200);
    const logsJson = (await logsRes.json()) as {
      summary: { totalConversations: number };
      items: Array<{ userMessage: string }>;
    };
    assert.ok(logsJson.summary.totalConversations >= 1);
  } finally {
    if (prevPreferLocal === undefined) delete process.env.PREFER_LOCAL_LLAMA;
    else process.env.PREFER_LOCAL_LLAMA = prevPreferLocal;
    await srv.close();
    aiBridge.shutdown();
    rmSync(tempDir, { recursive: true, force: true });
  }
});

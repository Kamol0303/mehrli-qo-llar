import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { createApiApp } from '../server';
import { AppDatabase } from '../server/db';
import {
  buildConversationContents,
  buildPlatformSystemInstruction,
  GeminiConfigError,
  generateGeminiAssistantReply,
  getConfiguredGeminiApiKey,
  hasGeminiApiKey,
  isGeminiAuthKeyError,
  isVertexExpressApiKey,
  sanitizeGeminiApiKey,
} from '../server/geminiAssistant';

test('isVertexExpressApiKey detects AQ. Express keys vs AIza keys even when quoted', () => {
  assert.equal(isVertexExpressApiKey('AQ.sample_express_key'), true);
  assert.equal(isVertexExpressApiKey('"AQ.sample_express_key"'), true);
  assert.equal(isVertexExpressApiKey('AIzaSySampleKey'), false);
});

test('sanitizeGeminiApiKey strips quotes, whitespace, prefixes, and rejects placeholders', () => {
  assert.equal(sanitizeGeminiApiKey('  "AIzaSyTest123"  '), 'AIzaSyTest123');
  assert.equal(sanitizeGeminiApiKey(" 'AQ.Ab8Test' "), 'AQ.Ab8Test');
  assert.equal(sanitizeGeminiApiKey('GEMINI_API_KEY=AIzaSyPrefixed'), 'AIzaSyPrefixed');
  assert.equal(sanitizeGeminiApiKey('Bearer AIzaSyBearer'), 'AIzaSyBearer');
  assert.equal(sanitizeGeminiApiKey('  none  '), null);
  assert.equal(sanitizeGeminiApiKey('your_api_key_here'), null);
});

test('Gemini assistant pure helpers format history, ignore leading model welcome, and reflect current Samarkand tariffs', () => {
  const contents = buildConversationContents(
    [
      { role: 'assistant', content: 'Assalomu alaykum! Welcome message.' },
      { role: 'user', content: 'Brigada narxi qancha?' },
      { role: 'assistant', content: 'Brigada narxi ishchilar soniga qarab hisoblanadi.' },
    ],
    'Rahmat, qanday buyurtma beraman?',
  );

  assert.equal(contents.length, 3);
  assert.equal(contents[0].role, 'user');
  assert.equal(contents[1].role, 'model');
  assert.equal(contents[2].role, 'user');
  assert.equal(contents[2].parts?.[0]?.text, 'Rahmat, qanday buyurtma beraman?');

  const uzPrompt = buildPlatformSystemInstruction('uz', {
    verifiedWorkers: 18,
    onlineWorkers: 6,
    activeBrigades: 3,
    totalOrders: 42,
  });
  assert.ok(uzPrompt.includes('AI Yordamchi'));
  assert.ok(uzPrompt.includes('15–20'));
  assert.ok(uzPrompt.includes('50,000–60,000'));
  assert.ok(uzPrompt.includes('90,000–120,000'));
  assert.ok(uzPrompt.includes('150,000–200,000'));
  assert.ok(uzPrompt.includes('verified_workers=18'));
  assert.ok(uzPrompt.includes('active_brigades=3'));

  const ruPrompt = buildPlatformSystemInstruction('ru', {
    verifiedWorkers: 1,
    onlineWorkers: 1,
    activeBrigades: 1,
    totalOrders: 1,
  });
  assert.ok(ruPrompt.includes('на русском'));
});

test('getConfiguredGeminiApiKey treats empty or "none" as unset and strips quotes', () => {
  const prev = process.env.GEMINI_API_KEY;
  try {
    delete process.env.GEMINI_API_KEY;
    assert.equal(getConfiguredGeminiApiKey(), null);
    assert.equal(hasGeminiApiKey(), false);

    process.env.GEMINI_API_KEY = '  none  ';
    assert.equal(getConfiguredGeminiApiKey(), null);
    assert.equal(hasGeminiApiKey(), false);

    process.env.GEMINI_API_KEY = '"test-key-placeholder"';
    assert.equal(getConfiguredGeminiApiKey(), 'test-key-placeholder');
    assert.equal(hasGeminiApiKey(), true);
  } finally {
    if (prev === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = prev;
  }
});

test('generateGeminiAssistantReply short-circuits immediately on API_KEY_INVALID without retrying 3 models', async () => {
  const prev = process.env.GEMINI_API_KEY;
  const tempDir = mkdtempSync(join(tmpdir(), 'mq-gemini-shortcircuit-'));
  const db = new AppDatabase(join(tempDir, 'sc.db'));
  process.env.GEMINI_API_KEY = 'AIzaSyFakeInvalidKeyForTest';

  let callCount = 0;
  try {
    await assert.rejects(
      () =>
        generateGeminiAssistantReply(
          { message: 'Salom', lang: 'uz', db },
          async () => {
            callCount += 1;
            const err = Object.assign(
              new Error('{"error":{"code":400,"message":"API key not valid. Please pass a valid API key.","status":"INVALID_ARGUMENT"}}'),
              { status: 400 },
            );
            throw err;
          },
        ),
      (err: unknown) => {
        assert.ok(err instanceof GeminiConfigError);
        assert.equal(err.statusCode, 503);
        assert.ok(err.message.includes('Settings > Secrets'));
        return true;
      },
    );
    assert.equal(callCount, 1, 'Expected only 1 API attempt before short-circuiting on API_KEY_INVALID');
    assert.equal(isGeminiAuthKeyError(new Error('API key not valid')), true);
  } finally {
    db.close();
    rmSync(tempDir, { recursive: true, force: true });
    if (prev === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = prev;
  }
});

test('POST /api/ai/assistant/chat returns fast 503 with clear Secrets guidance when GEMINI_API_KEY is unset', async () => {
  const prevKey = process.env.GEMINI_API_KEY;
  const tempDir = mkdtempSync(join(tmpdir(), 'mq-gemini-test-'));
  const dbPath = join(tempDir, 'gemini.db');
  delete process.env.GEMINI_API_KEY;

  const { app, db } = createApiApp(dbPath);
  const server: Server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const addr = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${addr.port}/api`;

  try {
    const started = Date.now();
    const res = await fetch(`${baseUrl}/ai/assistant/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
      },
      body: JSON.stringify({
        message: 'Uy tozalash narxi qancha?',
        lang: 'uz',
      }),
    });
    const elapsedMs = Date.now() - started;

    assert.equal(res.status, 503);
    assert.ok(elapsedMs < 3000, `Expected fast 503 failure without spawning Python, took ${elapsedMs}ms`);
    const body = (await res.json()) as { message: string };
    assert.ok(body.message.includes('GEMINI_API_KEY'));
  } finally {
    await new Promise<void>((resolve, reject) => server.close((e) => (e ? reject(e) : resolve())));
    db.close();
    rmSync(tempDir, { recursive: true, force: true });
    if (prevKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = prevKey;
  }
});

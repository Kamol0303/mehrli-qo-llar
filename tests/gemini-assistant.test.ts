import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { createApiApp } from '../server';
import {
  buildConversationContents,
  buildPlatformSystemInstruction,
  getConfiguredGeminiApiKey,
  hasGeminiApiKey,
  isVertexExpressApiKey,
} from '../server/geminiAssistant';

test('isVertexExpressApiKey detects AQ. Express keys vs AIza keys', () => {
  assert.equal(isVertexExpressApiKey('AQ.sample_express_key'), true);
  assert.equal(isVertexExpressApiKey('AIzaSySampleKey'), false);
});

test('Gemini assistant pure helpers format history, ignore leading model welcome, and ground stats', () => {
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

test('getConfiguredGeminiApiKey treats empty or "none" as unset', () => {
  const prev = process.env.GEMINI_API_KEY;
  try {
    delete process.env.GEMINI_API_KEY;
    assert.equal(getConfiguredGeminiApiKey(), null);
    assert.equal(hasGeminiApiKey(), false);

    process.env.GEMINI_API_KEY = '  none  ';
    assert.equal(getConfiguredGeminiApiKey(), null);
    assert.equal(hasGeminiApiKey(), false);

    process.env.GEMINI_API_KEY = 'test-key-placeholder';
    assert.equal(getConfiguredGeminiApiKey(), 'test-key-placeholder');
    assert.equal(hasGeminiApiKey(), true);
  } finally {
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

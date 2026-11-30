import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { createApiApp } from '../server';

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

test('Pre-seeded Contacts (177) & Toyloq Women (268) lists in Super Admin and first-time Worker login/activation', async () => {
  const tempDir = mkdtempSync(join(tmpdir(), 'mq-workers-lists-'));
  const dbPath = join(tempDir, 'workers-lists.db');
  const prevSuperAdminPw = process.env.SUPER_ADMIN_PASSWORD;
  delete process.env.SUPER_ADMIN_PASSWORD;

  const srv = await startTestServer(dbPath);
  try {
    // 1. Setup Super Admin
    const saRes = await fetch(`${srv.baseUrl}/auth/super-admin/setup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
      body: JSON.stringify({ login: '+998901119988', password: 'SuperSecretAdmin!99' }),
    });
    assert.equal(saRes.status, 201);
    const { accessToken: adminToken } = (await saRes.json()) as { accessToken: string };

    // 2. Super Admin /admin/workers must return all 177 contacts + 268 Toyloq women + profile workers + sverka
    const adminWorkersRes = await fetch(`${srv.baseUrl}/admin/workers`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(adminWorkersRes.status, 200);
    const adminBody = (await adminWorkersRes.json()) as {
      workers: Array<Record<string, unknown>>;
      sverka: { rows: Array<unknown>; totals: { svodNeedy: number; womenCount: number; menCount: number } };
    };

    const contactsCount = adminBody.workers.filter((w) => w.listSource === 'contacts').length;
    const toyloqCount = adminBody.workers.filter((w) => w.listSource === 'toyloq_women').length;
    assert.equal(contactsCount, 177, 'All 177 contacts must be seeded');
    assert.equal(toyloqCount, 268, 'All 268 Toyloq women must be seeded');
    assert.ok(adminBody.workers.length >= 445, 'Total workers must include both lists');
    assert.equal(adminBody.sverka.rows.length, 50);
    assert.equal(adminBody.sverka.totals.womenCount, 268);
    assert.equal(adminBody.sverka.totals.svodNeedy, 467);

    // Ensure unique uids
    const uniqueIds = new Set(adminBody.workers.map((w) => String(w.uid)));
    assert.equal(uniqueIds.size, adminBody.workers.length);

    // 3. List 1 worker (Phone-based lookup & first-time password activation)
    const contactPhone = '+998932403739';
    const lookup1 = await fetch(`${srv.baseUrl}/auth/worker-lookup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
      body: JSON.stringify({ identifier: contactPhone }),
    });
    assert.equal(lookup1.status, 200);
    const lookup1Body = (await lookup1.json()) as Record<string, unknown>;
    assert.equal(lookup1Body.found, true);
    assert.equal(lookup1Body.needsActivation, true);
    assert.equal(lookup1Body.fullName, 'Oltinoy Dehkanova');
    assert.equal(lookup1Body.hasPhone, true);

    // Attempting login before activation gives 403 ACTIVATION_REQUIRED
    const preLogin = await fetch(`${srv.baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
      body: JSON.stringify({ identifier: contactPhone, password: 'AnyPassword123!' }),
    });
    assert.equal(preLogin.status, 403);
    const preLoginBody = (await preLogin.json()) as Record<string, unknown>;
    assert.equal(preLoginBody.code, 'ACTIVATION_REQUIRED');
    assert.equal(preLoginBody.needsActivation, true);

    // Activate List 1 worker
    const activate1 = await fetch(`${srv.baseUrl}/auth/activate-worker`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
      body: JSON.stringify({ identifier: contactPhone, password: 'OltinoyPass123!' }),
    });
    assert.equal(activate1.status, 200);
    const act1Body = (await activate1.json()) as { accessToken: string; user: Record<string, unknown> };
    assert.ok(act1Body.accessToken);
    assert.equal(act1Body.user.fullName, 'Oltinoy Dehkanova');
    assert.equal(act1Body.user.onboardingCompleted, true);

    // Second lookup must not leak fullName once activated
    const lookupAfter = await fetch(`${srv.baseUrl}/auth/worker-lookup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
      body: JSON.stringify({ identifier: contactPhone }),
    });
    assert.equal(lookupAfter.status, 200);
    const lookupAfterBody = (await lookupAfter.json()) as Record<string, unknown>;
    assert.equal(lookupAfterBody.needsActivation, false);
    assert.equal('fullName' in lookupAfterBody, false);

    // Re-activation blocked with 409
    const reactivate = await fetch(`${srv.baseUrl}/auth/activate-worker`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
      body: JSON.stringify({ identifier: contactPhone, password: 'OtherPassword123!' }),
    });
    assert.equal(reactivate.status, 409);

    // Login with new password succeeds
    const login1 = await fetch(`${srv.baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
      body: JSON.stringify({ identifier: contactPhone, password: 'OltinoyPass123!' }),
    });
    assert.equal(login1.status, 200);

    // 4. List 2 worker (JSHSHIR-based lookup & first-time activation with optional phone)
    const jshshir = '61511016150025';
    const lookup2 = await fetch(`${srv.baseUrl}/auth/worker-lookup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
      body: JSON.stringify({ identifier: jshshir }),
    });
    assert.equal(lookup2.status, 200);
    const lookup2Body = (await lookup2.json()) as Record<string, unknown>;
    assert.equal(lookup2Body.found, true);
    assert.equal(lookup2Body.needsActivation, true);
    assert.equal(lookup2Body.hasPhone, false);
    assert.equal(lookup2Body.neighborhood, 'Бахшитепа');

    const activate2 = await fetch(`${srv.baseUrl}/auth/activate-worker`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
      body: JSON.stringify({
        identifier: jshshir,
        password: 'ParvinaPass123!',
        phoneNumber: '+998907778899',
      }),
    });
    assert.equal(activate2.status, 200);
    const act2Body = (await activate2.json()) as { accessToken: string; user: Record<string, unknown> };
    assert.ok(act2Body.accessToken);
    assert.equal(act2Body.user.jshshir, jshshir);
    assert.equal(act2Body.user.phoneNumber, '+998907778899');
    assert.equal(act2Body.user.onboardingCompleted, true);

    // Subsequent login works both by JSHSHIR and linked phone
    const loginByJshshir = await fetch(`${srv.baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
      body: JSON.stringify({ identifier: jshshir, password: 'ParvinaPass123!' }),
    });
    assert.equal(loginByJshshir.status, 200);

    const loginByPhone = await fetch(`${srv.baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
      body: JSON.stringify({ identifier: '+998907778899', password: 'ParvinaPass123!' }),
    });
    assert.equal(loginByPhone.status, 200);
  } finally {
    if (prevSuperAdminPw !== undefined) process.env.SUPER_ADMIN_PASSWORD = prevSuperAdminPw;
    await srv.close();
    rmSync(tempDir, { recursive: true, force: true });
  }
});

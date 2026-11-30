import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { createApiApp } from '../server';
import {
  computeOrderTotalRate,
  formatBrigadeOrderWorkerLabel,
  normalizeOrderMode,
  parseBrigadeWorkerCount,
} from '../server/brigadeUtils';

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

test('Brigade pure utils: mode normalization, worker count bounds, pricing, and label formatting', () => {
  assert.equal(normalizeOrderMode('brigada'), 'brigada');
  assert.equal(normalizeOrderMode('BRIGADE'), 'brigada');
  assert.equal(normalizeOrderMode('group'), 'brigada');
  assert.equal(normalizeOrderMode('single'), 'single');
  assert.equal(normalizeOrderMode(''), 'single');
  assert.equal(normalizeOrderMode(undefined), 'single');

  assert.equal(parseBrigadeWorkerCount(15), 15);
  assert.equal(parseBrigadeWorkerCount('20'), 20);
  assert.equal(parseBrigadeWorkerCount(2), 2);
  assert.equal(parseBrigadeWorkerCount(100), 100);
  assert.equal(parseBrigadeWorkerCount(1), null);
  assert.equal(parseBrigadeWorkerCount(0), null);
  assert.equal(parseBrigadeWorkerCount(101), null);
  assert.equal(parseBrigadeWorkerCount('abc'), null);
  assert.equal(parseBrigadeWorkerCount(null), null);

  assert.equal(computeOrderTotalRate(180000, 'single', 20), 180000);
  assert.equal(computeOrderTotalRate(180000, 'brigada', 15), 2700000);
  assert.equal(computeOrderTotalRate(220000, 'brigada', 20), 4400000);

  assert.equal(formatBrigadeOrderWorkerLabel('Registon Clean Pro', 20), 'Registon Clean Pro (20 kishi)');
});

test('Brigade API: public listing, brigade order creation, leader offer acceptance, Super Admin CRUD & dispatch', async () => {
  const tempDir = mkdtempSync(join(tmpdir(), 'mq-brigade-'));
  const dbPath = join(tempDir, 'brigade.db');
  const srv = await startTestServer(dbPath);

  const authHeaders = (token: string) => ({
    'Content-Type': 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
    Authorization: `Bearer ${token}`,
  });

  const prevSuperAdminPw = process.env.SUPER_ADMIN_PASSWORD;
  delete process.env.SUPER_ADMIN_PASSWORD;

  try {
    // 1. Setup Super Admin
    const saRes = await fetch(`${srv.baseUrl}/auth/super-admin/setup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
      body: JSON.stringify({
        login: '+998901118888',
        password: 'BrigadeSuperSecret!123',
      }),
    });
    assert.equal(saRes.status, 201);
    const { accessToken: adminToken } = (await saRes.json()) as { accessToken: string };

    // 2. Register employer and brigade leader worker
    const reg = async (identifier: string, firstName: string, lastName: string) => {
      const r = await fetch(`${srv.baseUrl}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
        body: JSON.stringify({ identifier, password: 'Password123!', firstName, lastName }),
      });
      assert.equal(r.status, 201);
      return (await r.json()) as { accessToken: string; user: { id: string } };
    };

    const emp = await reg('hotel-client@mq.uz', 'Registon', 'Palace');
    const leader = await reg('brigade-leader@mq.uz', 'Malika', 'Nazarova');

    const empRow = srv.db.getUserById(emp.user.id)!;
    empRow.role = 'employer';
    empRow.phoneNumber = '+998915552200';
    empRow.isVerified = true;
    empRow.verificationStatus = 'verified';
    srv.db.upsertUser(empRow);

    const leaderRow = srv.db.getUserById(leader.user.id)!;
    leaderRow.role = 'worker';
    leaderRow.phoneNumber = '+998915552201';
    leaderRow.isVerified = true;
    leaderRow.verificationStatus = 'verified';
    srv.db.upsertUser(leaderRow);

    // 3. Seeded brigades should be publicly queryable
    const pubListRes = await fetch(`${srv.baseUrl}/brigades`);
    assert.equal(pubListRes.status, 200);
    const pubListJson = (await pubListRes.json()) as { brigades: Array<{ id: string; name: string; memberCount: number }> };
    assert.ok(pubListJson.brigades.length >= 4, 'Expected seeded Samarkand brigades');
    assert.ok(
      pubListJson.brigades.some((b) => b.memberCount >= 15),
      'Expected seeded brigade with at least 15 workers',
    );

    // 4. Non-admin cannot create a brigade (RBAC check)
    const forbiddenRes = await fetch(`${srv.baseUrl}/admin/brigades`, {
      method: 'POST',
      headers: authHeaders(emp.accessToken),
      body: JSON.stringify({
        name: 'Unauthorized Team',
        serviceType: 'hotel_cleaning',
        memberCount: 15,
      }),
    });
    assert.equal(forbiddenRes.status, 403);

    // 5. Super Admin creates a 20-worker brigade linked to Malika Nazarova
    const createBrigadeRes = await fetch(`${srv.baseUrl}/admin/brigades`, {
      method: 'POST',
      headers: authHeaders(adminToken),
      body: JSON.stringify({
        name: 'Afrosiyob 20 Pro Brigada',
        leaderId: leader.user.id,
        serviceType: 'hotel_cleaning',
        memberCount: 20,
        district: 'Samarqand shahar',
        description: 'Mehmonxona va katta obektlarni tezkor tozalash brigadasi',
        hourlyRatePerWorkerSom: 50000,
      }),
    });
    assert.equal(createBrigadeRes.status, 201);
    const createdBrigadeJson = (await createBrigadeRes.json()) as {
      brigade: { id: string; name: string; memberCount: number; leaderId: string };
    };
    const brigadeId = createdBrigadeJson.brigade.id;
    assert.equal(createdBrigadeJson.brigade.memberCount, 20);
    assert.equal(createdBrigadeJson.brigade.leaderId, leader.user.id);

    // 6. Invalid workerCount on brigade order returns 400
    const badOrderRes = await fetch(`${srv.baseUrl}/orders`, {
      method: 'POST',
      headers: authHeaders(emp.accessToken),
      body: JSON.stringify({
        serviceType: 'hotel_cleaning',
        durationType: 'full_day',
        paymentMethod: 'cash',
        orderMode: 'brigada',
        workerCount: 1,
        lat: 39.6542,
        lng: 66.9597,
        district: 'Samarqand shahar',
      }),
    });
    assert.equal(badOrderRes.status, 400);

    // 7. Employer creates a 20-worker brigade order choosing the created brigade
    const orderRes = await fetch(`${srv.baseUrl}/orders`, {
      method: 'POST',
      headers: authHeaders(emp.accessToken),
      body: JSON.stringify({
        serviceType: 'hotel_cleaning',
        durationType: 'full_day',
        paymentMethod: 'cash',
        orderMode: 'brigada',
        workerCount: 20,
        brigadeId,
        lat: 39.6542,
        lng: 66.9597,
        district: 'Samarqand shahar',
        note: '5 qavatli mehmonxona umumiy tozalash',
      }),
    });
    assert.equal(orderRes.status, 201);
    const orderJson = (await orderRes.json()) as {
      order: {
        id: string;
        orderMode: string;
        workerCount: number;
        brigadeId: string | null;
        brigadeName: string | null;
        recommendedRate: number;
      };
    };
    assert.equal(orderJson.order.orderMode, 'brigada');
    assert.equal(orderJson.order.workerCount, 20);
    assert.equal(orderJson.order.brigadeId, brigadeId);
    assert.equal(orderJson.order.brigadeName, 'Afrosiyob 20 Pro Brigada');
    assert.ok(orderJson.order.recommendedRate >= 20 * 100000, 'Expected total rate scaled by 20 workers');

    // 8. Leader receives the brigade offer and accepts it
    const offersRes = await fetch(`${srv.baseUrl}/worker/offers/active`, {
      headers: { Authorization: `Bearer ${leader.accessToken}` },
    });
    assert.equal(offersRes.status, 200);
    const offersJson = (await offersRes.json()) as {
      offer: { id: string; orderId: string; orderMode: string; workerCount: number; brigadeName: string | null } | null;
    };
    const brigadeOffer = offersJson.offer;
    assert.ok(brigadeOffer, 'Brigade leader should receive offer for selected brigade order');
    assert.equal(brigadeOffer.orderId, orderJson.order.id);
    assert.equal(brigadeOffer.orderMode, 'brigada');
    assert.equal(brigadeOffer.workerCount, 20);
    assert.equal(brigadeOffer.brigadeName, 'Afrosiyob 20 Pro Brigada');

    const acceptRes = await fetch(`${srv.baseUrl}/worker/offers/${brigadeOffer.id}/accept`, {
      method: 'POST',
      headers: authHeaders(leader.accessToken),
    });
    assert.equal(acceptRes.status, 200);
    const acceptJson = (await acceptRes.json()) as { success: boolean; orderId?: string };
    assert.equal(acceptJson.success, true);

    const acceptedOrderRes = await fetch(`${srv.baseUrl}/orders/${orderJson.order.id}`, {
      headers: { Authorization: `Bearer ${emp.accessToken}` },
    });
    assert.equal(acceptedOrderRes.status, 200);
    const acceptedOrderJson = (await acceptedOrderRes.json()) as { order: { status: string; workerName: string } };
    assert.equal(acceptedOrderJson.order.status, 'qabul_qilindi');
    assert.equal(acceptedOrderJson.order.workerName, 'Afrosiyob 20 Pro Brigada (20 kishi)');

    // 9. Super Admin updates brigade memberCount (20 -> 18) and dispatches it to a fresh brigade order
    const patchBrigadeRes = await fetch(`${srv.baseUrl}/admin/brigades/${brigadeId}`, {
      method: 'PATCH',
      headers: authHeaders(adminToken),
      body: JSON.stringify({ memberCount: 18 }),
    });
    assert.equal(patchBrigadeRes.status, 200);
    const patchedJson = (await patchBrigadeRes.json()) as { brigade: { memberCount: number } };
    assert.equal(patchedJson.brigade.memberCount, 18);

    // Create a second employer order (without selecting a brigade) and dispatch our brigade from Super Admin
    const emp2 = await reg('villa-client@mq.uz', 'Shahnoza', 'Alimova');
    const emp2Row = srv.db.getUserById(emp2.user.id)!;
    emp2Row.role = 'employer';
    emp2Row.phoneNumber = '+998915552202';
    emp2Row.isVerified = true;
    emp2Row.verificationStatus = 'verified';
    srv.db.upsertUser(emp2Row);

    const order2Res = await fetch(`${srv.baseUrl}/orders`, {
      method: 'POST',
      headers: authHeaders(emp2.accessToken),
      body: JSON.stringify({
        serviceType: 'house_cleaning',
        durationType: 'full_day',
        paymentMethod: 'cash',
        orderMode: 'brigada',
        workerCount: 15,
        lat: 39.6542,
        lng: 66.9597,
        district: 'Samarqand shahar',
      }),
    });
    assert.equal(order2Res.status, 201);
    const order2Json = (await order2Res.json()) as { order: { id: string } };

    const assignRes = await fetch(`${srv.baseUrl}/admin/orders/${order2Json.order.id}/assign`, {
      method: 'POST',
      headers: authHeaders(adminToken),
      body: JSON.stringify({ brigadeId }),
    });
    assert.equal(assignRes.status, 200);
    const assignJson = (await assignRes.json()) as {
      order: { status: string; brigadeId: string; brigadeName: string; workerCount: number; workerName: string };
    };
    assert.equal(assignJson.order.status, 'qabul_qilindi');
    assert.equal(assignJson.order.brigadeId, brigadeId);
    assert.equal(assignJson.order.brigadeName, 'Afrosiyob 20 Pro Brigada');
    assert.equal(assignJson.order.workerCount, 15);
    assert.equal(assignJson.order.workerName, 'Afrosiyob 20 Pro Brigada (15 kishi)');

    // 10. Super Admin deletes the brigade cleanly (nulling order foreign keys)
    const delRes = await fetch(`${srv.baseUrl}/admin/brigades/${brigadeId}`, {
      method: 'DELETE',
      headers: authHeaders(adminToken),
    });
    assert.equal(delRes.status, 200);

    const adminListAfter = await fetch(`${srv.baseUrl}/admin/brigades`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(adminListAfter.status, 200);
    const adminListAfterJson = (await adminListAfter.json()) as { brigades: Array<{ id: string }> };
    assert.ok(!adminListAfterJson.brigades.some((b) => b.id === brigadeId), 'Deleted brigade should no longer exist');
  } finally {
    if (prevSuperAdminPw !== undefined) process.env.SUPER_ADMIN_PASSWORD = prevSuperAdminPw;
    await srv.close();
    rmSync(tempDir, { recursive: true, force: true });
  }
});

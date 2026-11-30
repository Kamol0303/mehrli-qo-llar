import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { createApiApp } from '../server';
import { validateOtherServiceNote } from '../server/orderValidation';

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

test('validateOtherServiceNote requires 3+ char note only for serviceType=other', () => {
  const missing = validateOtherServiceNote('other', '');
  assert.equal(missing.ok, false);
  if (!missing.ok) assert.equal(missing.code, 'OTHER_SERVICE_NOTE_REQUIRED');

  const spaces = validateOtherServiceNote('other', '    ');
  assert.equal(spaces.ok, false);
  if (!spaces.ok) assert.equal(spaces.code, 'OTHER_SERVICE_NOTE_REQUIRED');

  const tooShort = validateOtherServiceNote('other', 'ab');
  assert.equal(tooShort.ok, false);
  if (!tooShort.ok) assert.equal(tooShort.code, 'OTHER_SERVICE_NOTE_TOO_SHORT');

  const valid = validateOtherServiceNote('other', '  Hovli va bog‘ tozalash  ');
  assert.equal(valid.ok, true);
  if (valid.ok) assert.equal(valid.note, 'Hovli va bog‘ tozalash');

  // Other service types allow empty note
  const standardEmpty = validateOtherServiceNote('house_cleaning', '');
  assert.equal(standardEmpty.ok, true);
  if (standardEmpty.ok) assert.equal(standardEmpty.note, null);
});

test('POST /api/orders enforces mandatory short description for serviceType=other and exposes note on worker offer', async () => {
  const tempDir = mkdtempSync(join(tmpdir(), 'mq-other-note-'));
  const dbPath = join(tempDir, 'other.db');
  const srv = await startTestServer(dbPath);

  const authHeaders = (token: string) => ({
    'Content-Type': 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
    Authorization: `Bearer ${token}`,
  });

  try {
    const reg = async (identifier: string, firstName: string, lastName: string) => {
      const r = await fetch(`${srv.baseUrl}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
        body: JSON.stringify({ identifier, password: 'Password123!', firstName, lastName }),
      });
      assert.equal(r.status, 201);
      return (await r.json()) as { accessToken: string; user: { id: string } };
    };

    const emp = await reg('other-emp@mq.uz', 'Aziz', 'Rahimov');
    const wrk = await reg('other-wrk@mq.uz', 'Nigora', 'Saidova');

    const empRow = srv.db.getUserById(emp.user.id)!;
    empRow.role = 'employer';
    empRow.phoneNumber = '+998915553300';
    empRow.isVerified = true;
    empRow.verificationStatus = 'verified';
    srv.db.upsertUser(empRow);

    const wrkRow = srv.db.getUserById(wrk.user.id)!;
    wrkRow.role = 'worker';
    wrkRow.phoneNumber = '+998915553301';
    wrkRow.isVerified = true;
    wrkRow.verificationStatus = 'verified';
    srv.db.upsertUser(wrkRow);

    await fetch(`${srv.baseUrl}/worker/status`, {
      method: 'PUT',
      headers: authHeaders(wrk.accessToken),
      body: JSON.stringify({
        isOnline: true,
        lat: 39.6545,
        lng: 66.9598,
        serviceTypes: ['other'],
        radiusKm: 15,
        backgroundConsent: true,
      }),
    });

    // 1. Missing note on serviceType=other -> 400
    const missingRes = await fetch(`${srv.baseUrl}/orders`, {
      method: 'POST',
      headers: authHeaders(emp.accessToken),
      body: JSON.stringify({
        serviceType: 'other',
        durationType: 'half_day',
        paymentMethod: 'cash',
        lat: 39.6542,
        lng: 66.9597,
        district: 'Samarqand shahar',
      }),
    });
    assert.equal(missingRes.status, 400);
    const missingJson = (await missingRes.json()) as { code?: string };
    assert.equal(missingJson.code, 'OTHER_SERVICE_NOTE_REQUIRED');

    // 2. Too-short note on serviceType=other -> 400
    const shortRes = await fetch(`${srv.baseUrl}/orders`, {
      method: 'POST',
      headers: authHeaders(emp.accessToken),
      body: JSON.stringify({
        serviceType: 'other',
        durationType: 'half_day',
        paymentMethod: 'cash',
        lat: 39.6542,
        lng: 66.9597,
        district: 'Samarqand shahar',
        note: '  ok ',
      }),
    });
    assert.equal(shortRes.status, 400);
    const shortJson = (await shortRes.json()) as { code?: string };
    assert.equal(shortJson.code, 'OTHER_SERVICE_NOTE_TOO_SHORT');

    // 3. Valid custom job description -> 201 and visible on worker's active offer
    const customNote = 'Hovli daraxtlarini butash va barglarni yig‘ish';
    const okRes = await fetch(`${srv.baseUrl}/orders`, {
      method: 'POST',
      headers: authHeaders(emp.accessToken),
      body: JSON.stringify({
        serviceType: 'other',
        durationType: 'half_day',
        paymentMethod: 'cash',
        lat: 39.6542,
        lng: 66.9597,
        district: 'Samarqand shahar',
        note: customNote,
      }),
    });
    assert.equal(okRes.status, 201);
    const okJson = (await okRes.json()) as { order: { id: string; note: string | null } };
    assert.equal(okJson.order.note, customNote);

    const offerRes = await fetch(`${srv.baseUrl}/worker/offers/active`, {
      headers: { Authorization: `Bearer ${wrk.accessToken}` },
    });
    assert.equal(offerRes.status, 200);
    const offerJson = (await offerRes.json()) as { offer: { orderId: string; note: string | null } | null };
    assert.ok(offerJson.offer, 'Expected incoming offer for online worker');
    assert.equal(offerJson.offer.orderId, okJson.order.id);
    assert.equal(offerJson.offer.note, customNote);
  } finally {
    await srv.close();
    rmSync(tempDir, { recursive: true, force: true });
  }
});

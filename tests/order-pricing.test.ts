import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { createApiApp } from '../server';
import {
  DEFAULT_MINIMUM_WAGE_TARIFFS,
  LABOR_CODE_WORKDAYS_PER_MONTH,
  MIN_ORDER_RATE_SOM,
  SAMARKAND_DAILY_RATE_RANGE,
  UZ_MIN_MONTHLY_WAGE_SOM,
  getDefaultTariffRateSom,
  validateCustomOrderRate,
} from '../server/orderValidation';
import {
  DEFAULT_MINIMUM_WAGE_TARIFFS as CLIENT_TARIFFS,
  getDefaultTariffRate,
  parseCustomRateInput,
} from '../src/constants/yandexServices';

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

test('Samarkand daily tariffs (150k-200k full day) and hourly/half-day tiers are >= 50,000 UZS', () => {
  assert.equal(UZ_MIN_MONTHLY_WAGE_SOM, 1_155_000);
  assert.equal(LABOR_CODE_WORKDAYS_PER_MONTH, 25.3);
  assert.equal(MIN_ORDER_RATE_SOM, 50_000);

  for (const [serviceType, durations] of Object.entries(DEFAULT_MINIMUM_WAGE_TARIFFS)) {
    assert.ok(durations.hourly >= MIN_ORDER_RATE_SOM, `${serviceType} hourly must be >= 50,000`);
    assert.ok(durations.half_day > durations.hourly, `${serviceType} half_day must scale above hourly`);
    assert.ok(
      durations.full_day >= SAMARKAND_DAILY_RATE_RANGE.min &&
        durations.full_day <= SAMARKAND_DAILY_RATE_RANGE.max,
      `${serviceType} full_day (${durations.full_day}) must stay in 150,000–200,000 UZS Samarkand daily bracket`,
    );
    assert.ok(durations.full_day > durations.half_day, `${serviceType} full_day must exceed half_day`);
    assert.equal(
      getDefaultTariffRateSom(serviceType, 'hourly'),
      CLIENT_TARIFFS[serviceType as keyof typeof CLIENT_TARIFFS].hourly,
    );
    assert.equal(
      getDefaultTariffRate(serviceType as keyof typeof CLIENT_TARIFFS, 'half_day'),
      durations.half_day,
    );
  }
});

test('validateCustomOrderRate & parseCustomRateInput enforce >= 50,000 UZS when provided', () => {
  for (const emptyVal of [undefined, null, '', '   ']) {
    const res = validateCustomOrderRate(emptyVal);
    assert.equal(res.ok, true);
    if (res.ok) assert.equal(res.customRateSom, null);
  }

  for (const lowVal of [0, -5000, 1000, 49_999, '49 999', '25,000']) {
    const res = validateCustomOrderRate(lowVal);
    assert.equal(res.ok, false);
    if (!res.ok) assert.equal(res.code, 'RATE_TOO_LOW');
  }

  const invalid = validateCustomOrderRate('abc');
  assert.equal(invalid.ok, false);
  if (!invalid.ok) assert.equal(invalid.code, 'RATE_INVALID');

  const high = validateCustomOrderRate(50_000_001);
  assert.equal(high.ok, false);
  if (!high.ok) assert.equal(high.code, 'RATE_TOO_HIGH');

  for (const [raw, expected] of [
    [50_000, 50_000],
    ['50 000', 50_000],
    ['75,000', 75_000],
    [250_000, 250_000],
  ] as const) {
    const res = validateCustomOrderRate(raw);
    assert.equal(res.ok, true);
    if (res.ok) assert.equal(res.customRateSom, expected);
  }

  assert.deepEqual(parseCustomRateInput(''), { ok: true, value: null });
  assert.deepEqual(parseCustomRateInput('49 999'), {
    ok: false,
    value: null,
    errorKey: 'custom_rate_min_error',
  });
  assert.deepEqual(parseCustomRateInput('85 000'), { ok: true, value: 85_000 });
});

test('Tariffs API, Admin Tariff floor, and POST /api/orders customRateSom enforcement', async () => {
  const tempDir = mkdtempSync(join(tmpdir(), 'mq-pricing-'));
  const dbPath = join(tempDir, 'pricing.db');
  const srv = await startTestServer(dbPath);

  const authHeaders = (token: string) => ({
    'Content-Type': 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
    Authorization: `Bearer ${token}`,
  });

  const prevSuperAdminPw = process.env.SUPER_ADMIN_PASSWORD;
  delete process.env.SUPER_ADMIN_PASSWORD;

  try {
    // 1. Seeded tariffs from DB all respect >= 50,000 UZS floor
    const tariffsRes = await fetch(`${srv.baseUrl}/tariffs`);
    assert.equal(tariffsRes.status, 200);
    const tariffsJson = (await tariffsRes.json()) as {
      rates: Array<{ serviceType: string; durationType: string; rateSom: number }>;
    };
    assert.equal(tariffsJson.rates.length, 18);
    for (const row of tariffsJson.rates) {
      assert.ok(
        row.rateSom >= 50_000,
        `Tariff ${row.serviceType}/${row.durationType} must be >= 50,000, got ${row.rateSom}`,
      );
    }

    // 2. Super Admin setup + tariff floor enforcement (< 50,000 rejected with 400)
    const saRes = await fetch(`${srv.baseUrl}/auth/super-admin/setup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
      body: JSON.stringify({
        login: '+998901119999',
        password: 'PricingSuperSecret!123',
      }),
    });
    assert.equal(saRes.status, 201);
    const { accessToken: adminToken } = (await saRes.json()) as { accessToken: string };

    const lowTariffRes = await fetch(`${srv.baseUrl}/admin/tariffs`, {
      method: 'PUT',
      headers: authHeaders(adminToken),
      body: JSON.stringify({
        serviceType: 'childcare',
        durationType: 'hourly',
        rateSom: 45_000,
      }),
    });
    assert.equal(lowTariffRes.status, 400);
    const lowTariffJson = (await lowTariffRes.json()) as { code?: string };
    assert.equal(lowTariffJson.code, 'TARIFF_TOO_LOW');

    const okTariffRes = await fetch(`${srv.baseUrl}/admin/tariffs`, {
      method: 'PUT',
      headers: authHeaders(adminToken),
      body: JSON.stringify({
        serviceType: 'childcare',
        durationType: 'hourly',
        rateSom: 55_000,
      }),
    });
    assert.equal(okTariffRes.status, 200);

    // 3. Employer order creation checks customRateSom validation & brigade multiplication
    const reg = async (identifier: string, firstName: string, lastName: string) => {
      const r = await fetch(`${srv.baseUrl}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
        body: JSON.stringify({ identifier, password: 'Password123!', firstName, lastName }),
      });
      assert.equal(r.status, 201);
      return (await r.json()) as { accessToken: string; user: { id: string } };
    };

    const emp1 = await reg('price-emp1@mq.uz', 'Dilshod', 'Karimov');
    const emp2 = await reg('price-emp2@mq.uz', 'Madina', 'Tursunova');

    for (const id of [emp1.user.id, emp2.user.id]) {
      const row = srv.db.getUserById(id)!;
      row.role = 'employer';
      row.phoneNumber = id === emp1.user.id ? '+998915554401' : '+998915554402';
      row.isVerified = true;
      row.verificationStatus = 'verified';
      srv.db.upsertUser(row);
    }

    const tooLowOrderRes = await fetch(`${srv.baseUrl}/orders`, {
      method: 'POST',
      headers: authHeaders(emp1.accessToken),
      body: JSON.stringify({
        serviceType: 'house_cleaning',
        durationType: 'hourly',
        paymentMethod: 'cash',
        customRateSom: 45_000,
        lat: 39.6542,
        lng: 66.9597,
        district: 'Samarqand shahar',
      }),
    });
    assert.equal(tooLowOrderRes.status, 400);
    const tooLowJson = (await tooLowOrderRes.json()) as { code?: string };
    assert.equal(tooLowJson.code, 'RATE_TOO_LOW');

    const invalidOrderRes = await fetch(`${srv.baseUrl}/orders`, {
      method: 'POST',
      headers: authHeaders(emp1.accessToken),
      body: JSON.stringify({
        serviceType: 'house_cleaning',
        durationType: 'hourly',
        paymentMethod: 'cash',
        customRateSom: 'noto‘g‘ri',
        lat: 39.6542,
        lng: 66.9597,
        district: 'Samarqand shahar',
      }),
    });
    assert.equal(invalidOrderRes.status, 400);
    const invalidOrderJson = (await invalidOrderRes.json()) as { code?: string };
    assert.equal(invalidOrderJson.code, 'RATE_INVALID');

    const validSingleRes = await fetch(`${srv.baseUrl}/orders`, {
      method: 'POST',
      headers: authHeaders(emp1.accessToken),
      body: JSON.stringify({
        serviceType: 'house_cleaning',
        durationType: 'hourly',
        paymentMethod: 'cash',
        customRateSom: '85 000',
        lat: 39.6542,
        lng: 66.9597,
        district: 'Samarqand shahar',
      }),
    });
    assert.equal(validSingleRes.status, 201);
    const singleJson = (await validSingleRes.json()) as {
      order: { recommendedRate: number; agreedRate: number };
    };
    assert.equal(singleJson.order.recommendedRate, 85_000);
    assert.equal(singleJson.order.agreedRate, 85_000);

    const validBrigadeRes = await fetch(`${srv.baseUrl}/orders`, {
      method: 'POST',
      headers: authHeaders(emp2.accessToken),
      body: JSON.stringify({
        serviceType: 'house_cleaning',
        durationType: 'hourly',
        paymentMethod: 'cash',
        orderMode: 'brigada',
        workerCount: 15,
        customRateSom: 70_000,
        lat: 39.6542,
        lng: 66.9597,
        district: 'Samarqand shahar',
      }),
    });
    assert.equal(validBrigadeRes.status, 201);
    const brigadeJson = (await validBrigadeRes.json()) as {
      order: { recommendedRate: number; workerCount: number };
    };
    assert.equal(brigadeJson.order.workerCount, 15);
    assert.equal(brigadeJson.order.recommendedRate, 1_050_000);
  } finally {
    if (prevSuperAdminPw !== undefined) process.env.SUPER_ADMIN_PASSWORD = prevSuperAdminPw;
    await srv.close();
    rmSync(tempDir, { recursive: true, force: true });
  }
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { createApiApp } from '../server';
import { DEFAULT_RATES, runMigrations } from '../server/migrations';
import {
  calculateAverageDailyWage,
  LABOR_CODE_MONTHLY_WORKDAYS,
  UZBEKISTAN_DAILY_WAGE_BENCHMARK,
} from '../src/lib/wageUtils';

test('Uzbekistan Labor Code average daily wage formula uses 25.3 workdays', () => {
  assert.equal(LABOR_CODE_MONTHLY_WORKDAYS, 25.3);
  assert.equal(calculateAverageDailyWage(5_000_000), 197_628);
  assert.equal(calculateAverageDailyWage(3_800_000), Math.round(3_800_000 / 25.3));
  assert.equal(calculateAverageDailyWage(0), 0);
  assert.equal(calculateAverageDailyWage(-1000), 0);
});

test('DEFAULT_RATES align all 6 services with Uzbekistan daily wage market (150k-200k UZS/day)', () => {
  assert.equal(DEFAULT_RATES.length, 18);
  for (const r of DEFAULT_RATES) {
    if (r.durationType === 'full_day') {
      assert.ok(
        r.rateSom >= UZBEKISTAN_DAILY_WAGE_BENCHMARK.minDailySom &&
          r.rateSom <= UZBEKISTAN_DAILY_WAGE_BENCHMARK.maxDailySom,
        `Expected ${r.serviceType} full_day (${r.rateSom}) within 150,000–200,000 UZS`,
      );
    } else if (r.durationType === 'half_day') {
      assert.ok(
        r.rateSom >= 85_000 && r.rateSom <= 110_000,
        `Expected ${r.serviceType} half_day (${r.rateSom}) within 85,000–110,000 UZS`,
      );
    } else if (r.durationType === 'hourly') {
      assert.ok(
        r.rateSom >= 25_000 && r.rateSom <= 30_000,
        `Expected ${r.serviceType} hourly (${r.rateSom}) within 25,000–30,000 UZS`,
      );
    }
  }
});

test('Migration 005 upgrades legacy system tariffs to 150k-200k UZS/day while preserving manual admin overrides', () => {
  const tempDir = mkdtempSync(join(tmpdir(), 'mq-wage-mig-'));
  const dbPath = join(tempDir, 'legacy.db');
  const sqlite = new DatabaseSync(dbPath);
  try {
    // Simulate a legacy DB that already applied migrations 1..4 with old 320k/350k/380k rates
    sqlite.exec(`
      CREATE TABLE users (id TEXT PRIMARY KEY, role TEXT, is_verified INTEGER DEFAULT 0, profile_json TEXT DEFAULT '{}');
      CREATE TABLE schema_migrations (version INTEGER PRIMARY KEY, name TEXT NOT NULL, applied_at TEXT NOT NULL);
    `);
    runMigrations(sqlite);

    // Roll back migration 5 record and inject legacy rates + 1 custom admin rate
    sqlite.exec(`DELETE FROM schema_migrations WHERE version = 5;`);
    sqlite.exec(`DELETE FROM tarif_stavkalari_tarixi;`);
    sqlite
      .prepare(`UPDATE tarif_stavkalari SET rate_som = 320000, updated_by = 'system' WHERE service_type = 'house_cleaning' AND duration_type = 'full_day'`)
      .run();
    sqlite
      .prepare(`UPDATE tarif_stavkalari SET rate_som = 380000, updated_by = 'system' WHERE service_type = 'postpartum_care' AND duration_type = 'full_day'`)
      .run();
    sqlite
      .prepare(`UPDATE tarif_stavkalari SET rate_som = 240000, updated_by = 'admin_custom_1' WHERE service_type = 'hotel_cleaning' AND duration_type = 'full_day'`)
      .run();

    // Re-run migrations: migration 005 must update system rows and preserve manual admin override
    runMigrations(sqlite);

    const houseFull = sqlite
      .prepare(`SELECT rate_som FROM tarif_stavkalari WHERE service_type = 'house_cleaning' AND duration_type = 'full_day'`)
      .get() as { rate_som: number };
    const postpartumFull = sqlite
      .prepare(`SELECT rate_som FROM tarif_stavkalari WHERE service_type = 'postpartum_care' AND duration_type = 'full_day'`)
      .get() as { rate_som: number };
    const hotelCustom = sqlite
      .prepare(`SELECT rate_som FROM tarif_stavkalari WHERE service_type = 'hotel_cleaning' AND duration_type = 'full_day'`)
      .get() as { rate_som: number };

    assert.equal(houseFull.rate_som, 180000);
    assert.equal(postpartumFull.rate_som, 200000);
    assert.equal(hotelCustom.rate_som, 240000, 'Manual Super Admin tariff override must be preserved');

    const histCount = (
      sqlite.prepare(`SELECT COUNT(*) AS c FROM tarif_stavkalari_tarixi WHERE id LIKE 'mig005_%'`).get() as { c: number }
    ).c;
    assert.equal(histCount, 2);
  } finally {
    sqlite.close();
    rmSync(tempDir, { recursive: true, force: true });
  }
});

test('GET /api/tariffs serves updated 150k-200k UZS daily rates across all services', async () => {
  const tempDir = mkdtempSync(join(tmpdir(), 'mq-wage-api-'));
  const dbPath = join(tempDir, 'api.db');
  const { app, db } = createApiApp(dbPath);
  const server: Server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const addr = server.address() as AddressInfo;

  try {
    const res = await fetch(`http://127.0.0.1:${addr.port}/api/tariffs`);
    assert.equal(res.status, 200);
    const data = (await res.json()) as {
      rates: Array<{ serviceType: string; durationType: string; rateSom: number }>;
    };
    const byKey = new Map(data.rates.map((r) => [`${r.serviceType}:${r.durationType}`, r.rateSom]));
    assert.equal(byKey.get('house_cleaning:hourly'), 25000);
    assert.equal(byKey.get('house_cleaning:half_day'), 100000);
    assert.equal(byKey.get('house_cleaning:full_day'), 180000);
    assert.equal(byKey.get('other:full_day'), 150000);
    assert.equal(byKey.get('postpartum_care:full_day'), 200000);
  } finally {
    await new Promise<void>((resolve, reject) => server.close((e) => (e ? reject(e) : resolve())));
    db.close();
    rmSync(tempDir, { recursive: true, force: true });
  }
});

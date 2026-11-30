import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import ExcelJS from 'exceljs';
import { createApiApp } from '../server';
import {
  buildWorkersExcelBuffer,
  filterWorkersForExport,
  normalizeAcceptancePercent,
  normalizeExportLang,
  sanitizeExcelCellText,
  type ExportWorkerRecord,
} from '../server/workersExcelExport';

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

test('Workers Excel export pure helpers: formula sanitization, acceptance percent, filtering, and workbook structure', async () => {
  assert.equal(normalizeExportLang('uz-UZ'), 'uz');
  assert.equal(normalizeExportLang('ru'), 'ru');
  assert.equal(normalizeExportLang('en-US'), 'en');
  assert.equal(normalizeExportLang('unknown'), 'uz');

  // Formula injection neutralized, international phone numbers preserved cleanly
  assert.equal(sanitizeExcelCellText('=SUM(A1:A5)'), "'=SUM(A1:A5)");
  assert.equal(sanitizeExcelCellText('@cmd|calc'), "'@cmd|calc");
  assert.equal(sanitizeExcelCellText('+1+1'), "'+1+1");
  assert.equal(sanitizeExcelCellText('-2*3'), "'-2*3");
  assert.equal(sanitizeExcelCellText('+998901234567'), '+998901234567');

  assert.equal(normalizeAcceptancePercent(0.92), 92);
  assert.equal(normalizeAcceptancePercent(1), 100);
  assert.equal(normalizeAcceptancePercent(85), 85);

  const sample: ExportWorkerRecord[] = [
    {
      uid: 'wrk_1',
      fullName: 'Dilnoza Karimova',
      email: 'dilnoza@example.uz',
      phoneNumber: '+998901234567',
      region: 'Samarqand viloyati',
      district: 'Samarqand shahar',
      profession: 'Uy tozalash',
      skills: ['Uy tozalash', 'Mehmonxona'],
      isVerified: true,
      verificationStatus: 'verified',
      isBlocked: false,
      rating: 4.9,
      reviewCount: 12,
      completedJobs: 18,
      totalEarnings: 3600000,
      acceptanceRate: 0.95,
      totalOffers: 20,
      acceptedOffers: 19,
      isOnline: true,
      createdAt: '2026-10-01T08:00:00.000Z',
    },
    {
      uid: 'wrk_2',
      fullName: '=HYPERLINK("http://evil.test","Click")',
      email: null,
      phoneNumber: '+998917776655',
      region: 'Samarqand viloyati',
      district: 'Urgut',
      profession: 'Bola parvarishi',
      skills: ['Bola parvarishi'],
      isVerified: false,
      verificationStatus: 'pending',
      isBlocked: true,
      rating: 4.5,
      reviewCount: 3,
      completedJobs: 4,
      totalEarnings: 800000,
      acceptanceRate: 0.75,
      totalOffers: 4,
      acceptedOffers: 3,
      isOnline: false,
      createdAt: '2026-10-15T10:30:00.000Z',
    },
  ];

  assert.equal(filterWorkersForExport(sample, 'urgut').length, 1);
  assert.equal(filterWorkersForExport(sample, 'dilnoza').length, 1);
  assert.equal(filterWorkersForExport(sample, '').length, 2);

  const buf = await buildWorkersExcelBuffer(sample, 'uz');
  assert.ok(buf.length > 1000, 'Expected valid non-empty xlsx buffer');

  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buf);
  const ws = wb.getWorksheet('Ishchilar');
  assert.ok(ws, 'Expected Ishchilar worksheet');

  // Row 1 headers, Row 2 & 3 data, Row 4 summary
  assert.equal(ws.getRow(1).getCell(2).value, 'F.I.SH');
  assert.equal(ws.getRow(2).getCell(2).value, 'Dilnoza Karimova');
  assert.equal(ws.getRow(2).getCell(3).value, '+998901234567');
  assert.equal(ws.getRow(2).getCell(13).value, 3600000);
  assert.equal(ws.getRow(2).getCell(14).value, 95);
  assert.equal(ws.getRow(2).getCell(15).value, 'Onlayn');
  // Formula payload escaped
  assert.equal(ws.getRow(3).getCell(2).value, '\'=HYPERLINK("http://evil.test","Click")');
  assert.equal(ws.getRow(3).getCell(15).value, 'Bloklangan');
  // Summary row totals
  assert.equal(ws.getRow(4).getCell(12).value, 22);
  assert.equal(ws.getRow(4).getCell(13).value, 4400000);
});

test('GET /api/admin/workers/export enforces Super Admin RBAC and streams a valid filtered .xlsx file', async () => {
  const tempDir = mkdtempSync(join(tmpdir(), 'mq-excel-export-'));
  const dbPath = join(tempDir, 'excel.db');
  const srv = await startTestServer(dbPath);

  const prevSuperAdminPw = process.env.SUPER_ADMIN_PASSWORD;
  delete process.env.SUPER_ADMIN_PASSWORD;

  try {
    const saRes = await fetch(`${srv.baseUrl}/auth/super-admin/setup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
      body: JSON.stringify({
        login: '+998901117777',
        password: 'ExcelExportSecret!123',
      }),
    });
    assert.equal(saRes.status, 201);
    const { accessToken: adminToken } = (await saRes.json()) as { accessToken: string };

    // Register a regular worker and verify RBAC blocks non-super-admin
    const regRes = await fetch(`${srv.baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
      body: JSON.stringify({
        identifier: '+998931239988',
        password: 'Password123!',
        firstName: 'Madina',
        lastName: 'Rustamova',
      }),
    });
    assert.equal(regRes.status, 201);
    const { accessToken: workerToken, user: workerUser } = (await regRes.json()) as {
      accessToken: string;
      user: { id: string };
    };
    const wrk = srv.db.getUserById(workerUser.id)!;
    wrk.role = 'worker';
    wrk.district = 'Toyloq';
    srv.db.upsertUser(wrk);

    // Unauthenticated -> 401
    const unauthRes = await fetch(`${srv.baseUrl}/admin/workers/export`);
    assert.equal(unauthRes.status, 401);

    // Regular worker -> 403
    const forbiddenRes = await fetch(`${srv.baseUrl}/admin/workers/export`, {
      headers: { Authorization: `Bearer ${workerToken}` },
    });
    assert.equal(forbiddenRes.status, 403);

    // Super Admin full export -> 200 valid .xlsx
    const fullRes = await fetch(`${srv.baseUrl}/admin/workers/export?lang=uz`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(fullRes.status, 200);
    assert.ok(
      (fullRes.headers.get('content-type') || '').includes('spreadsheetml.sheet'),
      'Expected .xlsx Content-Type header',
    );
    assert.ok(
      (fullRes.headers.get('content-disposition') || '').includes('.xlsx'),
      'Expected .xlsx attachment filename',
    );
    const fullBuf = Buffer.from(await fullRes.arrayBuffer());
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(fullBuf);
    const ws = wb.getWorksheet('Ishchilar');
    assert.ok(ws);
    // Header + seeded workers + Madina + summary row
    assert.ok(ws.rowCount >= 4, 'Expected workers rows plus header and summary');

    // Filtered export by search query -> matches Madina Rustamova uniquely
    const filteredRes = await fetch(`${srv.baseUrl}/admin/workers/export?search=Madina%20Rustamova&lang=en`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(filteredRes.status, 200);
    assert.equal(filteredRes.headers.get('x-export-count'), '1');
    const filteredBuf = Buffer.from(await filteredRes.arrayBuffer());
    const wb2 = new ExcelJS.Workbook();
    await wb2.xlsx.load(filteredBuf);
    const ws2 = wb2.getWorksheet('Workers');
    assert.ok(ws2);
    assert.equal(ws2.getRow(2).getCell(2).value, 'Madina Rustamova');
  } finally {
    if (prevSuperAdminPw !== undefined) process.env.SUPER_ADMIN_PASSWORD = prevSuperAdminPw;
    await srv.close();
    rmSync(tempDir, { recursive: true, force: true });
  }
});

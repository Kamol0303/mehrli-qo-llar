import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PORTAL_COPY,
  PORTAL_DISTRICT_PINS,
  UZBEKISTAN_MAP_NODES,
  VALID_SERVICE_TYPES,
  formatLiveImpactSummary,
  getServicePriceRangeLabel,
  resolveInitialDistrictPreset,
  resolveInitialServiceParam,
} from '../src/lib/portalHomeData';

test('resolveInitialServiceParam accepts valid service IDs and rejects invalid values', () => {
  for (const svc of VALID_SERVICE_TYPES) {
    assert.equal(resolveInitialServiceParam(svc), svc);
  }
  assert.equal(resolveInitialServiceParam(' house_cleaning '), 'house_cleaning');
  assert.equal(resolveInitialServiceParam('unknown_service'), null);
  assert.equal(resolveInitialServiceParam(null), null);
  assert.equal(resolveInitialServiceParam(''), null);
});

test('resolveInitialDistrictPreset resolves Samarkand district presets case-insensitively', () => {
  const toyloq = resolveInitialDistrictPreset('Toyloq');
  assert.ok(toyloq);
  assert.equal(toyloq.name, 'Toyloq');
  assert.ok(Math.abs(toyloq.lat - 39.5878) < 0.01);

  const city = resolveInitialDistrictPreset('samarqand shahar');
  assert.ok(city);
  assert.equal(city.name, 'Samarqand shahar');

  assert.equal(resolveInitialDistrictPreset('NonExistent'), null);
  assert.equal(resolveInitialDistrictPreset(undefined), null);
});

test('getServicePriceRangeLabel uses default minimum wage tariffs (>= 50,000) and live rates', () => {
  const defaultRange = getServicePriceRangeLabel('childcare', [], 'uz');
  assert.ok(defaultRange.includes('50'));
  assert.ok(defaultRange.includes('150'));

  const customRange = getServicePriceRangeLabel(
    'house_cleaning',
    [
      {
        id: 't1',
        serviceType: 'house_cleaning',
        durationType: 'hourly',
        rateSom: 60000,
        updatedAt: '2026-01-01',
      },
      {
        id: 't2',
        serviceType: 'house_cleaning',
        durationType: 'full_day',
        rateSom: 190000,
        updatedAt: '2026-01-01',
      },
    ],
    'en',
  );
  assert.ok(customRange.includes('60,000 UZS'));
  assert.ok(customRange.includes('190,000 UZS'));
});

test('formatLiveImpactSummary formats database counts cleanly without placeholders', () => {
  assert.deepEqual(formatLiveImpactSummary(null, 'uz'), {
    workersDisplay: '—',
    ordersDisplay: '—',
    ready: false,
  });

  const formatted = formatLiveImpactSummary(
    {
      workers: 42,
      employers: 18,
      activeJobs: 5,
      activeContracts: 7,
      completedContracts: 13,
    },
    'en',
  );
  assert.equal(formatted.ready, true);
  assert.equal(formatted.workersDisplay, '42');
  assert.equal(formatted.ordersDisplay, '20');
});

test('PORTAL_DISTRICT_PINS link cleanly to valid district presets', () => {
  assert.ok(PORTAL_DISTRICT_PINS.length >= 4);
  for (const pin of PORTAL_DISTRICT_PINS) {
    const resolved = resolveInitialDistrictPreset(pin.districtParam);
    assert.ok(resolved, `Missing preset for pin ${pin.id}`);
    assert.ok(pin.xPercent > 0 && pin.xPercent < 100);
    assert.ok(pin.yPercent > 0 && pin.yPercent < 100);
  }
});

test('PORTAL_COPY exposes complete trilingual sections and honest partner scope', () => {
  for (const lang of ['uz', 'ru', 'en'] as const) {
    const c = PORTAL_COPY[lang];
    assert.ok(c.hero.titleLead.length > 0);
    assert.ok(c.hero.mapAllActiveLabel.length > 0);
    assert.ok(c.hero.coverageStripRegions.length >= 8);
    assert.ok(c.hero.coverageStripMore.length > 0);
    assert.ok(c.overviewSection.steps.length === 3);
    assert.ok(c.safetySection.points.length === 4);
    assert.ok(c.documentsSection.cards.length === 3);
    for (const svc of VALID_SERVICE_TYPES) {
      assert.ok(c.servicesSection.items[svc].title.length > 0);
      assert.ok(c.servicesSection.items[svc].desc.length > 0);
    }
  }
});

test('UZBEKISTAN_MAP_NODES represents all 14 administrative entities of Uzbekistan', () => {
  assert.equal(UZBEKISTAN_MAP_NODES.length, 14);
  const capital = UZBEKISTAN_MAP_NODES.find((n) => n.isCapital);
  assert.ok(capital);
  assert.equal(capital.id, 'toshkent_sh');
  for (const node of UZBEKISTAN_MAP_NODES) {
    assert.ok(node.shortName.length > 0);
    assert.ok(node.shortNameRu.length > 0);
    assert.ok(node.shortNameEn.length > 0);
    assert.ok(node.cx > 0 && node.cx < 640);
    assert.ok(node.cy > 0 && node.cy < 380);
    // Real geographic bounds of Uzbekistan: lat ~37.1 to 45.6, lng ~56.0 to 73.2
    assert.ok(node.lat >= 37 && node.lat <= 46, `${node.id} lat out of bounds: ${node.lat}`);
    assert.ok(node.lng >= 55 && node.lng <= 74, `${node.id} lng out of bounds: ${node.lng}`);
  }
});

import { chromium } from 'playwright-core';
import fs from 'node:fs';

async function main() {
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH || '/usr/bin/google-chrome' || '/usr/bin/chromium',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
  });

  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  });

  const page = await context.newPage();
  console.log('Navigating to http://localhost:3000 ...');
  await page.goto('http://localhost:3000', { waitUntil: 'networkidle' });

  // Wait for national map
  await page.waitForSelector('[data-testid="uzbekistan-national-map"]', { timeout: 10000 });
  console.log('Found [data-testid="uzbekistan-national-map"]!');

  // Wait 2.5 seconds for Leaflet tiles and markers to render
  await page.waitForTimeout(2500);

  // Take screenshot of hero
  if (!fs.existsSync('.playwright-cli')) fs.mkdirSync('.playwright-cli', { recursive: true });
  await page.screenshot({ path: '.playwright-cli/uzb-map-hero.png', fullPage: false });
  console.log('Saved hero screenshot to .playwright-cli/uzb-map-hero.png');

  // Check that the markers exist
  const pinsCount = await page.locator('.mq-nat-pin').count();
  console.log(`Found ${pinsCount} region pins on the map!`);

  // Check region names are present
  const content = await page.textContent('[data-testid="uzbekistan-national-map"]');
  console.log('Map content snippet:', content?.slice(0, 100));

  // Test click on a region pin
  const firstPin = page.locator('.mq-nat-pin').first();
  await firstPin.click();
  await page.waitForTimeout(1000);
  console.log('Current URL after clicking region pin:', page.url());

  // Confirm redirected to /auth
  if (page.url().includes('/auth')) {
    console.log('PASS: Click on region pin properly routed to /auth!');
  } else {
    console.log('FAIL: Did not route to /auth, got:', page.url());
  }

  // Go back to homepage and test mobile view
  await page.goto('http://localhost:3000', { waitUntil: 'networkidle' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(2000);
  await page.screenshot({ path: '.playwright-cli/uzb-map-mobile.png', fullPage: false });
  console.log('Saved mobile screenshot to .playwright-cli/uzb-map-mobile.png');

  await browser.close();
}

main().catch((err) => {
  console.error('Test error:', err);
  process.exit(1);
});

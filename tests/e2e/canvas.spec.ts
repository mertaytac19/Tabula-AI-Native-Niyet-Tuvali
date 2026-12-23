import fs from 'node:fs';
import path from 'node:path';
import { test, expect } from '@playwright/test';

const SCREENSHOTS_DIR = path.resolve(process.cwd(), 'docs/screenshots');

test.beforeAll(() => {
  fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true });
});

test.beforeEach(async ({ page }) => {
  // Deterministic clock & offline-safe mocked Open-Meteo API so visual snapshots are 100% stable
  await page.clock.install({ time: new Date('2026-12-23T14:30:00+03:00') });

  await page.route('https://geocoding-api.open-meteo.com/**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        results: [{ latitude: 41.0082, longitude: 28.9784, name: 'İstanbul' }],
      }),
    });
  });

  await page.route('https://api.open-meteo.com/**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        current: {
          temperature_2m: 12.4,
          apparent_temperature: 10.8,
          relative_humidity_2m: 68,
          weather_code: 2,
          wind_speed_10m: 16,
        },
        daily: {
          time: ['2026-12-23', '2026-12-24', '2026-12-25', '2026-12-26'],
          weather_code: [2, 61, 1, 0],
          temperature_2m_max: [13, 12, 14, 15],
          temperature_2m_min: [8, 7, 8, 9],
        },
      }),
    });
  });
});

test('full AI-native canvas lifecycle (Z1–Z9) + visual snapshot + README screenshots', async ({
  page,
}) => {
  await page.goto('/');

  // Capture Login Screen (Z1)
  await expect(page.getByTestId('auth-username')).toBeVisible();
  await page.screenshot({
    path: path.join(SCREENSHOTS_DIR, '01-login.png'),
    animations: 'disabled',
  });

  // Z1: Register new user "mert"
  await page.getByTestId('auth-username').fill('mert');
  await page.getByTestId('auth-displayname').fill('Mert');
  await page.getByTestId('auth-passcode').fill('1234');
  await page.getByTestId('auth-submit').click();

  // Z2: Verify completely empty canvas on first login
  await expect(page.getByTestId('empty-canvas-state')).toBeVisible();
  await expect(page.getByTestId('widget-count-pill')).toHaveText('0 kutu');
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({
    path: path.join(SCREENSHOTS_DIR, '02-empty-canvas.png'),
    animations: 'disabled',
  });

  // Z3 + Z4 (Reject path): Propose a widget and click "Hayır, Vazgeç"
  await page.getByTestId('intent-input').fill('Tokyo saati ekle');
  await page.getByTestId('intent-submit').click();
  await expect(page.getByTestId('widget-preview-card')).toBeVisible();
  await expect(page.getByTestId('preview-confirm-bar')).toContainText('Saklayayım mı?');
  await page.getByTestId('reject-preview-widget').click();
  await expect(page.getByTestId('widget-preview-card')).toHaveCount(0);
  await expect(page.getByTestId('empty-canvas-state')).toBeVisible();

  // Helper to create & pin a widget via intent
  async function createAndPin(intent: string, capturePreviewPath?: string) {
    await page.getByTestId('intent-input').fill(intent);
    await page.getByTestId('intent-submit').click();
    await expect(page.getByTestId('widget-preview-card')).toBeVisible();
    if (capturePreviewPath) {
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({ path: capturePreviewPath, animations: 'disabled' });
    }
    await page.getByTestId('confirm-save-widget').click();
    await expect(page.getByTestId('widget-preview-card')).toHaveCount(0);
  }

  // Create 1st widget (Countdown) + capture Z4 Preview screenshot
  await createAndPin(
    'Final sınavıma 15 Ocak 2027 09:00 geri sayım koy',
    path.join(SCREENSHOTS_DIR, '03-preview-confirm.png')
  );
  await expect(page.getByTestId('widget-count-pill')).toHaveText('1 kutu');

  // Create 2nd, 3rd, 4th, 5th widgets for a rich 5-widget canvas
  await createAndPin('Bugünkü yapılacaklarım: Raporu bitir, Demo videosu çek, GitHub push at');
  await createAndPin('İstanbul hava durumu');
  await createAndPin('25 dakikalık pomodoro odaklanma sayacı');
  await createAndPin('Haftalık çalışma saatlerim grafiği: Pzt 3, Sal 5, Çar 4, Per 6, Cum 5');
  await expect(page.getByTestId('widget-count-pill')).toHaveText('5 kutu');

  // Z6: Refine existing countdown widget ("geri sayıma ilerleme çubuğu ekle")
  await page.getByTestId('intent-input').fill('geri sayıma ilerleme çubuğu ekle');
  await page.getByTestId('intent-submit').click();
  await expect(page.getByTestId('widget-preview-card')).toBeVisible();
  await page.getByTestId('confirm-save-widget').click();
  await expect(page.getByTestId('countdown-progress')).toBeVisible();

  // Z5: Resize the Weather widget (top-right) and verify geometry updates with ZERO overlaps
  const weatherCard = page.locator('[data-widget-type="weather"]').first();
  const initialWeatherPos = await weatherCard.getAttribute('data-widget-pos');
  const resizeHandle = weatherCard.locator('[data-testid^="widget-resize-handle-"]');
  const handleBox = await resizeHandle.boundingBox();
  expect(handleBox).not.toBeNull();
  if (handleBox) {
    await page.mouse.move(handleBox.x + handleBox.width / 2, handleBox.y + handleBox.height / 2);
    await page.mouse.down();
    await page.mouse.move(handleBox.x, handleBox.y + 115, { steps: 6 });
    await page.mouse.up();
  }
  const resizedWeatherPos = await weatherCard.getAttribute('data-widget-pos');
  expect(resizedWeatherPos).not.toBe(initialWeatherPos);

  // Verify mathematically that ZERO widgets overlap after resize/reflow
  const allPositions = await page
    .locator('[data-widget-pos]')
    .evaluateAll((els) =>
      els.map((el) => (el.getAttribute('data-widget-pos') ?? '0,0,0,0').split(',').map(Number))
    );
  for (let i = 0; i < allPositions.length; i++) {
    for (let j = i + 1; j < allPositions.length; j++) {
      const [ax, ay, aw, ah] = allPositions[i];
      const [bx, by, bw, bh] = allPositions[j];
      const overlaps = ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
      expect(overlaps).toBe(false);
    }
  }

  // Wait briefly for toast to clear or settle, scroll top, capture populated 5-widget screenshot
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.clock.fastForward(5200);
  await page.screenshot({
    path: path.join(SCREENSHOTS_DIR, '04-populated-canvas.png'),
    animations: 'disabled',
  });

  // Visual snapshot regression test on fixed canvas state
  await expect(page).toHaveScreenshot('fixed-populated-canvas.png', {
    fullPage: false,
  });

  // Z7: Reload page and verify all 5 widgets + resized geometry persist identically
  await page.reload();
  await expect(page.getByTestId('widget-count-pill')).toHaveText('5 kutu');
  await expect(page.locator('[data-widget-type="weather"]').first()).toHaveAttribute(
    'data-widget-pos',
    resizedWeatherPos!
  );
  await expect(page.getByTestId('countdown-progress')).toBeVisible();

  // Z9: Verify safe error handling via Inspector Fault Injection (Schema/XSS violation)
  await page.getByTestId('open-inspector-btn').click();
  await expect(page.getByTestId('inspector-drawer')).toBeVisible();
  await page.getByTestId('fault-mode-schema_violation').click();
  await page.getByLabel('Denetçiyi kapat').click();

  await page.getByTestId('intent-input').fill('Test bozuk şema çıktısı');
  await page.getByTestId('intent-submit').click();
  await expect(page.getByTestId('intent-error-banner')).toBeVisible();
  await expect(page.getByTestId('widget-count-pill')).toHaveText('5 kutu');

  // Open Inspector to show the REJECTED trace + capture Z9 screenshot
  await page.getByTestId('open-inspector-btn').click();
  await page.screenshot({
    path: path.join(SCREENSHOTS_DIR, '05-schema-inspector-z9.png'),
    animations: 'disabled',
  });
  await page.getByTestId('fault-mode-none').click();
  await page.getByLabel('Denetçiyi kapat').click();

  // Z6: Delete one widget and verify count drops to 4
  const pomodoroCard = page.locator('[data-widget-type="pomodoro"]').first();
  await pomodoroCard.locator('[data-testid^="widget-delete-"]').click();
  await expect(page.getByTestId('widget-count-pill')).toHaveText('4 kutu');

  // Z1: User Isolation — logout, register a second user "ayse", verify her canvas is 100% empty!
  await page.getByTestId('logout-btn').click();
  await page.getByTestId('auth-username').fill('ayse');
  await page.getByTestId('auth-passcode').fill('5678');
  await page.getByTestId('auth-submit').click();
  await expect(page.getByTestId('empty-canvas-state')).toBeVisible();
  await expect(page.getByTestId('widget-count-pill')).toHaveText('0 kutu');

  // Log back in as "mert" and verify his 4 widgets are still intact!
  await page.getByTestId('logout-btn').click();
  await page.getByTestId('auth-tab-login').click();
  await page.getByTestId('auth-username').fill('mert');
  await page.getByTestId('auth-passcode').fill('1234');
  await page.getByTestId('auth-submit').click();
  await expect(page.getByTestId('widget-count-pill')).toHaveText('4 kutu');
});

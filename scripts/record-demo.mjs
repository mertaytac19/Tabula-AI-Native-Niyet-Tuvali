/**
 * Records a smooth, human-paced ~1m45s 16:9 HD demo video (YouTube-ready WebM)
 * demonstrating every required beat of the YZM301 assignment:
 *  1. Login & true empty canvas (Z1, Z2)
 *  2. Create preview -> reject with "Hayır, Vazgeç" (Z4 reject)
 *  3. Create & pin 4 widgets via Turkish natural language (Z3, Z4)
 *  4. Drag & resize widgets on the 12-col canvas (Z5)
 *  5. Refine existing countdown ("geri sayıma ilerleme çubuğu ekle") + delete one widget (Z6)
 *  6. Refresh page (F5) to prove full persistence (Z7)
 *  7. Bonus: Inspect deterministic JSON schema & trigger Z9 safe error handling
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { chromium } from '@playwright/test';

const OUT_DIR = path.resolve(process.cwd(), 'demo-video');
const FINAL_VIDEO = path.join(OUT_DIR, 'tabula-demo.webm');
const PORT = 4179;
const BASE_URL = `http://127.0.0.1:${PORT}`;

fs.mkdirSync(OUT_DIR, { recursive: true });

function startPreviewServer() {
  const child = spawn(
    process.execPath,
    [path.resolve('node_modules/vite/bin/vite.js'), 'preview', '--port', String(PORT), '--host', '127.0.0.1'],
    { stdio: 'pipe' }
  );
  return child;
}

async function waitForServer(url, timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // keep waiting
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Preview server did not start at ${url}`);
}

const CURSOR_HELPER_SCRIPT = `
(() => {
  if (window.__tabulaDemoCursorInstalled) return;
  window.__tabulaDemoCursorInstalled = true;
  const setup = () => {
    if (!document.body || document.getElementById('__demo-cursor')) return;
    const dot = document.createElement('div');
    dot.id = '__demo-cursor';
    Object.assign(dot.style, {
      position: 'fixed',
      left: '-40px',
      top: '-40px',
      width: '20px',
      height: '20px',
      borderRadius: '9999px',
      background: 'rgba(217, 93, 57, 0.25)',
      border: '2px solid #d95d39',
      pointerEvents: 'none',
      zIndex: '2147483647',
      transform: 'translate(-50%, -50%)',
      transition: 'width 120ms ease, height 120ms ease, background 120ms ease',
    });
    document.body.appendChild(dot);
    window.addEventListener('mousemove', (e) => {
      dot.style.left = e.clientX + 'px';
      dot.style.top = e.clientY + 'px';
    }, { passive: true });
    window.addEventListener('mousedown', () => {
      dot.style.width = '28px';
      dot.style.height = '28px';
      dot.style.background = 'rgba(217, 93, 57, 0.45)';
    }, { passive: true });
    window.addEventListener('mouseup', () => {
      dot.style.width = '20px';
      dot.style.height = '20px';
      dot.style.background = 'rgba(217, 93, 57, 0.25)';
    }, { passive: true });
  };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', setup);
  } else {
    setup();
  }
})();
`;

async function smoothClick(page, locator, pauseAfterMs = 900) {
  const box = await locator.boundingBox();
  if (box) {
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 14 });
    await page.waitForTimeout(180);
  }
  await locator.click();
  if (pauseAfterMs > 0) await page.waitForTimeout(pauseAfterMs);
}

async function smoothTypeIntent(page, text) {
  const input = page.getByTestId('intent-input');
  await smoothClick(page, input, 180);
  await input.fill('');
  await input.pressSequentially(text, { delay: 36 });
  await page.waitForTimeout(450);
  await smoothClick(page, page.getByTestId('intent-submit'), 1200);
}

const server = startPreviewServer();

try {
  await waitForServer(BASE_URL);

  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
  });

  const context = await browser.newContext({
    viewport: { width: 1440, height: 810 },
    locale: 'tr-TR',
    timezoneId: 'Europe/Istanbul',
    recordVideo: {
      dir: OUT_DIR,
      size: { width: 1440, height: 810 },
    },
  });

  await context.addInitScript(CURSOR_HELPER_SCRIPT);
  const page = await context.newPage();

  // Reliable Istanbul weather response during offline sandbox recording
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

  // 1. Open login screen & create a fresh account (Z1)
  await page.goto(BASE_URL);
  await page.waitForTimeout(1600);

  await smoothClick(page, page.getByTestId('auth-username'), 150);
  await page.getByTestId('auth-username').pressSequentially('mert.aytac', { delay: 55 });
  await smoothClick(page, page.getByTestId('auth-displayname'), 150);
  await page.getByTestId('auth-displayname').pressSequentially('Mert', { delay: 55 });
  await smoothClick(page, page.getByTestId('auth-passcode'), 150);
  await page.getByTestId('auth-passcode').pressSequentially('2026', { delay: 55 });
  await page.waitForTimeout(450);
  await smoothClick(page, page.getByTestId('auth-submit'), 2400);

  // 2. Show completely blank canvas (Z2) — pause so viewer clearly sees "0 kutu · Tuvalin bomboş"
  await page.waitForTimeout(1500);

  // 3. Propose a widget and reject with "Hayır, Vazgeç" (Z4 Reject)
  await smoothTypeIntent(page, 'Tokyo dünya saati ekle');
  await page.waitForTimeout(1400);
  await smoothClick(page, page.getByTestId('reject-preview-widget'), 1800);

  // 4. Create & pin Widget #1: Final Countdown (Z3 + Z4 Confirm)
  await smoothTypeIntent(page, 'Final sınavıma 15 Ocak 2027 09:00 geri sayım koy');
  await page.waitForTimeout(1500);
  await smoothClick(page, page.getByTestId('confirm-save-widget'), 1400);

  // 5. Create & pin Widget #2: Todo list
  await smoothTypeIntent(
    page,
    'Bugünkü yapılacaklarım: Raporu bitir, Demo çek, GitHub push at'
  );
  await page.waitForTimeout(1300);
  await smoothClick(page, page.getByTestId('confirm-save-widget'), 1200);

  // 6. Create & pin Widget #3: Istanbul Weather
  await smoothTypeIntent(page, 'İstanbul hava durumu');
  await page.waitForTimeout(1300);
  await smoothClick(page, page.getByTestId('confirm-save-widget'), 1200);

  // 7. Create & pin Widget #4: Pomodoro Focus Timer
  await smoothTypeIntent(page, '25 dakikalık pomodoro odaklanma sayacı');
  await page.waitForTimeout(1300);
  await smoothClick(page, page.getByTestId('confirm-save-widget'), 1400);

  // 8. Z5: Drag Pomodoro to the right column (x=4..8) smoothly
  const pomodoroCard = page.locator('[data-widget-type="pomodoro"]').first();
  const dragHandle = pomodoroCard.locator('[data-testid^="widget-drag-handle-"]');
  const dragBox = await dragHandle.boundingBox();
  if (dragBox) {
    await page.mouse.move(dragBox.x + dragBox.width / 2, dragBox.y + dragBox.height / 2, { steps: 14 });
    await page.waitForTimeout(250);
    await page.mouse.down();
    await page.mouse.move(dragBox.x + dragBox.width / 2 + 440, dragBox.y + dragBox.height / 2, { steps: 24 });
    await page.waitForTimeout(300);
    await page.mouse.up();
    await page.waitForTimeout(1300);
  }

  // 9. Z5: Resize Weather widget taller from bottom-right corner handle
  const weatherCard = page.locator('[data-widget-type="weather"]').first();
  const resizeHandle = weatherCard.locator('[data-testid^="widget-resize-handle-"]');
  const resBox = await resizeHandle.boundingBox();
  if (resBox) {
    await page.mouse.move(resBox.x + resBox.width / 2, resBox.y + resBox.height / 2, { steps: 14 });
    await page.waitForTimeout(250);
    await page.mouse.down();
    await page.mouse.move(resBox.x + resBox.width / 2, resBox.y + resBox.height / 2 + 125, { steps: 20 });
    await page.waitForTimeout(300);
    await page.mouse.up();
    await page.waitForTimeout(1400);
  }

  // 10. Z6: Refine existing Countdown widget via natural language ("geri sayıma ilerleme çubuğu ekle")
  await smoothTypeIntent(page, 'geri sayıma ilerleme çubuğu ekle');
  await page.waitForTimeout(1600);
  await smoothClick(page, page.getByTestId('confirm-save-widget'), 1600);

  // 11. Interactive check-off on Todo widget (persisted state!)
  const firstCheckbox = page.locator('[data-widget-type="todo"] button[aria-label="Görevi tamamla"]').first();
  await smoothClick(page, firstCheckbox, 1000);

  // 12. Z6: Delete one widget (Pomodoro)
  const deleteBtn = page.locator('[data-widget-type="pomodoro"] [data-testid^="widget-delete-"]').first();
  await smoothClick(page, deleteBtn, 1800);

  // 13. Z7: Reload page (F5) and show everything stayed in place!
  await page.reload();
  await page.waitForTimeout(2600);

  // 14. Bonus: Open Schema & Test Inspector, trigger Z9 fault handling gracefully
  await smoothClick(page, page.getByTestId('open-inspector-btn'), 1400);
  await smoothClick(page, page.getByTestId('fault-mode-schema_violation'), 900);
  await smoothClick(page, page.getByLabel('Denetçiyi kapat'), 700);
  await smoothTypeIntent(page, 'Hatalı şema testi');
  await page.waitForTimeout(2200);
  await smoothClick(page, page.getByTestId('open-inspector-btn'), 2200);

  const video = page.video();
  await context.close();
  await browser.close();

  const recordedPath = await video?.path();
  if (recordedPath && fs.existsSync(recordedPath)) {
    if (fs.existsSync(FINAL_VIDEO)) fs.unlinkSync(FINAL_VIDEO);
    fs.renameSync(recordedPath, FINAL_VIDEO);
    const stat = fs.statSync(FINAL_VIDEO);
    console.log(`DEMO_VIDEO_READY=${FINAL_VIDEO} (${(stat.size / (1024 * 1024)).toFixed(2)} MB)`);
  } else {
    throw new Error('Video file was not generated.');
  }
} finally {
  server.kill();
}

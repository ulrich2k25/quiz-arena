import { chromium } from '@playwright/test';
import { devices } from './responsive-audit.mjs';

const browser = await chromium.launch({ headless: false });
const base = 'http://localhost:3000/fr';

const modes = [
  ['SOLO_TRAINING', 'Entraînement solo'],
  ['SOLO_BATTLE', 'Compétition solo'],
  ['HYBRID', 'Compétition hybride'],
  ['LOCAL', 'En local'],
  ['ONLINE', 'En ligne'],
];

const results = [];

async function inspect(page, device, screen) {
  await page.waitForTimeout(500);

  const result = await page.evaluate(() => {
    const root = document.scrollingElement;
    const issues = [];

    for (const el of document.querySelectorAll(
      'button, input, select, fieldset, main, section'
    )) {
      const r = el.getBoundingClientRect();
      const s = getComputedStyle(el);

      if (!r.width || !r.height ||
          s.visibility === 'hidden' ||
          s.display === 'none') continue;

      const x = Math.max(0, el.scrollWidth - el.clientWidth);
      const y = Math.max(0, el.scrollHeight - el.clientHeight);

      if (
        r.right > innerWidth + 2 ||
        r.left < -2 ||
        (x > 2 && /auto|scroll|hidden|clip/.test(s.overflowX)) ||
        (y > 2 && /auto|scroll|hidden|clip/.test(s.overflowY))
      ) {
        issues.push({
          tag: el.tagName,
          id: el.id,
          text: el.textContent?.trim().slice(0, 60),
          overflowX: x,
          overflowY: y,
          cssOverflowX: s.overflowX,
          cssOverflowY: s.overflowY,
        });
      }
    }

    return {
      overflowX: Math.max(0, root.scrollWidth - innerWidth),
      overflowY: Math.max(0, root.scrollHeight - innerHeight),
      issues,
    };
  });

  const row = {
    device: device.name,
    screen,
    ...result,
    status:
      result.overflowX > 1 ||
      result.overflowY > 1 ||
      result.issues.length
        ? 'CHECK_REQUIRED'
        : 'PASS',
  };

  results.push(row);
  console.log(JSON.stringify(row));
}

try {
  for (const device of devices) {
    const context = await browser.newContext({
      viewport: {
        width: device.width,
        height: device.height,
      },
      hasTouch: device.width <= 1180,
    });

    try {
      const page = await context.newPage();

      await page.goto(base);
      await inspect(page, device, 'HOME');

      await page.goto(`${base}/join`);
      await inspect(page, device, 'JOIN');

      for (const [mode, label] of modes) {
        try {
          await page.goto(`${base}/create`);

          const option = page.locator(
            'form fieldset button[aria-pressed]'
          ).filter({ hasText: label });

          const menu = page.locator(
            'form fieldset button[aria-expanded]'
          );

          if (await menu.count() && await menu.isVisible()) {
            await menu.click();
            await inspect(page, device, `MODE_SELECTION_${mode}`);
          }

          await option.click({ timeout: 10000 });

          await inspect(page, device, `CREATE_${mode}`);

          const nickname = page.locator('#host-nickname');

          if (await nickname.isVisible()) {
            await nickname.fill('Audit');
          }

          await page.locator('#question-count').selectOption('5');

          await page.locator('button[type="submit"]')
            .click({ timeout: 15000 });

          await page.waitForURL(/\/lobby\/[^/]+$/);

          await page.locator('.qa-lobby').waitFor({
            timeout: 15000,
          });

          await inspect(page, device, `LOBBY_${mode}`);

        } catch (error) {
          console.log(JSON.stringify({
            device: device.name,
            screen: mode,
            status: 'NOT_TESTED',
            error: error.message,
          }));
        }
      }
    } finally {
      await context.close();
    }
  }

  console.log('\n=== AUDIT PAGES ===');

  console.table(results.map(r => ({
    device: r.device,
    screen: r.screen,
    overflowX: r.overflowX,
    overflowY: r.overflowY,
    issues: r.issues.length,
    status: r.status,
  })));

} finally {
  await browser.close();
}

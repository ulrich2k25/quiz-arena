import { chromium } from '@playwright/test';
import { devices, inspectLayout } from './responsive-audit.mjs';

const browser = await chromium.launch({ headless: false });

try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });

  await page.goto('http://localhost:3000/fr/create');

  await page.locator('form fieldset button[aria-expanded]').click();

  await page.getByRole('button', {
    name: /Compétition solo/,
  }).click();

  await page.locator('#host-nickname').fill('Audit');
  await page.locator('#question-count').selectOption('5');
  await page.locator('#buzz-time').press('End');
  await page.locator('#answer-time').press('End');

  await page.locator('button[type="submit"]').click();

  await page.getByRole('button', {
    name: 'Commencer la partie',
    exact: true,
  }).click({ timeout: 30000 });

  const tested = new Set();
  const results = [];
  const deadline = Date.now() + 300000;

  while (Date.now() < deadline) {
    const root = page.locator('.qa-live');

    if (!(await root.count())) {
      await page.waitForTimeout(100);
      continue;
    }

    const phase = await root.getAttribute('data-phase');
    const hasTurn = await root.getAttribute('data-has-turn');

    const state = phase === 'ANSWERING'
      ? `${phase}:${hasTurn}`
      : phase;

    for (const device of devices) {
      const key = `${state}:${device.name}`;

      if (tested.has(key)) continue;

      await page.setViewportSize({
        width: device.width,
        height: device.height,
      });

      await page.waitForTimeout(300);

      if (
        await root.getAttribute('data-phase') !== phase ||
        (phase === 'ANSWERING' &&
         await root.getAttribute('data-has-turn') !== hasTurn)
      ) break;

      const result = await inspectLayout(page, device);

      if (
        result.phase !== phase ||
        await root.getAttribute('data-phase') !== phase ||
        (phase === 'ANSWERING' &&
         await root.getAttribute('data-has-turn') !== hasTurn)
      ) break;

      result.hasTurn = hasTurn;
      results.push(result);
      tested.add(key);

      console.log(JSON.stringify(result));
    }

    const currentPhase = await root.getAttribute('data-phase');
    const currentTurn = await root.getAttribute('data-has-turn');

    if (currentPhase === 'FINISHED') {
      if (devices.every(d => tested.has(`FINISHED:${d.name}`))) {
        break;
      }
    }

    if (currentPhase === 'BUZZ_OPEN') {
      const buzzer = page.locator('.qa-ready-buzzer button:enabled');

      if (await buzzer.count()) {
        await buzzer.first().click({ timeout: 1000 }).catch(() => {});
      }
    }

    if (currentPhase === 'ANSWERING' && currentTurn === 'true') {
      const answer = page.locator('.qa-answer:enabled').first();

      if (await answer.count()) {
        await answer.click({ timeout: 1000 }).catch(() => {});

        const confirm = page.locator('.qa-confirm:enabled');

        if (await confirm.count()) {
          await confirm.click({ timeout: 1000 }).catch(() => {});
        }
      }
    }

    await page.waitForTimeout(100);
  }

  console.log('\n=== AUDIT SOLO_BATTLE ===');

  console.table(results.map(r => ({
    device: r.device,
    phase: r.phase,
    hasTurn: r.hasTurn,
    overflowY: r.pageOverflowY,
    overflowX: r.pageOverflowX,
    status: r.status,
  })));

  const expected = [
    'COUNTDOWN',
    'BUZZ_OPEN',
    'ANSWERING:true',
    'ANSWERING:false',
    'ROUND_RESULT',
    'FINISHED',
  ];

  console.log('\n=== CONFIGURATIONS NON OBSERVEES ===');

  for (const state of expected) {
    for (const device of devices) {
      if (!tested.has(`${state}:${device.name}`)) {
        console.log(state, device.name);
      }
    }
  }

} finally {
  await browser.close();
}

import { chromium } from '@playwright/test';
import { devices, inspectLayout } from './responsive-audit.mjs';

const browser = await chromium.launch({ headless: false });

async function createPage() {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });

  return context.newPage();
}

try {
  const host = await createPage();
  const player1 = host;
  const player2 = await createPage();

  await host.goto('http://localhost:3000/fr/create');

  await host.locator('form fieldset button[aria-expanded]').click();

  await host.locator('button[aria-pressed]')
    .filter({ hasText: 'En ligne' })
    .click();

  await host.locator('#host-nickname').fill('Audit1');
  await host.locator('#max-players').selectOption('2');
  await host.locator('#question-count').selectOption('5');
  await host.locator('#buzz-time').press('End');
  await host.locator('#answer-time').press('End');

  await host.locator('button[type="submit"]').click();

  await host.waitForURL(/\/lobby\/[^/]+$/);

  const code = new URL(host.url()).pathname.split('/').pop();

  async function join(page, nickname) {
    await page.goto(
      `http://localhost:3000/fr/join?code=${code}`
    );

    await page.locator('#nickname').fill(nickname);
    await page.locator('button[type="submit"]').click();
    await page.waitForURL(/\/lobby\/[^/]+$/);
  }

  await join(player2, 'Audit2');

  await host.getByRole('button', {
    name: 'Commencer la partie',
    exact: true,
  }).click({ timeout: 30000 });

  const tested = new Set();
  const results = [];
  const deadline = Date.now() + 300000;

  const views = [
    { page: player2, role: 'GUEST' },
    { page: player1, role: 'PLAYER' },
  ];

  while (Date.now() < deadline) {
    for (const { page, role } of views) {
      const root = page.locator('.qa-live');

      if (!(await root.count())) continue;

      const phase = await root.getAttribute('data-phase');
      const hasTurn = await root.getAttribute('data-has-turn');

      const state = phase === 'ANSWERING' && role !== 'HOST'
        ? `${phase}:${hasTurn}`
        : phase;

      for (const device of devices) {
        const key = `${role}:${state}:${device.name}`;

        if (tested.has(key)) continue;

        await page.setViewportSize({
          width: device.width,
          height: device.height,
        });

        await page.waitForTimeout(200);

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

        result.role = role;
        result.hasTurn = hasTurn;

        results.push(result);
        tested.add(key);

        console.log(JSON.stringify(result));
      }
    }

    const root = player1.locator('.qa-live');

    if (!(await root.count())) continue;

    const phase = await root.getAttribute('data-phase');

    if (phase === 'FINISHED') {
      if (views.every(({ role }) =>
        devices.every(d =>
          tested.has(`${role}:FINISHED:${d.name}`)
        )
      )) break;
    }

    if (phase === 'BUZZ_OPEN') {
      const ownTurnComplete = devices.every(d =>
        tested.has(`PLAYER:ANSWERING:true:${d.name}`)
      );

      const active = ownTurnComplete ? player2 : player1;
      const buzzer = active.locator('.qa-ready-buzzer button:enabled');

      if (await buzzer.count()) {
        await buzzer.first().click({ timeout: 1500 }).catch(() => {});
      }
    }

    if (phase === 'ANSWERING') {
      for (const active of [player1, player2]) {
        const turn = active.locator(
          '.qa-live[data-phase="ANSWERING"][data-has-turn="true"]'
        );

        if (!(await turn.count())) continue;

        const answer = active.locator('.qa-answer:enabled').first();

        if (await answer.count()) {
          await answer.click({ timeout: 1500 }).catch(() => {});

          const confirm = active.locator('.qa-confirm:enabled');

          if (await confirm.count()) {
            await confirm.click({ timeout: 1500 }).catch(() => {});
          }
        }
      }
    }

    await player1.waitForTimeout(100);
  }

  console.log('\n=== AUDIT ONLINE ===');

  console.table(results.map(r => ({
    role: r.role,
    device: r.device,
    phase: r.phase,
    hasTurn: r.hasTurn,
    overflowY: r.pageOverflowY,
    overflowX: r.pageOverflowX,
    status: r.status,
  })));

  console.log('\n=== CONFIGURATIONS NON OBSERVEES ===');

  for (const { role } of views) {
    const expected = [
      'COUNTDOWN',
      'BUZZ_OPEN',
      ...(role !== 'HOST'
        ? ['ANSWERING:true', 'ANSWERING:false']
        : ['ANSWERING']),
      'ROUND_RESULT',
      'FINISHED',
    ];

    for (const state of expected) {
      for (const device of devices) {
        if (!tested.has(`${role}:${state}:${device.name}`)) {
          console.log(role, state, device.name);
        }
      }
    }
  }

} finally {
  await browser.close();
}

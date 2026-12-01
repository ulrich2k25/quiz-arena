import { chromium } from '@playwright/test';
import { devices, inspectLayout } from './responsive-audit.mjs';

const browser = await chromium.launch({
  headless: false,
});

try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });

  await page.goto('http://localhost:3000/fr/create');

  await page.locator('form fieldset button[aria-expanded]').click();

  await page.getByRole('button', {
    name: /Entraînement solo/
  }).click();

  await page.locator('#host-nickname').fill('Audit');

  await page.locator('#question-count').selectOption('5');

  await page.locator('button[type="submit"]').click();

  await page.getByRole('button', {
    name: 'Commencer la partie',
    exact: true,
  }).click({ timeout: 30000 });

  await page.locator('.qa-live[data-phase="BUZZ_OPEN"]')
    .waitFor({ timeout: 30000 });

  for (const device of devices) {
    await page.setViewportSize({
      width: device.width,
      height: device.height,
    });

    await page.waitForTimeout(500);

    console.log(JSON.stringify(
      await inspectLayout(page, device),
      null,
      2
    ));
  }

  await page.setViewportSize({
    width: 390,
    height: 844,
  });

  await page.locator('.qa-ready-buzzer button').click();

  await page.locator(
    '.qa-live[data-phase="ANSWERING"][data-has-turn="true"]'
  ).waitFor({ timeout: 10000 });

  for (const device of devices) {
    await page.setViewportSize({
      width: device.width,
      height: device.height,
    });

    await page.waitForTimeout(500);

    console.log(JSON.stringify(
      await inspectLayout(page, device),
      null,
      2
    ));
  }

  await page.setViewportSize({
    width: 390,
    height: 844,
  });

  await page.locator('.qa-answer:enabled').first().click();
  await page.locator('.qa-confirm').click();

  await page.locator(
    '.qa-live[data-phase="ROUND_RESULT"]'
  ).waitFor({ timeout: 10000 });

  for (const device of devices) {
    await page.setViewportSize({
      width: device.width,
      height: device.height,
    });

    await page.waitForTimeout(300);

    console.log(JSON.stringify(
      await inspectLayout(page, device),
      null,
      2
    ));
  }

  await page.setViewportSize({
    width: 390,
    height: 844,
  });

  for (let i = 0; i < 4; i++) {
    await page.locator(
      '.qa-live[data-phase="BUZZ_OPEN"]'
    ).waitFor({ timeout: 30000 });

    await page.locator('.qa-ready-buzzer button').click();

    await page.locator(
      '.qa-live[data-phase="ANSWERING"][data-has-turn="true"]'
    ).waitFor({ timeout: 10000 });

    await page.locator('.qa-answer:enabled').first().click();
    await page.locator('.qa-confirm').click();

    await page.locator(
      '.qa-live[data-phase="ROUND_RESULT"]'
    ).waitFor({ timeout: 10000 });
  }

  await page.locator(
    '.qa-live[data-phase="FINISHED"]'
  ).waitFor({ timeout: 30000 });

  for (const device of devices) {
    await page.setViewportSize({
      width: device.width,
      height: device.height,
    });

    await page.waitForTimeout(500);

    console.log(JSON.stringify(
      await inspectLayout(page, device),
      null,
      2
    ));
  }

} finally {
  await browser.close();
}

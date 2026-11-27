/**
 * Captures the 6 redesign screenshots into docs/redesign/.
 * Run: SCREENSHOTS=1 npx playwright test e2e/screenshots.spec.ts
 */
import { test } from '@playwright/test';

import { openApp } from '@x10/shared/e2e';

const SAFETY_LEAD = 'Hannah Lindholm';

test.describe('light', () => {
  test.use({ colorScheme: 'light' });

  test('stage light', async ({ page }, info) => {
    test.skip(!process.env.SCREENSHOTS, 'Set SCREENSHOTS=1');
    const phone = info.project.name === 'phone';
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openApp(page, '/', SAFETY_LEAD);
    await page.getByTestId('demo-banner').getByRole('button').first().click().catch(() => undefined);
    await page.waitForTimeout(400);
    await page.screenshot({
      path: `docs/redesign/${phone ? 'phone' : 'desktop'}-light-stage.png`,
    });
  });

  test('lens & tool desktop', async ({ page }, info) => {
    test.skip(!process.env.SCREENSHOTS || info.project.name === 'phone', 'desktop only');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openApp(page, '/', SAFETY_LEAD);
    await page.getByTestId('demo-banner').getByRole('button').first().click().catch(() => undefined);
    await page.getByRole('button', { name: /Dark Chocolate Chip Cookie/ }).first().click();
    await page.getByRole('radiogroup', { name: 'Lens' }).getByRole('radio', { name: /Claims/ }).click();
    await page.waitForTimeout(400);
    await page.screenshot({ path: 'docs/redesign/desktop-lens.png' });

    await page.getByRole('link', { name: 'Label press' }).click();
    await page.waitForTimeout(400);
    await page.screenshot({ path: 'docs/redesign/desktop-tool.png' });
  });
});

test.describe('dark', () => {
  test.use({ colorScheme: 'dark' });

  test('stage dark', async ({ page }, info) => {
    test.skip(!process.env.SCREENSHOTS, 'Set SCREENSHOTS=1');
    const phone = info.project.name === 'phone';
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openApp(page, '/', SAFETY_LEAD);
    await page.getByTestId('demo-banner').getByRole('button').first().click().catch(() => undefined);
    await page.waitForTimeout(400);
    await page.screenshot({
      path: `docs/redesign/${phone ? 'phone' : 'desktop'}-dark-stage.png`,
    });
  });
});

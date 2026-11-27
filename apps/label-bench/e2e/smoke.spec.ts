import { expect, test } from '@playwright/test';

import { openApp } from '@x10/shared/e2e';

const SAFETY_LEAD = 'Hannah Lindholm';

test('smoke: loads thread map, switches lenses, focuses Today item, and toggles List view', async ({ page }, info) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const phone = info.project.name === 'phone';

  await openApp(page, '/?nowebgl', SAFETY_LEAD);
  await expect(page.getByTestId('paper-tag')).toBeVisible();

  await page.getByRole('radiogroup', { name: 'Lens' }).getByRole('radio', { name: /Allergen/ }).click();
  await page.getByRole('radiogroup', { name: 'Lens' }).getByRole('radio', { name: /Claims/ }).click();

  if (phone) await page.getByRole('button', { name: /^Today/ }).click();
  await page.getByRole('button', { name: /Dark Chocolate Chip Cookie/ }).first().click();
  await expect(page.getByTestId('blocked-claim-banner')).toBeVisible();

  await page.getByRole('radio', { name: 'List' }).click();
  await expect(page.getByText('Label register')).toBeVisible();

  expect(errors).toEqual([]);
});

test('AC2 & AC3: nut-free claim is blocked by carry-over and unblocked by wet-clean in Contact matrix', async ({ page }, info) => {
  const phone = info.project.name === 'phone';
  await openApp(page, '/', SAFETY_LEAD);
  if (phone) await page.getByRole('button', { name: /^Today/ }).click();
  await page.getByRole('button', { name: /Dark Chocolate Chip Cookie/ }).first().click();
  await expect(page.getByTestId('blocked-claim-banner')).toBeVisible();

  // Check May contain on Label press (only Tree nuts, not gluten/milk already in recipe)
  await page.getByRole('link', { name: 'Label press' }).click();
  await expect(page.getByTestId('may-contain-line')).toContainText('Tree nuts');

  // Wet-clean the preceding Pecan Butter Shortbread run on Rolling Bench A
  if (phone) await page.getByRole('button', { name: 'More' }).click();
  await page.getByRole('link', { name: 'Contact matrix' }).click();
  await page.getByRole('button', { name: 'Mark wet-cleaned' }).first().click();

  // Return to Label press: May contain line is gone and nut-free is unblocked
  await page.getByRole('link', { name: 'Label press' }).click();
  await expect(page.getByTestId('may-contain-line')).toHaveCount(0);
});

test('AC4 & AC5: owner cannot approve own label on Sign-off desk, and editing approved product returns it to draft', async ({ page }) => {
  await openApp(page, '/signoff', SAFETY_LEAD);
  // Hannah owns Marzipan Holiday Stollen -> clicking Approve (own) shows SoD error
  await page.getByRole('button', { name: 'Approve (own)' }).click();
  await expect(page.getByText(/cannot approve their own label/i)).toBeVisible();

  // Edit an approved product on Label press (Pecan Butter Shortbread)
  await page.getByRole('link', { name: 'Label press' }).click();
  await page.getByLabel('Product').selectOption({ label: 'Pecan Butter Shortbread' });
  await page.getByRole('button', { name: 'Add line' }).click();
  await expect(page.getByText(/Approval cleared by recipe edit/i)).toBeVisible();
});

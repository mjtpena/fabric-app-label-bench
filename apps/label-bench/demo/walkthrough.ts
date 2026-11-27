import type { DemoScript } from '@x10/shared/demo';

export const script: DemoScript = {
  title: 'Label Bench',
  scenes: [
    {
      name: 'Hook & Thread Map',
      say: [
        'At a school fair, guessing may contain nuts or rolling a nut-free cookie on a pecan bench is a real hazard.',
        'Label Bench maps every product as a coloured thread pinned across the bake kitchen.',
        'Soft flour-dust clouds settle wherever an allergen carries over from an uncleaned run or dry-only station.',
      ],
      run: async ({ page }) => {
        await page.goto('/#/');
        await page.getByTestId('paper-tag').waitFor();
      },
    },
    {
      name: 'Lens & Today Focus',
      say: [
        'The Today panel surfaces blocked free-from claims, cleared approvals, and stale ingredient specs.',
        'Selecting Dark Chocolate Chip Cookie highlights its blocked nut-free claim and shows Tree nuts in its May contain tag.',
        'Switch to the Allergen lens or View-As Baker to focus on a single allergen trail or your own bakes.',
      ],
      run: async ({ page }) => {
        await page.getByRole('button', { name: /Dark Chocolate Chip Cookie/ }).first().click();
        await page.getByTestId('blocked-claim-banner').waitFor();
        await page.getByRole('radiogroup', { name: 'Lens' }).getByRole('radio', { name: /Allergen/ }).click();
        await page.getByRole('radio', { name: 'Baker', exact: true }).click();
        await page.getByRole('radio', { name: 'Safety lead' }).click();
      },
    },
    {
      name: 'Label Press & Wet-Clean Unblock',
      say: [
        'On the Label press, compound ingredients over two percent expand automatically with all fourteen allergens in bold.',
        'In the Contact matrix, marking the preceding pecan shortbread run wet-cleaned clears the carry-over.',
        'On the Sign-off desk, separation of duties ensures a product owner can never approve their own label.',
      ],
      run: async ({ page }) => {
        await page.getByRole('link', { name: 'Label press' }).click();
        await page.getByTestId('a6-label-preview').waitFor();
        await page.getByRole('link', { name: 'Contact matrix' }).click();
        await page.getByRole('button', { name: 'Mark wet-cleaned' }).first().click();
        await page.getByRole('link', { name: 'Sign-off desk' }).click();
      },
    },
  ],
};

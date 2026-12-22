import { expect, test } from '@playwright/test';

test('someone can find an idea using only the keyboard', async ({ page }) => {
  await page.goto('/');
  const link = page.getByRole('link', { name: 'Remember my last search' });
  await expect(link).toBeVisible();
  for (let i = 0; i < 20; i++) {
    await page.keyboard.press('Tab');
    if (await link.evaluate((node) => node === document.activeElement)) break;
  }
  await expect(link).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(
    page.getByRole('heading', { name: 'Remember my last search' }),
  ).toBeVisible();
});

test('someone with two boards can switch between them', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByLabel('Board')).toHaveCount(0);
  await page.getByLabel('Viewing as').selectOption('terry-staff');
  await page.getByLabel('Board').selectOption('operations');
  await expect(
    page.getByRole('link', { name: 'Clearer names for shared folders' }),
  ).toBeVisible();
});

test('the pages fit a phone without scrolling sideways', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  for (const address of ['/', '/?status=released', '/ideas/1001']) {
    await page.goto(address);
    await expect(page.locator('.circle').first()).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  }
});

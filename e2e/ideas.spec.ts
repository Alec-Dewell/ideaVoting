import { expect, test, type Page } from '@playwright/test';

const ALL_IDEAS = '/boards/front-office/ideas';

test('someone can open and close an idea using only the keyboard', async ({
  page,
}) => {
  await page.goto(ALL_IDEAS);
  const link = page.getByRole('link', { name: 'Remember my last search' });
  await expect(link).toBeVisible();
  for (let i = 0; i < 40; i++) {
    await page.keyboard.press('Tab');
    if (await link.evaluate((node) => node === document.activeElement)) break;
  }
  await expect(link).toBeFocused();
  await page.keyboard.press('Enter');
  const panel = page.getByRole('dialog', { name: 'Remember my last search' });
  await expect(panel).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(panel).toHaveCount(0);
  // Back to where they were, not to the top of the page.
  await expect(link).toBeFocused();
});

test('someone with two boards can switch between them', async ({ page }) => {
  await page.goto(ALL_IDEAS);
  await expect(page.getByLabel('Viewing as')).toBeVisible();
  await expect(page.getByLabel('Board')).toHaveCount(0);
  await page.getByLabel('Viewing as').selectOption('terry-staff');
  await page.getByLabel('Board').selectOption('operations');
  await expect(
    page
      .locator('.deck-card:not(.under)')
      .getByRole('heading', { name: 'Clearer names for shared folders' }),
  ).toBeVisible();
});

test('going back returns to the same list, in the same place', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1000, height: 500 });
  await page.goto(`${ALL_IDEAS}?status=in-progress&sort=votes`);
  const link = page.getByRole('link', { name: 'Keyboard shortcuts' });
  await link.scrollIntoViewIfNeeded();
  const before = await page.evaluate(() => window.scrollY);
  await link.click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page).toHaveURL(/status=in-progress&sort=votes$/);
  expect(await page.evaluate(() => window.scrollY)).toBe(before);
});

test('parked ideas can be found, unless a PM has hidden them', async ({
  page,
}) => {
  await page.goto(ALL_IDEAS);
  await page.getByRole('link', { name: /^Not going ahead/ }).click();
  await expect(page.getByText('No reason given yet')).toBeVisible();
  const search = page.getByLabel('Search every idea');
  await search.fill('animated');
  await expect(
    page.getByRole('link', { name: 'Animated backgrounds' }),
  ).toBeVisible();
  await search.fill('hold music');
  await expect(page.getByText('No ideas match “hold music”.')).toBeVisible();
});

const sidewaysScroll = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

// 320 is the narrowest phone, 375 a common one, and 1024 has the side menu.
for (const width of [320, 375, 1024]) {
  test(`the pages fit a screen ${width} pixels wide`, async ({ page }) => {
    await page.setViewportSize({ width, height: 740 });
    await page.goto('/');
    // Someone with two boards, because they see every menu.
    await page.getByLabel('Viewing as').selectOption('terry-staff');
    await expect(page.getByLabel('Board')).toBeVisible();
    for (const address of [
      '/',
      ALL_IDEAS,
      `${ALL_IDEAS}?status=released`,
      '/boards/front-office/activity',
      '/ideas/1001',
    ]) {
      await page.goto(address);
      await expect(page.locator('h1')).toBeVisible();
      expect(await sidewaysScroll(page), address).toBeLessThanOrEqual(0);
      const [box, header] = await Promise.all([
        page.getByLabel('Viewing as').boundingBox(),
        page.locator('header').boundingBox(),
      ]);
      const edge = (header?.x ?? 0) + (header?.width ?? 0);
      expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(edge);
    }
  });
}

import { expect, test } from '@playwright/test';

test('you can switch between made-up people', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Would this help you?',
  );
  const switcher = page.getByLabel('Viewing as');
  await expect(switcher).toHaveValue('sam-staff');
  await switcher.selectOption('pat-pm');
  await expect(switcher).toHaveValue('pat-pm');
  // Only people with two boards get this menu.
  await expect(page.getByLabel('Board')).toBeVisible();
});

test('the page recovers after the API was unavailable', async ({ page }) => {
  await page.route('**/api/me', (route) => route.abort());
  await page.goto('/');
  await expect(page.getByRole('alert')).toContainText('Cannot reach the API.');

  await page.unroute('**/api/me');
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByLabel('Viewing as')).toBeVisible();
});

test('the Swagger page lists the health check', async ({ page }) => {
  await page.goto('/api/docs/');
  await expect(page.getByText('/api/health', { exact: true })).toBeVisible();
});

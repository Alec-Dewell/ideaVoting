import { expect, test } from '@playwright/test';

test('the page shows that it has reached the API', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Idea Voting',
  );
  await expect(page.getByRole('status')).toHaveText('Connected to the API.');
});

test('the page recovers after the API was unavailable', async ({ page }) => {
  await page.route('**/api/health', (route) => route.abort());
  await page.goto('/');
  await expect(page.getByRole('alert')).toContainText('Cannot reach the API.');

  await page.unroute('**/api/health');
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByRole('status')).toHaveText('Connected to the API.');
});

test('the Swagger page lists the health check', async ({ page }) => {
  await page.goto('/api/docs/');
  await expect(page.getByText('/api/health', { exact: true })).toBeVisible();
});

import { expect, test } from '@playwright/test';

test('you can switch between made-up people', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Idea Voting',
  );
  await expect(page.getByTestId('current-user')).toHaveText(
    'Sam Sample (Staff)',
  );
  await page.getByLabel('Switch user').selectOption('pat-pm');
  await expect(page.getByTestId('current-user')).toHaveText(
    'Pat Placeholder (Product manager)',
  );
});

test('the page recovers after the API was unavailable', async ({ page }) => {
  await page.route('**/api/me', (route) => route.abort());
  await page.goto('/');
  await expect(page.getByRole('alert')).toContainText('Cannot reach the API.');

  await page.unroute('**/api/me');
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByTestId('current-user')).toBeVisible();
});

test('the Swagger page lists the health check', async ({ page }) => {
  await page.goto('/api/docs/');
  await expect(page.getByText('/api/health', { exact: true })).toBeVisible();
});

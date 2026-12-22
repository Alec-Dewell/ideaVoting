import { expect, test } from '@playwright/test';

test('a vote is counted once, even from two open tabs', async ({
  page,
  context,
}) => {
  const other = await context.newPage();
  await page.goto('/ideas/1002');
  await other.goto('/ideas/1002');

  await page.getByRole('button', { name: /^Vote:/ }).click();
  await expect(page.getByText('1 vote', { exact: true })).toBeVisible();
  await other.getByRole('button', { name: /^Vote:/ }).click();
  await expect(other.getByText('1 vote', { exact: true })).toBeVisible();

  // The vote is saved, so it is still there after a reload.
  await page.reload();
  await page.getByRole('button', { name: /^Vote:/, pressed: true }).click();
  await expect(page.getByText('0 votes', { exact: true })).toBeVisible();
});

test('only a PM or an admin sees who voted', async ({ page }) => {
  await page.goto('/ideas/1004');
  await expect(page.getByRole('button', { name: /^Vote:/ })).toBeVisible();
  await expect(page.getByText('Who voted')).toHaveCount(0);

  await page.getByLabel('Viewing as').selectOption('pat-pm');
  await page
    .getByRole('link', { name: 'Warn me about duplicate records' })
    .click();
  await expect(page.getByRole('list', { name: 'Voters' })).toContainText(
    'Terry Test',
  );
});

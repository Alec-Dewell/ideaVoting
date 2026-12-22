import { expect, test, type Page } from '@playwright/test';

test('a vote is counted once, even from two open tabs', async ({
  page,
  context,
}) => {
  const other = await context.newPage();
  await page.goto('/ideas/1002');
  await other.goto('/ideas/1002');
  const panel = page.getByRole('dialog');
  const otherPanel = other.getByRole('dialog');

  await panel.getByRole('button', { name: /^Vote:/ }).click();
  await expect(panel.getByText('1 vote', { exact: true })).toBeVisible();
  await otherPanel.getByRole('button', { name: /^Vote:/ }).click();
  await expect(otherPanel.getByText('1 vote', { exact: true })).toBeVisible();

  // The vote is saved, so it is still there after a reload.
  await page.reload();
  await panel.getByRole('button', { name: /^Vote:/, pressed: true }).click();
  await expect(panel.getByText('0 votes', { exact: true })).toBeVisible();
});

test('only a PM or an admin sees who voted', async ({ page }) => {
  await page.goto('/ideas/1004');
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.getByText('Who voted', { exact: true })).toHaveCount(0);

  await page.getByRole('button', { name: 'Close' }).click();
  await page.getByLabel('Viewing as').selectOption('pat-pm');
  await expect(page.getByLabel('Board')).toBeVisible();
  await page.goto('/ideas/1004');
  await expect(page.getByRole('list', { name: 'Voters' })).toContainText(
    'Terry Test',
  );
});

async function swipe(page: Page, distance: number) {
  const box = await page.locator('.swipeable').boundingBox();
  if (!box) throw new Error('There is no card to swipe.');
  const x = box.x + box.width / 2;
  const y = box.y + 20;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + distance, y, { steps: 5 });
  await page.mouse.up();
}

test('someone can skip, vote and undo by swiping', async ({ page }) => {
  await page.goto('/');
  // Someone the other tests do not vote as, because they share a database.
  await page.getByLabel('Viewing as').selectOption('alex-admin');
  const card = page.locator('.deck-card:not(.under)');
  const title = card.getByRole('heading');
  await expect(page.getByLabel('Board')).toBeVisible();
  const first = await title.textContent();

  await swipe(page, 60);
  await expect(title).toHaveText(first ?? '');
  await swipe(page, -200);
  await expect(title).not.toHaveText(first ?? '');
  await card.getByRole('button', { name: 'Bring back the last one' }).click();
  await expect(title).toHaveText(first ?? '');

  await swipe(page, 200);
  const undo = card.getByRole('button', { name: 'Undo vote' });
  await expect(undo).toBeVisible();
  await expect(title).toHaveText(first ?? '');
  await undo.click();
  await expect(
    card.getByRole('button', { name: 'Yes, I want this' }),
  ).toBeVisible();
});

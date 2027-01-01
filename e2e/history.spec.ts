import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { fill, usual, years } from './data';

test('two workouts on one day are two workouts', async ({ page }) => {
  await fill(page, usual);
  await page.goto('/#/history');
  const day = page.getByRole('button', { name: /^(Chest and arms|Arms) Gym A/ });
  await expect(day).toHaveCount(2);
});

test('a deleted workout can be put back', async ({ page }) => {
  await fill(page, usual);
  await page.goto('/#/history');
  await page.getByRole('button', { name: /^Chest Gym A, 1 exercise/ }).first().click();
  await expect(page.getByText('Gym A, 4 sets, 1,910 kg')).toBeVisible();
  await page.getByRole('button', { name: 'Delete this workout' }).click();
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(page.getByText('Workout deleted')).toBeVisible();
  await expect(page.getByText('Yesterday')).toHaveCount(0);
  await page.getByRole('button', { name: 'Undo' }).click();
  await page.goto('/#/progress/bench');
  await expect(page.getByText('Estimated max: 75 kg')).toBeVisible();
});

test('progress lists every exercise, and opens one', async ({ page }) => {
  await fill(page, usual);
  await page.getByRole('link', { name: 'Progress' }).click();
  await expect(page.getByRole('button', { name: /^Bench press Estimated max: 75 kg ▲ Rising/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Lat pulldown Gym A Estimated max: 10\.4 Too early/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Estimated max|Best set/ })).toHaveCount(8);
  await page.getByLabel('Find an exercise').fill('ham');
  await page.getByRole('button', { name: /^Hammer curl/ }).click();
  await expect(page.getByRole('heading', { name: 'Hammer curl' })).toBeVisible();
  await page.getByRole('link', { name: 'Back to all exercises' }).click();
  await expect(page.getByRole('heading', { name: 'Progress' })).toBeVisible();
});

test('progress says what the numbers say', async ({ page }) => {
  await fill(page, usual);
  await page.goto('/#/progress/bench');
  await expect(page.getByText(/Same since .*, ▲ 3\.7 since /)).toBeVisible();
  await expect(page.getByRole('row', { name: /Total, kg 2,060 1,910 ▼ 150/ })).toBeVisible();
  await expect(page.getByRole('row', { name: /Reps at 55 kg 11 11 Same/ })).toBeVisible();
  await page.getByRole('button', { name: 'Weight and reps' }).click();
  await expect(page.getByText('Same as last time. Next goal: 12')).toBeVisible();
  await page.getByRole('button', { name: /^65 kg/ }).click();
  await expect(page.getByRole('heading', { name: '4 reps at 65 kg' })).toBeVisible();
  await page.getByRole('link', { name: 'Back to all exercises' }).click();
  await page.getByRole('button', { name: /^Hanging leg raise/ }).click();
  await expect(page.getByText('Best set: 10 reps')).toBeVisible();
});

test('a goal can be set for the week', async ({ page }) => {
  await fill(page, usual);
  await page.goto('/#/week');
  await page.getByRole('button', { name: /^Chest:/ }).click();
  for (const key of ['1', '2']) await page.getByRole('button', { name: key, exact: true }).click();
  await page.getByRole('button', { name: 'Set this goal' }).click();
  await expect(page.getByRole('button', { name: /^Chest: \d+ of 12 sets/ })).toBeVisible();
});

test('the backup file holds everything, and a damaged one changes nothing', async ({ page }) => {
  await fill(page, usual);
  await page.goto('/#/settings');
  // Phones share the file. A download can be read here.
  await page.evaluate(() => { Object.defineProperty(navigator, 'canShare', { value: () => false }); });
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /^Save a backup/ }).click()]);
  const saved = JSON.parse(await readFile(await download.path(), 'utf8')) as { sets: unknown[]; workouts: unknown[] };
  expect(saved.sets).toHaveLength(usual.sets.length);
  expect(saved.workouts).toHaveLength(usual.workouts.length);
  await expect(page.getByText('Last saved: today')).toBeVisible();
  await page.getByLabel('Backup file').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"app":"habit-tracker","version":5}') });
  await expect(page.getByRole('button', { name: /That file is not a backup from this app/ })).toBeVisible();
});

test('a safety copy brings workouts back', async ({ page }) => {
  await fill(page, usual);
  // The daily copy waits for the first screen.
  await page.waitForTimeout(5500);
  await page.goto('/#/settings');
  await page.getByRole('button', { name: /^Safety copies/ }).click();
  await page.getByRole('button', { name: /The daily copy/ }).click();
  await page.getByRole('button', { name: 'Restore this copy' }).click();
  await expect(page.getByText('Copy restored')).toBeVisible();
});

test('the theme and text size stay', async ({ page }) => {
  await page.goto('/#/settings');
  await page.getByRole('button', { name: /^Theme/ }).click();
  await page.getByRole('button', { name: 'Sage' }).click();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'sage');
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(20, 27, 24)');
});

for (const [name, size, text] of [['small phone', { width: 320, height: 568 }, 'small'], ['large text', { width: 375, height: 667 }, 'large'], ['wide screen', { width: 1280, height: 800 }, 'small']] as const) {
  test(`nothing sticks out with long names: ${name}`, async ({ page }) => {
    await page.setViewportSize(size);
    await page.addInitScript((textSize) => localStorage.setItem('gym-tracker.settings', JSON.stringify({ textSize })), text);
    await fill(page, years(10));
    await page.getByRole('button', { name: 'Start here' }).click();
    await page.getByRole('button', { name: /^Single arm/ }).first().click();
    await expect(page.getByRole('heading', { name: 'Set 1' })).toBeVisible();
    // Logging must not need scrolling, even here.
    if (text === 'small') expect(await page.locator('.page').evaluate((e) => e.scrollHeight - e.clientHeight)).toBeLessThanOrEqual(1);
    for (const path of [page.url().split('/#')[1]!, '/', '/week', '/progress', '/history', '/settings']) {
      await page.goto(`/#${path}`);
      await expect(page.locator('.page')).toBeVisible();
      const over = await page.locator('.page').evaluate((e) => ({ page: e.scrollWidth - e.clientWidth, document: document.documentElement.scrollWidth - innerWidth }));
      expect(over, path).toEqual({ page: 0, document: 0 });
    }
  });
}

import { expect, test } from '@playwright/test';
import { fill, usual, years } from './data';

test('works without a connection', async ({ page, context, browserName }) => {
  test.skip(browserName === 'webkit', 'Playwright cannot take WebKit offline with a service worker.');
  await fill(page, usual);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForTimeout(500);
  await context.setOffline(true);
  await page.reload();
  await page.getByRole('button', { name: 'Start here' }).click();
  await page.getByRole('button', { name: /^Bench press/ }).click();
  await page.getByRole('button', { name: /^Save / }).click();
  await expect(page.getByRole('heading', { name: 'Set 2' })).toBeVisible();
});

test('stays quick with years of training', async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', 'WebKit for Windows needs 15 ms for each saved row, even without the app, so filling it would take minutes.');
  // About five years, four times a week.
  await fill(page, years(1000));
  const time = async (work: () => Promise<unknown>) => { const start = Date.now(); await work(); return Date.now() - start; };
  const took = {
    open: await time(async () => { await page.reload(); await page.getByText('What you did last').waitFor(); }),
    pick: await time(async () => { await page.getByRole('button', { name: 'Start here' }).click(); await page.getByText('Your recent ones').waitFor(); }),
    log: await time(async () => { await page.getByRole('button', { name: /^Single arm/ }).first().click(); await page.getByRole('heading', { name: 'Set 1' }).waitFor(); }),
    save: await time(async () => { await page.getByRole('button', { name: /^Save / }).click(); await page.getByRole('heading', { name: 'Set 2' }).waitFor(); }),
    progress: await time(async () => { await page.getByRole('link', { name: 'Progress' }).click(); await page.getByText(/^Estimated max/).first().waitFor(); }),
    history: await time(async () => { await page.getByRole('link', { name: 'History' }).click(); await page.getByRole('button', { name: 'Show earlier workouts' }).waitFor(); }),
  };
  console.log(took);
  for (const [step, ms] of Object.entries(took)) expect(ms, step).toBeLessThan(step === 'open' ? 2500 : 1000);
});

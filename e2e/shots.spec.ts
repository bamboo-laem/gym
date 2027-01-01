import { test } from '@playwright/test';
import { fill, usual, years } from './data';

// Pictures of every screen, to look at. Run with: npx playwright test shots
test('pictures', async ({ page }, info) => {
  test.skip(!process.env.SHOTS);
  test.setTimeout(90_000);
  const shot = async (name: string) => { await page.waitForTimeout(450); await page.screenshot({ path: `test-results/shots/${info.project.name}-${name}.png` }); };
  await page.goto('/');
  await page.getByText('Welcome').waitFor();
  await shot('00-welcome');
  await fill(page, usual);
  await page.waitForTimeout(5300);
  await shot('01-start');
  await page.goto('/#/week'); await shot('10-week');
  await page.goto('/#/progress'); await shot('19-progress');
  await page.goto('/#/progress/bench'); await shot('11-strength');
  await page.getByRole('button', { name: 'Weight and reps' }).click(); await shot('12-reps');
  await page.goto('/#/history'); await shot('13-history');
  await page.getByText('Chest', { exact: true }).first().click(); await shot('14-past');
  await page.goto('/#/settings'); await shot('15-settings');
  await page.getByRole('button', { name: /^Online backup/ }).click(); await shot('17-online');
  await page.getByRole('button', { name: 'Close' }).click(); await page.getByRole('dialog').waitFor({ state: 'detached' });
  await page.getByRole('button', { name: /Theme/ }).click(); await shot('16-theme');
  await page.goto('/#/');
  await page.reload();
  await page.getByRole('button', { name: 'Start here' }).click();
  await shot('02-pick');
  await page.getByRole('button', { name: /^Bench press/ }).click(); await shot('03-log-empty');
  for (const n of [1, 2, 3]) { await page.waitForTimeout(550); await page.getByRole('button', { name: /^Save / }).click(); await page.getByRole('heading', { name: `Set ${n + 1}` }).waitFor(); }
  await shot('04-log');
  await page.getByRole('spinbutton', { name: 'Weight' }).click(); await shot('05-type');
  await page.getByRole('button', { name: 'Close' }).click(); await page.getByRole('dialog').waitFor({ state: 'detached' });
  await page.getByRole('button', { name: 'More', exact: true }).click(); await shot('18-more');
  await page.getByRole('button', { name: /^Weight steps/ }).click(); await shot('06-step');
  await page.getByRole('button', { name: 'Close' }).click(); await page.getByRole('dialog').waitFor({ state: 'detached' });
  await page.getByRole('button', { name: 'Next exercise' }).click(); await shot('07-next');
  await page.getByRole('button', { name: /^Lat pulldown/ }).click(); await shot('08-machine');
  await page.getByRole('button', { name: 'A different machine' }).click(); await shot('09-new-machine');
});

for (const [name, width, height, textSize, theme] of [['tiny', 320, 568, 'small', 'sage'], ['se', 375, 667, 'large', 'rose'], ['wide', 1000, 800, 'small', 'slate']] as const) {
  test(`pictures ${name}`, async ({ page }, info) => {
    test.skip(!process.env.SHOTS);
    test.setTimeout(60_000);
    await page.setViewportSize({ width, height });
    await page.addInitScript((settings) => localStorage.setItem('gym-tracker.settings', JSON.stringify(settings)), { textSize, theme });
    const shot = async (at: string) => { await page.waitForTimeout(450); await page.screenshot({ path: `test-results/shots/${info.project.name}-${name}-${at}.png` }); };
    await fill(page, name === 'tiny' ? years(40) : usual);
    await shot('1');
    await page.goto('/#/week'); await shot('5');
    await page.goto('/#/progress'); await shot('6');
    await page.locator('.group button').first().click(); await shot('3');
    await page.getByRole('button', { name: 'Weight and reps' }).click(); await shot('4');
    await page.goto('/#/');
    await page.getByRole('button', { name: 'Start here' }).click();
    await page.getByRole('button', { name: name === 'tiny' ? /^Single arm/ : /^Bench press/ }).first().click();
    await page.getByRole('button', { name: /^Save / }).click();
    await shot('2');
  });
}

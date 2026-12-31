import { expect, test, type Page } from '@playwright/test';
import { fill, usual } from './data';

const save = (page: Page) => page.getByRole('button', { name: /^Save / });
const wheel = (page: Page, name: string) => page.getByRole('spinbutton', { name });

test('from nothing to a first workout, which is still there after a reload', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Add your gym' }).click();
  await page.getByLabel('Name').fill('City gym');
  await page.getByRole('button', { name: 'Start here' }).click();
  await page.getByLabel('Find an exercise').fill('bench');
  await page.getByRole('button', { name: /^Bench press/ }).click();
  await expect(page.getByText('Your first time. Start light.')).toBeVisible();
  await expect(save(page)).toHaveText('Save 20 kg for 10 reps');
  await save(page).click();
  await expect(page.getByRole('heading', { name: 'Set 2' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Set 2' })).toBeVisible();
  await page.getByRole('button', { name: 'Next exercise' }).click();
  await expect(page.getByText('1 set, 200 kg')).toBeVisible();
  await page.getByRole('button', { name: 'Finish workout' }).click();
  await expect(page.getByText('Workout finished')).toBeVisible();
  await expect(page.getByText('What you did last')).toBeVisible();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByRole('heading', { name: 'What’s next?' })).toBeVisible();
});

test('the wheels start from last time, turn, and take typed numbers', async ({ page }) => {
  await fill(page, usual);
  await page.getByRole('button', { name: 'Start here' }).click();
  await page.getByRole('button', { name: /^Bench press/ }).click();
  await expect(save(page)).toHaveText('Save 25 kg for 10 reps');
  await wheel(page, 'Weight').evaluate((box) => { box.scrollTop += (box.firstElementChild as HTMLElement).offsetHeight * 4; });
  await expect(save(page)).toHaveText('Save 30 kg for 10 reps');
  await wheel(page, 'Reps').press('ArrowUp');
  await expect(save(page)).toHaveText('Save 30 kg for 11 reps');

  await page.getByRole('button', { name: 'Steps of' }).click();
  await page.getByRole('button', { name: '0.5', exact: true }).click();
  await page.getByRole('dialog').waitFor({ state: 'detached' });
  await wheel(page, 'Weight').press('ArrowUp');
  await expect(save(page)).toHaveText('Save 30.5 kg for 11 reps');
  // The step belongs to the exercise.
  await page.reload();
  await expect(page.getByRole('button', { name: 'Steps of 0.5 kg' })).toBeVisible();

  await page.getByRole('button', { name: 'Type it' }).click();
  for (const key of ['5', '2', 'Point', '3']) await page.getByRole('button', { name: key, exact: true }).click();
  await page.getByRole('button', { name: /^Reps:/ }).click();
  for (const key of ['1', '4']) await page.getByRole('button', { name: key, exact: true }).click();
  await page.getByRole('button', { name: 'Set the wheels' }).click();
  await expect(save(page)).toHaveText('Save 52.3 kg for 14 reps');
  await expect(wheel(page, 'Weight')).toHaveAttribute('aria-valuenow', '52.3');
});

test('a long turn never runs out of numbers', async ({ page }) => {
  await fill(page, usual);
  await page.getByRole('button', { name: 'Start here' }).click();
  await page.getByRole('button', { name: /^Bench press/ }).click();
  for (let i = 0; i < 3; i++) {
    await wheel(page, 'Weight').evaluate((box) => { box.scrollTop = box.scrollHeight; });
    await page.waitForTimeout(400);
  }
  expect(Number(await wheel(page, 'Weight').getAttribute('aria-valuenow'))).toBeGreaterThan(200);
  // What the button says is what stands in the middle.
  const middle = await wheel(page, 'Weight').evaluate((box) => {
    const { left, top, width, height } = box.getBoundingClientRect();
    return document.elementFromPoint(left + width / 2, top + height / 2)!.textContent;
  });
  await expect(save(page)).toContainText(middle.replace('kg', ''));
});

test('two quick taps save one set', async ({ page }) => {
  await fill(page, usual);
  await page.getByRole('button', { name: 'Start here' }).click();
  await page.getByRole('button', { name: /^Bench press/ }).click();
  await save(page).dblclick();
  await expect(page.getByRole('heading', { name: 'Set 2' })).toBeVisible();
  await page.waitForTimeout(300);
  await expect(page.getByRole('heading', { name: 'Set 2' })).toBeVisible();
});

test('a set can be corrected, removed and put back', async ({ page }) => {
  await fill(page, usual);
  await page.getByRole('button', { name: 'Start here' }).click();
  await page.getByRole('button', { name: /^Bench press/ }).click();
  await save(page).click();
  await page.getByRole('button', { name: 'Edit sets' }).click();
  await page.getByRole('button', { name: /25 kg for 10 reps/ }).click();
  for (const key of ['3', '0']) await page.getByRole('button', { name: key, exact: true }).click();
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await page.getByRole('button', { name: /30 kg for 10 reps/ }).click();
  await page.getByRole('button', { name: 'Remove this set' }).click();
  await expect(page.getByText('No sets yet.')).toBeVisible();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByRole('button', { name: /30 kg for 10 reps/ })).toBeVisible();
});

test('each machine keeps its own history', async ({ page }) => {
  await fill(page, usual);
  await page.getByRole('button', { name: 'Start here' }).click();
  await page.getByRole('button', { name: /^Lat pulldown/ }).click();
  await page.getByRole('button', { name: /With numbers/ }).click();
  await expect(save(page)).toHaveText('Save Number 7 for 12 reps');
  await expect(page.getByText('12 reps last time. Try more weight.')).toBeVisible();
  await page.getByRole('button', { name: 'Change machine' }).click();
  await page.getByRole('button', { name: /With kg/ }).click();
  await expect(save(page)).toHaveText('Save 30 kg for 12 reps');
});

test('a machine from one gym is unknown in another', async ({ page }) => {
  await fill(page, usual);
  await page.getByRole('button', { name: /^Gym B/ }).click();
  // Free weights weigh the same everywhere.
  await expect(page.getByRole('button', { name: /^Bench press 55 kg for 11 reps/ })).toBeVisible();
  await page.getByRole('button', { name: /^Lat pulldown/ }).click();
  await page.getByRole('button', { name: /Just numbers/ }).click();
  await expect(page.getByText('Your first time. Start light.')).toBeVisible();
});

test('a missing exercise is added from the search', async ({ page }) => {
  await fill(page, usual);
  await page.getByRole('button', { name: 'Start here' }).click();
  await page.getByLabel('Find an exercise').fill('Zottman curl');
  await page.getByRole('button', { name: 'Add “Zottman curl” as a new one' }).click();
  await page.getByRole('button', { name: 'Arms', exact: true }).last().click();
  await page.getByRole('button', { name: 'Dumbbell', exact: true }).click();
  await page.getByRole('button', { name: 'Add exercise' }).click();
  await expect(page.getByRole('heading', { name: 'Zottman curl' })).toBeVisible();
});

import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { fill, usual } from './data';

test.use({ serviceWorkers: 'block' });

/** Answers as the server does, for every phone that is given to it. */
function fakeServer() {
  const stored = new Map<string, { key: string; revision: number; content: string | null }>();
  let revision = 0;
  let isDown = false;
  const connect = (context: BrowserContext) => context.route(/\/v1\//, async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const headers = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': '*' };
    const answer = (body: unknown, status = 200) => route.fulfill({ status, headers, json: body });
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    if (isDown) return route.abort();
    switch (`${request.method()} ${url.pathname}`) {
      case 'POST /v1/sign-in/code': return answer({ challenge: 'c', expiresInSeconds: 600 }, 202);
      case 'POST /v1/sign-in':
        return (request.postDataJSON() as { code: string }).code === '123456'
          ? answer({ token: 't', account: 'a', isNew: stored.size === 0 })
          : answer({ error: { code: 'wrong-code', message: 'That code is wrong or no longer works. Ask for a new one.' } }, 400);
      case 'POST /v1/backup': {
        const { records } = request.postDataJSON() as { records: { key: string; base: number; content: string | null }[] };
        revision++;
        for (const { key, base, content } of records) if ((stored.get(key)?.revision ?? 0) === base) stored.set(key, { key, revision, content });
        return answer({ account: 'a', revision, records: records.map(({ key }) => stored.get(key)) });
      }
      case 'GET /v1/backup': {
        const after = Number(url.searchParams.get('after'));
        return answer({ account: 'a', records: [...stored.values()].filter((one) => one.revision > after).sort((a, b) => a.revision - b.revision), next: null });
      }
      default: return route.fulfill({ status: 204, headers });
    }
  });
  return { connect, stored, setDown: (down: boolean) => { isDown = down; } };
}

async function signIn(page: Page) {
  await page.getByLabel('Your email').fill('me@example.com');
  await page.getByRole('button', { name: 'Email me a code' }).click();
  await page.getByLabel('Code').fill('123 456');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
}

test('workouts come back on a new phone', async ({ page, context, browser }) => {
  const server = fakeServer();
  await server.connect(context);
  await fill(page, usual);
  await page.goto('/#/settings');
  await page.getByRole('button', { name: /^Online backup/ }).click();
  await page.getByRole('button', { name: 'Email me a code' }).click();
  await expect(page.getByText('Type your whole email address.')).toBeVisible();
  await signIn(page);
  await expect(page.getByRole('button', { name: /^Online backup Everything is backed up/ })).toBeVisible();
  expect([...server.stored.keys()].filter((key) => key.startsWith('workout/'))).toHaveLength(usual.workouts.length);

  const other = await browser.newContext({ serviceWorkers: 'block' });
  await server.connect(other);
  const phone = await other.newPage();
  await phone.goto('/');
  await phone.getByRole('button', { name: /^Sign in to the online backup/ }).click();
  await signIn(phone);
  await expect(phone.getByText('What you did last')).toBeVisible();
  await phone.goto('/#/progress/bench');
  await expect(phone.getByText('About 75 kg for one rep')).toBeVisible();
  await other.close();
});

test('a wrong code and a lost connection are explained, and training goes on', async ({ page, context }) => {
  const server = fakeServer();
  await server.connect(context);
  await fill(page, usual);
  await page.goto('/#/settings');
  await page.getByRole('button', { name: /^Online backup/ }).click();
  await page.getByLabel('Your email').fill('me@example.com');
  await page.getByRole('button', { name: 'Email me a code' }).click();
  await page.getByLabel('Code').fill('999999');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByText('That code is wrong or no longer works.')).toBeVisible();
  // The phone may reload the app while the user is in Mail.
  await page.reload();
  await page.getByRole('button', { name: /^Online backup/ }).click();
  await page.getByLabel('Code').fill('123456');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('button', { name: /^Online backup Everything is backed up/ })).toBeVisible();

  server.setDown(true);
  await page.getByRole('button', { name: /^Online backup/ }).click();
  await page.getByRole('button', { name: 'Back up now' }).click();
  await expect(page.getByText(/cannot be reached. Your workouts are safe on this phone/)).toBeVisible();
  server.setDown(false);
  await page.getByRole('button', { name: 'Back up now' }).click();
  await expect(page.getByText(/^Everything is backed up. Last/)).toBeVisible();
  await page.getByRole('button', { name: 'Sign out', exact: true }).click();
  await page.getByRole('button', { name: 'Sign out', exact: true }).last().click();
  await expect(page.getByText('The online backup is off.')).toBeVisible();
});

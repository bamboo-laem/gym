import { defineConfig, devices } from '@playwright/test';

const address = 'http://localhost:4273';
/** The online backup is only in a build that has an address for it. The tests answer for the server themselves. */
const env = { VITE_BACKUP_URL: process.env.VITE_BACKUP_URL ?? 'http://localhost:8787' };
const phone = { ...devices['iPhone 14'], defaultBrowserType: undefined };

export default defineConfig({
  testDir: 'e2e',
  workers: 3,
  reporter: 'list',
  use: { baseURL: address, ...phone, locale: 'en-NZ' },
  projects: [
    { name: 'chrome', use: { browserName: 'chromium', ...(process.env.CI ? {} : { channel: 'chrome' }) } },
    // The engine of every iPhone browser.
    { name: 'webkit', use: { browserName: 'webkit' } },
  ],
  webServer: { command: 'npm run build && npx vite preview --port 4273 --strictPort', url: address, env, reuseExistingServer: true },
});

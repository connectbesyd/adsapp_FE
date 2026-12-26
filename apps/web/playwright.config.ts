import { defineConfig } from '@playwright/test';

/**
 * End-to-end tests run against the REAL local stack (PRD §8): the API on
 * :4001 (with the worker), the web app on :3100 and the admin app on :3101.
 * Nothing is mocked. Test phones and the OTP code come from the API's
 * OTP_TEST_PHONES / OTP_TEST_CODE.
 */
const baseURL = process.env.E2E_WEB_URL ?? 'http://localhost:3100';

export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL,
    // Not a first visit: the mascot's "Need a hand?" would cover the page (guide.spec.ts tests it).
    storageState: {
      cookies: [],
      origins: [{ origin: new URL(baseURL).origin, localStorage: [{ name: 'adsapp.guide', value: 'done' }] }],
    },
    viewport: { width: 1440, height: 1000 },
    trace: 'retain-on-failure',
    // Use a system Chromium when Playwright's own browser isn't installed.
    launchOptions: process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
  },
});

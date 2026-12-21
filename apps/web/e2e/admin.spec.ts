import { expect, test } from '@playwright/test';
import { ADMIN_URL } from './helpers';

test.describe('admin (A-01, A-02)', () => {
  test('guests go to login; the server refuses a wrong password', async ({ page }) => {
    await page.goto(`${ADMIN_URL}/moderation`);
    await page.waitForURL(/\/login\?next=%2Fmoderation/);
    await page.getByLabel('Email').fill('not-an-email');
    await page.getByRole('button', { name: 'Continue' }).click();
    await expect(page.getByText(/Invalid email/i)).toBeVisible(); // shared schema
    await page.getByLabel('Email').fill('nobody@adsapp.local');
    await page.getByLabel('Password', { exact: true }).fill('definitely-wrong-password');
    await page.getByRole('button', { name: 'Continue' }).click();
    await expect(page.getByText(/Wrong email or password|Too many wrong passwords/)).toBeVisible();
  });

  test('an invalid invite link is refused by the server', async ({ page }) => {
    await page.goto(`${ADMIN_URL}/setup-password#token=this-token-is-not-a-real-invite-token`);
    await page.getByLabel('New password').fill('a-long-enough-password');
    await page.getByLabel('Repeat it').fill('a-long-enough-password');
    await page.getByRole('button', { name: 'Set password' }).click();
    await expect(page.getByText(/expired or was already used/)).toBeVisible();
  });
});

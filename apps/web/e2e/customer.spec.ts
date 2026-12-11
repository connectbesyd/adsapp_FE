import { expect, test } from '@playwright/test';
import { CUSTOMER_PHONE, fillPhoneLogin, setPilotLocation, SHOP_SLUG } from './helpers';

test.describe('customer (U-05, U-08, U-11, U-12, U-15, U-18)', () => {
  test('browse without login, then log in at the moment of value', async ({ page }) => {
    await setPilotLocation(page);
    await page.goto('/');
    // The first dev-server render of the home page can take ~10 s before the feed is fetched.
    await expect(page.getByRole('region', { name: 'Offers near you' }).getByRole('article').or(page.getByText('No offers nearby yet')).first()).toBeVisible({ timeout: 20_000 });

    await page.getByRole('button', { name: 'Log in' }).click();
    await page.getByLabel('Mobile number').fill('12345');
    await page.getByRole('button', { name: 'Send code' }).click();
    // The shared phone rule, before anything is sent.
    await expect(page.getByText('Enter a valid 10-digit Indian mobile number')).toBeVisible();

    await fillPhoneLogin(page, CUSTOMER_PHONE);
    await expect(page.locator('dialog[open]')).toHaveCount(0);

    await page.goto(`/s/${SHOP_SLUG}`);
    const follow = page.getByRole('button', { name: /^(Follow|Following)$/ });
    const before = (await follow.textContent())?.trim();
    await follow.click();
    await expect(follow).not.toHaveText(before!);
    await follow.click(); // back to how it was
    await expect(follow).toHaveText(before!);

    await page.goto('/profile');
    await expect(page.getByText(/\+91 90000 0000\d/)).toBeVisible();
    await page.reload(); // the refresh cookie restores the session
    await expect(page.getByText(/\+91 90000 0000\d/)).toBeVisible();
  });

  test('a wrong code is refused by the server', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Log in' }).click();
    await page.getByLabel('Mobile number').fill(CUSTOMER_PHONE);
    await page.getByRole('checkbox').check();
    await page.getByRole('button', { name: 'Send code' }).click();
    await page.getByLabel('6-digit code').fill('000000');
    await expect(page.getByText(/Wrong code|Too many/)).toBeVisible();
  });
});

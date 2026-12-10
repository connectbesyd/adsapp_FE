import { expect, test } from '@playwright/test';
import { fillPhoneLogin, OWNER_PHONE } from './helpers';

test('every owner dashboard screen loads from the API (S-03 – S-18)', async ({ page }) => {
  await page.goto('/shop/login');
  await fillPhoneLogin(page, OWNER_PHONE);
  await page.waitForURL('**/shop');
  for (const [path, heading] of [
    ['/shop/orders', 'Orders'],
    ['/shop/redeem', 'Redeem a coupon'],
    ['/shop/offers', 'Offers & coupons'],
    ['/shop/items', 'Items'],
    ['/shop/insights', 'Insights'],
    ['/shop/profile', 'Shop profile'],
    ['/shop/delivery', 'Home delivery'],
    ['/shop/billing', 'Plan & billing'],
    ['/shop/staff', 'Staff'],
    ['/shop/help', 'Help and support'],
  ] as const) {
    await page.goto(path);
    await expect(page.getByRole('heading', { name: heading, exact: true })).toBeVisible();
  }
});

test('guests are sent to the shop login', async ({ page }) => {
  await page.goto('/shop/orders');
  await page.waitForURL(/\/shop\/login\?next=%2Fshop%2Forders/);
});

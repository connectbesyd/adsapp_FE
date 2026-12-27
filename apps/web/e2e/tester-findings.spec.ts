import { expect, test } from '@playwright/test';
import { fillPhoneLogin, OWNER_PHONE } from './helpers';

/**
 * Reproductions for bugs in docs/review-2026-12-10/TEST-REPORT.md.
 * They fail until the bug is fixed. Real API, nothing mocked.
 */

// T-8: an unknown shop link shows "This isn't on Adsapp right now" but answers 200 (soft 404).
test('T-8: an unknown shop slug answers HTTP 404', async ({ page }) => {
  const res = await page.goto('/s/no-such-shop-qa-test-xyz');
  await expect(page.getByText(/isn.t on Adsapp right now/)).toBeVisible();
  expect(res?.status()).toBe(404);
});

// T-4: after the server refuses a post with no photo, adding a photo should clear that error.
test('T-4: the "add a photo" error goes away once a photo is added', async ({ page, browser }) => {
  await page.goto('/shop/login');
  await fillPhoneLogin(page, OWNER_PHONE);
  await page.waitForURL('**/shop');
  await page.goto('/shop/offers/new');
  await page.getByLabel('Title').fill('QA-TEST photo error check');
  await page.getByLabel('Percent off').fill('10');
  await page.getByRole('button', { name: '1 week' }).click(); // end-date shortcut (UX P1-5)
  await page.getByRole('button', { name: 'Save draft' }).click();
  const error = page.getByText('Add at least one photo of the offer.');
  await expect(error).toBeVisible(); // OFFER_IMAGE_REQUIRED from the server

  // A small PNG made in the browser.
  const shot = await browser.newPage({ viewport: { width: 400, height: 500 } });
  await shot.setContent('<body style="margin:0;background:#3862FD;height:500px"></body>');
  const png = await shot.screenshot();
  await shot.close();
  await page.locator('input[type=file]').first().setInputFiles({ name: 'p.png', mimeType: 'image/png', buffer: png });
  await page.getByRole('button', { name: 'Use photo' }).click(); // the feed preview: shape and position
  await expect(page.getByRole('button', { name: /Remove cover/i })).toBeVisible({ timeout: 45_000 });
  await expect(error).toBeHidden();
});

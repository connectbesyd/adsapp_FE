import { expect, test } from '@playwright/test';
import { CUSTOMER_PHONE, fillPhoneLogin } from './helpers';

/** "Tell me when one starts" on Book a token (U-41): the server keeps one alert per person. */
test('ask to be told when a shop starts taking tokens, then turn it off', async ({ page }) => {
  // A place with no shops.
  await page.goto('/manifest.webmanifest');
  await page.evaluate(() =>
    localStorage.setItem(
      'adsapp.location',
      JSON.stringify({
        location: { lat: 27, lng: 95, label: 'Far place', source: 'pin' },
        radiusKm: 5,
      }),
    ),
  );
  await page.goto('/shops?appointments=true');
  await expect(
    page.getByRole('heading', { name: 'No shops within 5 km take tokens yet' }),
  ).toBeVisible();

  // A guest logs in first; the alert is then on without a second tap.
  const ask = page.getByRole('button', { name: 'Tell me when one starts' });
  const on = page.getByRole('button', { name: 'We’ll tell you', exact: true });
  await ask.click();
  await fillPhoneLogin(page, CUSTOMER_PHONE);
  await expect(on).toHaveAttribute('aria-pressed', 'true');

  // The server kept it, for this distance only.
  await page.reload();
  await expect(on).toBeVisible();
  await page.getByRole('button', { name: 'Search within 10 km' }).click();
  await expect(
    page.getByRole('heading', { name: 'No shops within 10 km take tokens yet' }),
  ).toBeVisible();
  await expect(ask).toBeVisible();

  // Asking here moves the alert; tapping again turns it off for good.
  await ask.click();
  await expect(on).toBeVisible();
  await on.click();
  await expect(ask).toBeVisible();
  await page.reload();
  await expect(ask).toHaveAttribute('aria-pressed', 'false');
});

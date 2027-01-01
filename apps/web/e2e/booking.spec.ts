import { expect, test } from '@playwright/test';
import { SHOP_SLUG } from './helpers';

test('book a token: photo tiles, one doctor’s page, and back (U-35)', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`/s/${SHOP_SLUG}/book`);
  // The seeded shop has several queues, so the tiles come first.
  await expect(page.getByRole('heading', { name: /^Choose (a doctor|who to book with)$/ })).toBeVisible();
  const tiles = page.locator('main li a[href*="/book/"]');
  expect(await tiles.count()).toBeGreaterThan(1);
  await tiles.first().click();
  await page.waitForURL(/\/book\/[0-9a-f-]{36}$/);
  await expect(page.getByRole('heading', { name: 'Choose a day' })).toBeVisible();
  await expect(page.getByRole('radiogroup', { name: 'Day' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Book token' })).toBeVisible();

  // The white part slides up over the photo, to the bar with Back and Share.
  const top = () => page.getByRole('heading', { name: 'Choose a day' }).evaluate((e) => e.getBoundingClientRect().top);
  expect(await top()).toBeGreaterThan(300);
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await expect.poll(top).toBeLessThan(110);

  // Back: to the tiles, then Home, also after a refresh (it went round in circles).
  await page.reload();
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  // The tiles are there before the next Back, not only their address.
  await expect(page.getByRole('heading', { name: /^Choose (a doctor|who to book with)$/ })).toBeVisible();
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await page.waitForURL((u) => u.pathname === '/');
});

test('Back from a booking page opened from a link: the tiles, then Home', async ({ page }) => {
  await page.goto(`/s/${SHOP_SLUG}/book`);
  const doctor = await page.locator('main li a[href*="/book/"]').first().getAttribute('href');
  await page.goto('about:blank');
  await page.goto(doctor!);
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  // The tiles are there before the next Back, not only their address.
  await expect(page.getByRole('heading', { name: /^Choose (a doctor|who to book with)$/ })).toBeVisible();
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await page.waitForURL((u) => u.pathname === '/');
});

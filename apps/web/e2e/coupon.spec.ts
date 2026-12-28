import { expect, request, test } from '@playwright/test';
import {
  API_URL,
  CUSTOMER_PHONE,
  fillPhoneLogin,
  OTP,
  OWNER_PHONE,
  setPilotLocation,
  SHOP_SLUG,
} from './helpers';

/**
 * S-08, S-09, U-14, U-15, S-13: owner publishes an offer with a coupon, a
 * customer claims it, the owner redeems it once. Needs a free coupon slot
 * on the test shop's plan (the server enforces the limit). Uploading the
 * offer photo needs the API's worker running (rule 21).
 */
test('offer → claim → redeem once', async ({ browser }) => {
  // Two logins, a photo the worker processes, and ~10 page loads: 60 s is too tight on a dev server.
  test.setTimeout(150_000);
  const api = await request.newContext({ baseURL: API_URL });
  await api.post('/auth/otp/send', { data: { channel: 'whatsapp', phone: OWNER_PHONE } });
  const auth = await api.post('/auth/otp/verify', {
    data: { channel: 'whatsapp', phone: OWNER_PHONE, code: OTP, consent: true },
  });
  const token = (await auth.json()).accessToken as string;
  const usage = await (
    await api.get('/shop/billing', { headers: { Authorization: `Bearer ${token}` } })
  ).json();
  test.skip(
    usage.usage.coupons.used >= usage.usage.coupons.limit,
    `No free coupon slot (${usage.usage.coupons.used}/${usage.usage.coupons.limit}): the plan limit would refuse the coupon.`,
  );

  const title = `E2E coupon ${Date.now().toString(36)}`;
  const owner = await (await browser.newContext()).newPage();
  await owner.goto('/shop/login');
  await fillPhoneLogin(owner, OWNER_PHONE);
  await owner.waitForURL('**/shop');

  await owner.goto('/shop/offers/new');
  await owner.getByLabel('Title').fill(title);
  await owner.getByLabel('Percent off').fill('150');
  await owner.getByRole('button', { name: '1 week' }).click(); // end-date shortcut (UX P1-5)
  await owner.getByRole('button', { name: 'Save draft' }).click();
  await expect(owner.getByText('Enter a percentage from 1 to 100')).toBeVisible(); // shared rule
  await owner.getByLabel('Percent off').fill('20');
  // Every offer needs 1–3 photos (OFFER_IMAGE_REQUIRED): a small PNG made in the browser.
  const shot = await browser.newPage({ viewport: { width: 400, height: 500 } });
  await shot.setContent('<body style="margin:0;background:#3862FD;height:500px"></body>');
  const png = await shot.screenshot();
  await shot.close();
  await owner.locator('input[type=file]').first().setInputFiles({ name: 'offer.png', mimeType: 'image/png', buffer: png });
  await owner.getByRole('button', { name: 'Use photo' }).click(); // the feed preview: shape and position
  await expect(owner.getByRole('button', { name: /Remove cover/i })).toBeVisible({ timeout: 45_000 });
  await owner.getByRole('switch', { name: 'Coupon for this offer' }).click();
  await owner.getByLabel('How many coupons').fill('5');
  await owner.getByRole('button', { name: 'Save and publish' }).click();
  await owner.waitForURL('**/shop/offers');

  const customer = await (await browser.newContext()).newPage();
  await setPilotLocation(customer);
  await customer.goto(`/s/${SHOP_SLUG}`);
  await customer
    .locator('article', { hasText: title })
    .getByRole('button', { name: 'Get coupon' })
    .click();
  await fillPhoneLogin(customer, CUSTOMER_PHONE); // login sheet opens at the moment of value
  await expect(customer.getByText(/is in your wallet/)).toBeVisible();
  await customer.goto('/wallet');
  const code = (await customer
    .locator('li', { hasText: title })
    .locator('p.font-mono')
    .first()
    .textContent())!.trim();

  await owner.goto('/shop/redeem');
  await owner.getByLabel('Or type the code').fill(code.toLowerCase());
  await owner.getByRole('button', { name: 'Check' }).click();
  await owner.getByRole('button', { name: 'Confirm redeem' }).click();
  await expect(owner.getByText('Redeemed', { exact: true })).toBeVisible();
  await owner.getByRole('button', { name: 'Redeem another' }).click();
  await owner.getByLabel('Or type the code').fill(code);
  await owner.getByRole('button', { name: 'Check' }).click();
  await expect(owner.getByText(/Already used|already redeemed/i).first()).toBeVisible(); // second redeem refused

  await owner.goto('/shop/offers');
  await owner.getByRole('button', { name: `More options for ${title}` }).click();
  await owner.getByRole('menuitem', { name: 'End offer' }).click();
  await owner.getByRole('button', { name: 'End offer' }).click();
});

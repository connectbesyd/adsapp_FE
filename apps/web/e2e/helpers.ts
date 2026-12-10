import { type Page } from '@playwright/test';

export const OTP = process.env.E2E_OTP ?? '123456';
export const OWNER_PHONE = process.env.E2E_OWNER_PHONE ?? '9000000001';
export const CUSTOMER_PHONE = process.env.E2E_CUSTOMER_PHONE ?? '9000000003';
export const SHOP_SLUG = process.env.E2E_SHOP_SLUG ?? 'ravis-fancy-store-ht0l';
export const ADMIN_URL = process.env.E2E_ADMIN_URL ?? 'http://localhost:3101';
export const API_URL = process.env.E2E_API_URL ?? 'http://localhost:4001';

/** Browse from the seeded pilot area (location lives on the device). */
export async function setPilotLocation(page: Page) {
  await page.goto('/manifest.webmanifest');
  await page.evaluate(() =>
    localStorage.setItem('adsapp.location', JSON.stringify({ location: { lat: 10.0159, lng: 76.3419, label: 'Kakkanad, Kochi', source: 'pin' }, radiusKm: 5 })),
  );
}

/** Phone OTP in an open login form; the API checks the code. */
export async function fillPhoneLogin(page: Page, phone: string) {
  await page.getByLabel('Mobile number').fill(phone);
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Send code' }).click();
  await page.getByLabel('6-digit code').fill(OTP);
}

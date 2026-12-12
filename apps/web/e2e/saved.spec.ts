import { expect, test } from '@playwright/test';
import { CUSTOMER_PHONE, fillPhoneLogin, setPilotLocation, SHOP_SLUG } from './helpers';

/** Saved offers and shops (U-39): a private list the server keeps. */
test.describe('saved (U-39)', () => {
  test('save a shop and an offer, find them under Saved, remove them', async ({ page }) => {
    await setPilotLocation(page);
    await page.goto(`/s/${SHOP_SLUG}`);

    // A guest is asked to log in first.
    const saveShop = page.getByRole('button', { name: 'Save shop' });
    await saveShop.click();
    await fillPhoneLogin(page, CUSTOMER_PHONE);
    await expect(page.locator('dialog[open]')).toHaveCount(0);

    // Start from "not saved" whatever an earlier run left behind.
    if ((await saveShop.getAttribute('aria-pressed')) === 'true') await saveShop.click();
    await expect(saveShop).toHaveAttribute('aria-pressed', 'false');
    await saveShop.click();
    await expect(saveShop).toHaveText('Saved');

    const offerSave = page.getByRole('button', { name: 'Save offer' }).first();
    if ((await offerSave.getAttribute('aria-pressed')) === 'true') await offerSave.click();
    await expect(offerSave).toHaveAttribute('aria-pressed', 'false');
    await offerSave.click();
    await expect(offerSave).toHaveAttribute('aria-pressed', 'true');

    // The server kept both: they show after a reload of the Saved screen.
    await page.goto('/profile/saved');
    await page.reload();
    const offerRows = page.getByRole('button', { name: /^Remove .+ from saved$/ });
    await expect(offerRows.first()).toBeVisible();
    await offerRows.first().click();

    await page.getByRole('tab', { name: 'Shops' }).click();
    const shopRemove = page.getByRole('button', { name: /^Remove .+ from saved$/ });
    await expect(shopRemove).toHaveCount(1);
    await shopRemove.click();
    await expect(page.getByText('No saved shops yet')).toBeVisible();

    await page.reload();
    await page.getByRole('tab', { name: 'Shops' }).click();
    await expect(page.getByText('No saved shops yet')).toBeVisible();
  });
});

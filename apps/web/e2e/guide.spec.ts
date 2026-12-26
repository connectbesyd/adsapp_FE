import { expect, type Page, test } from '@playwright/test';
import { setPilotLocation, SHOP_SLUG } from './helpers';

/** A brand-new visitor: nothing stored on the device. */
test.use({ storageState: { cookies: [], origins: [] } });

/** With events near the test place, and without. */
const EVENTS = /^(Events near you|What’s on nearby)$/;

const guide = (page: Page) => page.getByRole('dialog', { name: 'Adsapp guide' });

test.describe('the mascot guide', () => {
  test('phone: "Yes" shows them round, opens the + menu, and never asks again', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await setPilotLocation(page);
    await page.goto('/');
    await expect(guide(page).getByText('Need a hand?')).toBeVisible({ timeout: 20_000 });
    await guide(page).getByRole('button', { name: 'Yes, show me' }).click();

    const next = guide(page).getByRole('button', { name: 'Next' });
    for (const title of ['Start with your place', 'Offers near you', 'Scratch and save', EVENTS, 'The + button']) {
      await expect(guide(page).getByRole('heading', { name: title })).toBeVisible();
      await next.click();
    }
    await expect(guide(page).getByRole('heading', { name: 'Have a shop?' })).toBeVisible();
    await expect(page.locator('#plus-menu')).toHaveCSS('opacity', '1');
    await next.click();
    await next.click();
    await next.click();
    await expect(page.locator('#plus-menu')).toHaveCSS('opacity', '0');
    await guide(page).getByRole('button', { name: 'Done' }).click();
    await guide(page).getByRole('button', { name: 'Start exploring' }).click();
    await expect(guide(page)).toHaveCount(0);

    // The page works again, and a second visit isn't asked.
    await page.getByRole('button', { name: 'List a business or event, and shortcuts' }).click();
    await expect(page.locator('#plus-menu')).toHaveCSS('opacity', '1');
    await page.reload();
    await page.waitForTimeout(3000);
    await expect(guide(page)).toHaveCount(0);
  });

  test('phone: "No, thanks" ends it; the menu brings it back', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await guide(page).getByRole('button', { name: 'No, thanks' }).click({ timeout: 20_000 });
    await expect(guide(page)).toHaveCount(0);
    await expect(page.getByText('Need me later?')).toBeVisible();

    await page.getByRole('button', { name: 'Menu', exact: true }).click();
    await page.getByRole('button', { name: 'Show me around' }).click();
    await expect(guide(page).getByRole('heading', { name: 'Start with your place' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(guide(page)).toHaveCount(0);
    await expect(page.locator('dialog[open]')).toHaveCount(0);
  });

  test('laptop: "Show me around" on another page goes Home and starts', async ({ page }) => {
    await page.goto('/events');
    await page.getByRole('button', { name: 'Show me around' }).click({ timeout: 20_000 });
    await expect(page).toHaveURL(/\/$/);
    await expect(guide(page).getByRole('heading', { name: 'Start with your place' })).toBeVisible();
    // Going back leaves Home, so it stops.
    await page.goBack();
    await expect(page).toHaveURL(/\/events$/);
    await expect(guide(page)).toHaveCount(0);
  });

  test('laptop: started from the bottom of the side menu, it scrolls back up to what it points at', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 740 });
    await page.goto('/');
    // The last row of the menu: the menu has to be scrolled down to reach it.
    await guide(page).getByRole('button', { name: 'No, thanks' }).click({ timeout: 20_000 });
    await page.getByRole('button', { name: 'Show me around' }).click();
    const listBusiness = page.locator('[data-guide="action:/business"]:visible');
    await expect(listBusiness).not.toBeInViewport();

    const next = guide(page).getByRole('button', { name: 'Next' });
    for (let i = 0; i < 4; i++) await next.click();
    await expect(guide(page).getByRole('heading', { name: 'Have a shop?' })).toBeVisible();
    await expect(listBusiness).toBeInViewport({ ratio: 1 });
    await expect(guide(page).getByText('List it here.')).toBeVisible(); // pointing at it, not describing where it is
    await next.click();
    await expect(page.locator('[data-guide="action:/events/new"]:visible')).toBeInViewport({ ratio: 1 });
    await expect(guide(page).getByText('Post it here.')).toBeVisible();
  });

  test('someone who came for one shop is not stopped', async ({ page }) => {
    await page.goto(`/s/${SHOP_SLUG}`);
    await page.waitForTimeout(3000);
    await expect(guide(page)).toHaveCount(0);
  });

  test('laptop: the keyboard alone goes through it', async ({ page }) => {
    await setPilotLocation(page);
    await page.goto('/');
    await expect(guide(page).getByText('Need a hand?')).toBeVisible({ timeout: 20_000 });
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    for (const title of ['Start with your place', 'Offers near you', 'Scratch and save', EVENTS, 'Have a shop?', 'Planning an event?', 'Book or order', 'Your own corner', 'You’re all set!']) {
      await expect(guide(page).getByRole('heading', { name: title })).toBeVisible();
      await page.keyboard.press('Enter');
    }
    await expect(guide(page)).toHaveCount(0);
  });
});

/**
 * The Android or iPhone app adds this to its WebView's user agent (apps/mobile,
 * `appendUserAgent`); the API checks the same words (`NoAppPurchaseGuard`).
 */
const APP_AGENT = /\bAdsappApp\//;

/** This page is open inside the phone app, not in a browser. False on the server. */
export function inPhoneApp(): boolean {
  return typeof navigator !== 'undefined' && APP_AGENT.test(navigator.userAgent);
}

/**
 * In <head>, before the first paint: `<html data-phone-app>` hides `.web-only` parts of
 * server-rendered pages (globals.css), so a price never flashes up in the app.
 */
export const phoneAppScript = `if(${APP_AGENT}.test(navigator.userAgent))document.documentElement.dataset.phoneApp='';`;

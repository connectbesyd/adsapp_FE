import { type CapacitorConfig } from '@capacitor/cli';
import { existsSync, readFileSync } from 'node:fs';

/**
 * The Android app is a native shell around the hosted web app (apps/web).
 * The WebView loads CAP_SERVER_URL, so most changes ship with a web deploy;
 * only native changes (plugins, permissions, icons) need a store release.
 *
 * CAP_SERVER_URL per build:
 *   development  http://<laptop LAN IP>:3100  (or http://10.0.2.2:3100 in the emulator)
 *   staging      https://staging.<domain>
 *   release      https://app.<domain>
 *
 * The API must be on the same site as the web app (api.<domain>), or the
 * refresh cookie is a third-party cookie and login breaks.
 */
const serverUrl = process.env.CAP_SERVER_URL ?? 'http://10.0.2.2:3100';
const { hostname, protocol } = new URL(serverUrl);
const isHttp = protocol === 'http:';

/**
 * Every Capacitor plugin in package.json, but push only when this build has
 * Firebase config (android/app/google-services.json, gitignored; CI writes it
 * from a secret). Registering for push without it crashes the app, and with the
 * plugin left out the web app never tries (`hasNativePlugin`). Paths are from the
 * working directory: the Capacitor CLI runs here (`pnpm sync`).
 */
const hasFirebase = existsSync('android/app/google-services.json');
const { dependencies } = JSON.parse(readFileSync('package.json', 'utf8')) as {
  dependencies: Record<string, string>;
};
const plugins = Object.keys(dependencies).filter(
  (name) =>
    !['@capacitor/core', '@capacitor/android', '@capacitor/ios'].includes(name) &&
    (hasFirebase || name !== '@capacitor/push-notifications'),
);

const config: CapacitorConfig = {
  appId: 'in.adsapp.app',
  appName: 'Adsapp',
  // Only the offline page lives in the app; everything else comes from serverUrl.
  webDir: 'www',
  server: {
    url: serverUrl,
    // Development servers are plain http; release builds must be https.
    cleartext: isHttp,
    errorPath: 'offline.html',
    // Hosts that stay inside the app. Any other link (wa.me, maps, tel:)
    // opens in the system browser or the app that handles it. Not Razorpay:
    // nothing is sold in the apps (`useCanBuy` in apps/web/src/lib/native.ts).
    allowNavigation: [hostname],
  },
  // Tells the web app and the API that this is the app, so neither sells packages
  // or event posts here (backend: NoAppPurchaseGuard). Keep the `AdsappApp/` part.
  appendUserAgent: 'AdsappApp/0.1.0',
  includePlugins: plugins,
  android: {
    allowMixedContent: isHttp,
    webContentsDebuggingEnabled: isHttp,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1500,
      launchAutoHide: true,
      backgroundColor: '#3862FD',
      showSpinner: false,
    },
    StatusBar: {
      backgroundColor: '#3862FD',
      style: 'DARK',
      overlaysWebView: false,
    },
    // No system banner while the app is open (iPhone; Android never shows one):
    // the web app shows a toast instead (NativeAppBridge).
    PushNotifications: {
      presentationOptions: [],
    },
  },
};

export default config;

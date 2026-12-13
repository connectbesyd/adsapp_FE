# Adsapp Android app

A [Capacitor](https://capacitorjs.com) shell around the web app (`apps/web`). The WebView loads the hosted site (`CAP_SERVER_URL`), and Capacitor injects a bridge to native plugins. Web changes ship with a web deploy. Only native changes (plugins, permissions, icons, this folder) need a Play Store release.

The plan, store policy and timeline are in [docs/MOBILE-APP-PLAN.md](../../docs/MOBILE-APP-PLAN.md). iOS comes later, on its own branch.

## What is native

| Feature        | Native side                                                                     | Web side (`apps/web`)                                            |
| -------------- | ------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| Location       | `@capacitor/geolocation`, location permissions                                  | `currentPosition()` in `src/lib/location.ts`                     |
| Share          | `@capacitor/share` (OS share sheet)                                             | `ShareButton`, creator invite                                    |
| QR scan        | `@capacitor-mlkit/barcode-scanning` (Google code scanner, no camera permission) | `QrScanner` in `src/features/redeem`                             |
| Photo upload   | WebView file chooser + `CAMERA` permission                                      | `<input type=file capture>` unchanged                            |
| App Links      | intent filter for the server host                                               | `NativeAppBridge` opens the path; `/.well-known/assetlinks.json` |
| Push           | not in the build yet: see [Push notifications](#push-notifications)             | `NativeAppBridge` (waits for the plugin)                         |
| Offline        | `server.errorPath` → `src/offline.html`                                         | —                                                                |
| Google sign-in | not yet (Google blocks it in WebViews)                                          | button hidden in the app                                         |

The web side lives in `apps/web/src/lib/native.ts`. In a browser, `isNativeApp()` is false and nothing changes.

## Setup (once)

1. **JDK 21** and **Android Studio** (with the Android SDK). Set `JAVA_HOME` and `ANDROID_HOME`, or open the project from Android Studio.
2. `pnpm install` at the repo root.

## Develop

Run the web app and the API as usual (root README). Then, from `apps/mobile`:

```bash
# Emulator: 10.0.2.2 is the host machine (the default)
pnpm run:android

# Phone on the same Wi-Fi: your laptop's LAN address
CAP_SERVER_URL=http://192.168.1.20:3100 pnpm run:android      # PowerShell: $env:CAP_SERVER_URL="..."; pnpm run:android
```

- The API's `CORS_ORIGINS` must include that origin, as for any phone on the network.
- Debug the WebView in Chrome at `chrome://inspect`. This only works for http (development) builds.
- After changing `capacitor.config.ts`, plugins or anything in `android/`, run `pnpm sync` again. Web code changes only need a reload.

`pnpm sync` runs `scripts/prepare.mjs` and then `cap sync android`. The script writes `www/` (the offline page) and `network_security_config.xml`, which allows cleartext http only when `CAP_SERVER_URL` is http. A dev sync sets it to `true`: don't commit that.

## Release build

```bash
CAP_SERVER_URL=https://app.<domain> \
ANDROID_VERSION_CODE=1 ANDROID_VERSION_NAME=0.1.0 \
pnpm build:release            # → android/app/build/outputs/bundle/release/app-release.aab
```

**Signing:** set the upload key in `android/keystore.properties`. Never commit it, or the `.jks` file.

```properties
storeFile=../upload.jks          # relative to android/
storePassword=...
keyAlias=upload
keyPassword=...
```

In CI, use `ANDROID_KEYSTORE_PATH`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` and `ANDROID_KEY_PASSWORD` instead. Create the key once:

```bash
keytool -genkeypair -v -keystore upload.jks -alias upload -keyalg RSA -keysize 2048 -validity 10000
```

Use Play App Signing: Google holds the app signing key, and you upload with this key. `versionCode` must increase with every upload.

## App Links

`https://<site>/...` links open the app once the site proves it owns it:

1. Get the SHA-256 fingerprints:
   - Play Console → App integrity → App signing key
   - your upload key, for internal builds: `keytool -list -v -keystore upload.jks`
2. Set `ANDROID_CERT_SHA256=AA:BB:...,CC:DD:...` in the **web app's** server env. `apps/web` then serves `/.well-known/assetlinks.json`.
3. Check it: `adb shell pm get-app-links com.adsapp.app`.

The intent filter's host is taken from `CAP_SERVER_URL` at sync time.

## Push notifications

The web side is ready (`NativeAppBridge`). The native plugin is left out until Firebase exists, because the app crashes when it registers for push without Firebase config. To turn it on:

1. Create the Firebase project. Add an Android app with ID `com.adsapp.app`, and put `google-services.json` in `android/app/` (it is gitignored, so add it in CI from a secret).
2. `pnpm add --save-exact @capacitor/push-notifications@9.0.2` here, then `pnpm sync`.
3. **Backend:**
   - `POST /me/devices { token, platform: 'android' }` for the logged-in user or staff member.
   - Drop the token on logout.
   - Send FCM messages with `data.path` (a path in the web app) so a tap opens the right screen.

   Until the endpoint exists, the registration call fails quietly and the bell keeps polling.

## Icons and splash

The project still has Capacitor's default icons. Make them from the brand mark:

```bash
npx @capacitor/assets generate --android --iconBackgroundColor '#3862FD' --splashBackgroundColor '#3862FD'
```

This needs `assets/icon-only.png` (1024×1024), and optionally `assets/icon-foreground.png`, `assets/icon-background.png` and `assets/splash.png`.

## Before the first Play submission

- [ ] Real icons, splash, and store listing (screenshots, description, category)
- [ ] Payments decision (docs/MOBILE-APP-PLAN.md, phase 3): Play Billing rules for shop plans, WhatsApp credits and paid events
- [ ] Razorpay UPI: test that UPI apps open from Checkout inside the WebView
- [ ] Push enabled (above), and App Links verified
- [ ] Privacy policy URL, the Data Safety form, and a login for Play reviewers (a test phone with a fixed OTP in production, that number only)
- [ ] Tested on real phones:
  - login, and the session surviving the app being killed and reopened
  - location
  - scanning
  - uploads
  - sharing
  - turning off the internet
  - the back button

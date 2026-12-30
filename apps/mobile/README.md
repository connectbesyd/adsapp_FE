# Adsapp mobile app

A [Capacitor](https://capacitorjs.com) shell around the web app (`apps/web`). The WebView loads the hosted site (`CAP_SERVER_URL`), and Capacitor injects a bridge to native plugins. Web changes ship with a web deploy. Only native changes (plugins, permissions, icons, this folder) need a Play Store release.

The plan, store policy and timeline are in [docs/MOBILE-APP-PLAN.md](../../docs/MOBILE-APP-PLAN.md). Android comes first; see [iPhone](#iphone) for iOS.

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
| Buying         | never: no packages, prices or event payments (store rules)                      | `useCanBuy()`; the API refuses it too                            |

The web side lives in `apps/web/src/lib/native.ts`. In a browser, `isNativeApp()` is false and nothing changes.

## Setup (once)

1. **JDK 21** and **Android Studio** (with the Android SDK). Set `JAVA_HOME` and `ANDROID_HOME`, or open the project from Android Studio.
2. **Node 24** or later for the Capacitor commands.
3. `pnpm install` at the repo root.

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

## GitHub build

`.github/workflows/android.yml` runs on every push to `feat/android-app` and every pull request to `main`: typecheck, lint, tests, and a signed APK for testers (open the run, then **Artifacts → adsapp-android**). It loads the `CAP_SERVER_URL` set at the top of that file: staging for now, `https://adsapp.in` before the store submission.

Signing needs these repository secrets (Settings → Secrets and variables → Actions). Without them the build only checks that the app compiles, and there is no APK to download:

| Secret                      | Value                                       |
| --------------------------- | ------------------------------------------- |
| `ANDROID_KEYSTORE_BASE64`   | the output of `base64 -w0 <keystore>.jks`   |
| `ANDROID_KEYSTORE_PASSWORD` | `storePassword` in `keystore.properties`    |
| `ANDROID_KEY_ALIAS`         | `keyAlias`                                  |
| `ANDROID_KEY_PASSWORD`      | `keyPassword`                               |

Web code (`apps/web`) isn't in the APK: the app shows a web change only once it is deployed to that site.

## Release build

```bash
CAP_SERVER_URL=https://app.<domain> \
ANDROID_VERSION_CODE=1 ANDROID_VERSION_NAME=0.1.0 \
pnpm build:release            # → android/app/build/outputs/bundle/release/app-release.aab
```

`pnpm build:apk` makes an APK to install directly; `build:release` makes the `.aab` that Play needs.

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
3. Check it: `adb shell pm get-app-links in.adsapp.app`.

The intent filter's host is taken from `CAP_SERVER_URL` at sync time.

## Push notifications

The web side is ready (`NativeAppBridge`). The native plugin is left out until Firebase exists, because the app crashes when it registers for push without Firebase config. To turn it on:

1. Create the Firebase project. Add an Android app with ID `in.adsapp.app`, and put `google-services.json` in `android/app/` (it is gitignored, so add it in CI from a secret).
2. `pnpm add --save-exact @capacitor/push-notifications@9.0.2` here, then `pnpm sync`.
3. **Backend:**
   - `POST /me/devices { token, platform: 'android' }` for the logged-in user or staff member.
   - Drop the token on logout.
   - Send FCM messages with `data.path` (a path in the web app) so a tap opens the right screen.

   Until the endpoint exists, the registration call fails quietly and the bell keeps polling.

## Icons and splash

The official app icon (`apps/web/public/icon.svg`, from the brand guidelines): white lettering on `#3862FD`, never recoloured. The splash is the white logo (`packages/ui/src/logo.tsx`) on the same blue. In `android/app/src/main/res` and `ios/App/App/Assets.xcassets`.

## iPhone

`ios/` is the Xcode project, with the location, camera and photo permission messages. It has not been built or tested yet: that needs a Mac with Xcode. There, run `CAP_SERVER_URL=https://staging.adsapp.in pnpm sync:ios`, then `pnpm open:ios`. The QR scanner in `apps/web/src/lib/native.ts` uses Google's Android scanner module, so it needs an iPhone version first.

## Before the first Play submission

- [ ] `CAP_SERVER_URL` in `.github/workflows/android.yml` switched to https://adsapp.in
- [ ] Store listing (screenshots, description, category)
- [ ] Nothing for sale in the app (docs/MOBILE-APP-PLAN.md, phase 3): log in as a shop owner and check there is no price, "Upgrade" or "Post an event" anywhere, also not in the screenshots and the description
- [ ] `pay.adsapp.in` works, opens in the browser (not in the app), and is **not** in `CAP_SERVER_URL` or the App Links hosts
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

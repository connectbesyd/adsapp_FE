/**
 * Android App Links (apps/mobile): proves this site belongs to the Android
 * app, so https://<site>/... links open in the app instead of the browser.
 *
 * Server env, read per request:
 *   ANDROID_APP_ID             default com.adsapp.app
 *   ANDROID_CERT_SHA256        comma-separated SHA-256 signing cert fingerprints
 *                              (Play Console → App integrity → App signing key,
 *                              plus the upload or debug key for test builds)
 * With no fingerprints the list is empty and links open in the browser.
 */
export function GET() {
  const fingerprints = (process.env.ANDROID_CERT_SHA256 ?? '')
    .split(',')
    .map((f) => f.trim().toUpperCase())
    .filter(Boolean);
  const statements = fingerprints.length
    ? [
        {
          relation: ['delegate_permission/common.handle_all_urls'],
          target: {
            namespace: 'android_app',
            package_name: process.env.ANDROID_APP_ID || 'com.adsapp.app',
            sha256_cert_fingerprints: fingerprints,
          },
        },
      ]
    : [];
  return Response.json(statements, { headers: { 'Cache-Control': 'public, max-age=3600' } });
}

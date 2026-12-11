import os from 'node:os';
import path from 'node:path';
import { type NextConfig } from 'next';

/**
 * @adsapp/shared is linked from the backend repo (PRD §2.1), so Turbopack's
 * root is the folder that holds both repos.
 */
const workspaceRoot = path.resolve(process.cwd(), '../../..');

/**
 * Development only: this machine's network addresses (e.g. 192.168.x.x), so
 * the app can be opened from a phone on the same Wi-Fi with live reload.
 * Read when the dev server starts, so a new address needs a restart.
 */
const networkAddresses = Object.values(os.networkInterfaces())
  .flat()
  .filter((a): a is os.NetworkInterfaceInfo => !!a && a.family === 'IPv4' && !a.internal)
  .map((a) => a.address);

const isDev = process.env.NODE_ENV !== 'production';
const origin = (url: string | undefined) => {
  try {
    return url ? new URL(url).origin : '';
  } catch {
    return '';
  }
};

/**
 * Content Security Policy (audit SEC-7). Static, so Next's inline scripts
 * need 'unsafe-inline'; what this mainly buys is no framing by other sites
 * (frame-ancestors, clickjacking) and a short list of hosts scripts, frames
 * and requests may reach. Hosts: Razorpay Checkout, Google sign-in, Google
 * Maps, Cloudflare Turnstile, YouTube (nocookie embeds and thumbnails),
 * Firebase web push, the API, and DigitalOcean Spaces for pre-signed uploads
 * (NEXT_PUBLIC_UPLOAD_ORIGIN overrides). Development adds http:/ws: for HMR,
 * the local API, the local S3 and phones on the same Wi-Fi.
 */
const api = origin(process.env.NEXT_PUBLIC_API_URL) || 'http://localhost:4001';
const uploads = process.env.NEXT_PUBLIC_UPLOAD_ORIGIN || 'https://*.digitaloceanspaces.com';
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''} https://checkout.razorpay.com https://*.razorpay.com https://accounts.google.com/gsi/client https://*.googleapis.com https://*.gstatic.com https://challenges.cloudflare.com`,
  "style-src 'self' 'unsafe-inline' https://accounts.google.com/gsi/style https://fonts.googleapis.com",
  `img-src 'self' data: blob: https:${isDev ? ' http:' : ''}`,
  "font-src 'self' data: https://fonts.gstatic.com",
  `connect-src 'self' ${api} ${uploads} https://*.razorpay.com https://accounts.google.com/gsi/ https://*.googleapis.com https://*.google.com https://*.gstatic.com https://challenges.cloudflare.com https://fcmregistrations.googleapis.com https://firebaseinstallations.googleapis.com https://fcm.googleapis.com${isDev ? ' http: ws:' : ''}`,
  'frame-src https://*.razorpay.com https://accounts.google.com/gsi/ https://challenges.cloudflare.com https://www.youtube-nocookie.com',
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self' https://api.razorpay.com",
  "frame-ancestors 'none'",
  ...(isDev ? [] : ['upgrade-insecure-requests']),
].join('; ');

const securityHeaders = [
  { key: 'Content-Security-Policy', value: csp },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  // Geolocation for "use my location"; payment for Razorpay.
  { key: 'Permissions-Policy', value: 'camera=(self), microphone=(), geolocation=(self), payment=(self "https://api.razorpay.com" "https://checkout.razorpay.com")' },
];

const nextConfig: NextConfig = {
  transpilePackages: ['@adsapp/ui', '@adsapp/api'],
  turbopack: { root: workspaceRoot },
  outputFileTracingRoot: workspaceRoot,
  allowedDevOrigins: networkAddresses,
  poweredByHeader: false,
  reactStrictMode: true,
  // The dev "N" badge sat on the phone bottom nav and testers took it for a bug (UX P2-12).
  devIndicators: false,
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }];
  },
};

export default nextConfig;

import os from 'node:os';
import path from 'node:path';
import { type NextConfig } from 'next';
import { PHASE_PRODUCTION_BUILD } from 'next/constants';
import { assertBuildEnv, imageHosts, LOCAL_S3, originOf } from '../../scripts/build-env';

/** This repo's root (the pnpm workspace), for Turbopack and file tracing. */
const workspaceRoot = path.resolve(process.cwd(), '../..');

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

/**
 * Content Security Policy (audit SEC-7). Static, so Next's inline scripts
 * need 'unsafe-inline'; what this mainly buys is no framing by other sites
 * (frame-ancestors, clickjacking) and a short list of hosts scripts, frames
 * and requests may reach. Hosts: Razorpay Checkout, Google sign-in,
 * Cloudflare Turnstile, YouTube (nocookie embeds and thumbnails),
 * Firebase web push, the API, our one photo host (NEXT_PUBLIC_MEDIA_ORIGIN)
 * and our one upload bucket (NEXT_PUBLIC_UPLOAD_ORIGIN) — never a wildcard,
 * so an injected script has nowhere to send data (red team RT5-1).
 * Development adds http:/ws: for HMR, the local API, the local S3 and phones
 * on the same Wi-Fi.
 */
const api = originOf(process.env.NEXT_PUBLIC_API_URL, 'http://localhost:4001');
const uploads = originOf(process.env.NEXT_PUBLIC_UPLOAD_ORIGIN, LOCAL_S3);
const csp = [
  "default-src 'self'",
  // No Google Maps (not used, 16 Dec 2026): Google scripts only for sign-in.
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''} https://checkout.razorpay.com https://*.razorpay.com https://accounts.google.com/gsi/client https://challenges.cloudflare.com`,
  "style-src 'self' 'unsafe-inline' https://accounts.google.com/gsi/style https://fonts.googleapis.com",
  `img-src 'self' data: blob: ${imageHosts()} https://*.razorpay.com${isDev ? ' https: http:' : ''}`,
  "font-src 'self' data: https://fonts.gstatic.com",
  `connect-src 'self' ${api} ${uploads} https://*.razorpay.com https://accounts.google.com/gsi/ https://challenges.cloudflare.com https://fcmregistrations.googleapis.com https://firebaseinstallations.googleapis.com https://fcm.googleapis.com${isDev ? ' http: ws:' : ''}`,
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
  { key: 'Permissions-Policy', value: 'camera=(self), microphone=(self), geolocation=(self), payment=(self "https://api.razorpay.com" "https://checkout.razorpay.com")' },
  // Production is HTTPS only (browsers ignore this header over plain http).
  ...(isDev ? [] : [{ key: 'Strict-Transport-Security', value: 'max-age=31536000' }]),
];

/**
 * pay.adsapp.in (and staging-pay): this same site under a second address, for the payment link
 * that shop owners get by email and WhatsApp (backend docs/PAYMENT-LINKS.md). Links to the main
 * address open in the Android app, where nothing may be sold; this one opens in the browser.
 */
const onPayHost = [{ type: 'host' as const, value: '(?:staging-)?pay\\..+' }];

const nextConfig: NextConfig = {
  transpilePackages: ['@adsapp/ui', '@adsapp/api'],
  turbopack: { root: workspaceRoot },
  outputFileTracingRoot: workspaceRoot,
  // Phones on the Wi-Fi, and tunnels (`pnpm tunnel`) for sharing the dev server.
  allowedDevOrigins: [...networkAddresses, '*.ngrok-free.app', '*.ngrok-free.dev', '*.ngrok.app', '*.ngrok.dev', '*.ngrok.io', '*.trycloudflare.com'],
  poweredByHeader: false,
  reactStrictMode: true,
  // The dev "N" badge sat on the phone bottom nav and testers took it for a bug (UX P2-12).
  devIndicators: false,
  // Development: the local S3 bucket on this app's own origin, so photos and
  // pre-signed uploads work through a tunnel or from a phone (env.rewriteUrl).
  async rewrites() {
    if (!isDev) return [];
    const media = new URL(process.env.NEXT_PUBLIC_DEV_MEDIA_URL || 'http://localhost:9000/adsapp-media');
    const path = media.pathname.replace(/\/$/, '');
    return [{ source: `${path}/:path*`, destination: `${media.origin}${path}/:path*` }];
  },
  async headers() {
    return [
      { source: '/:path*', headers: securityHeaders },
      { source: '/:path*', has: onPayHost, headers: [{ key: 'X-Robots-Tag', value: 'noindex' }] },
    ];
  },
  async redirects() {
    return [{ source: '/', has: onPayHost, destination: '/shop/billing', permanent: false }];
  },
};

export default function config(phase: string): NextConfig {
  if (phase === PHASE_PRODUCTION_BUILD) {
    assertBuildEnv('web', ['NEXT_PUBLIC_API_URL', 'NEXT_PUBLIC_SITE_URL', 'NEXT_PUBLIC_MEDIA_ORIGIN', 'NEXT_PUBLIC_UPLOAD_ORIGIN']);
  }
  return nextConfig;
}

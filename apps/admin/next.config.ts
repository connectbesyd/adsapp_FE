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
 * need 'unsafe-inline'; the panel is never framed (frame-ancestors) and only
 * talks to the API, Google Maps, Cloudflare Turnstile and DigitalOcean Spaces
 * (category icons). Development adds http:/ws: for HMR and local services.
 */
const api = origin(process.env.NEXT_PUBLIC_API_URL) || 'http://localhost:4001';
const uploads = process.env.NEXT_PUBLIC_UPLOAD_ORIGIN || 'https://*.digitaloceanspaces.com';
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''} https://*.googleapis.com https://*.gstatic.com https://challenges.cloudflare.com`,
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  `img-src 'self' data: blob: https:${isDev ? ' http:' : ''}`,
  "font-src 'self' data: https://fonts.gstatic.com",
  `connect-src 'self' ${api} ${uploads} https://*.googleapis.com https://*.gstatic.com https://challenges.cloudflare.com${isDev ? ' http: ws:' : ''}`,
  'frame-src https://challenges.cloudflare.com https://www.youtube-nocookie.com https://www.youtube.com',
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(isDev ? [] : ['upgrade-insecure-requests']),
].join('; ');

const securityHeaders = [
  { key: 'Content-Security-Policy', value: csp },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'same-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(self)' },
];

const nextConfig: NextConfig = {
  transpilePackages: ['@adsapp/ui', '@adsapp/api'],
  turbopack: { root: workspaceRoot },
  outputFileTracingRoot: workspaceRoot,
  allowedDevOrigins: networkAddresses,
  poweredByHeader: false,
  reactStrictMode: true,
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }];
  },
};

export default nextConfig;

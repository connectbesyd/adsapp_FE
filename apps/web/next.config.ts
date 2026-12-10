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

const nextConfig: NextConfig = {
  transpilePackages: ['@adsapp/ui', '@adsapp/api'],
  turbopack: { root: workspaceRoot },
  outputFileTracingRoot: workspaceRoot,
  allowedDevOrigins: networkAddresses,
  poweredByHeader: false,
  reactStrictMode: true,
};

export default nextConfig;

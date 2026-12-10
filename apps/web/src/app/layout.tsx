import { type Metadata, type Viewport } from 'next';
import { Poppins } from 'next/font/google';
import { type ReactNode } from 'react';
import { env } from '@/lib/env';
import { Providers } from './providers';
import './globals.css';

const poppins = Poppins({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-poppins',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(env.siteUrl),
  title: { default: 'Adsapp — offers and shops near you', template: '%s · Adsapp' },
  description:
    'Find live offers, coupons and shops near you. Follow your favourite local shops and get their new deals first.',
  applicationName: 'Adsapp',
  manifest: '/manifest.webmanifest',
  appleWebApp: { capable: true, title: 'Adsapp', statusBarStyle: 'default' },
};

export const viewport: Viewport = {
  themeColor: '#3862FD',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-IN" className={poppins.variable}>
      <body className="min-h-dvh">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}

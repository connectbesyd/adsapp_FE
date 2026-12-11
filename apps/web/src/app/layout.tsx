import { ThemeScript } from '@adsapp/ui';
import { type Metadata, type Viewport } from 'next';
import { Noto_Sans_Malayalam, Poppins } from 'next/font/google';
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

/** Malayalam shop names and offers (UX P1-1): Poppins has no Malayalam glyphs. Loaded only when used. */
const malayalam = Noto_Sans_Malayalam({
  subsets: ['malayalam'],
  weight: ['400', '600'],
  variable: '--font-ml',
  display: 'swap',
  preload: false,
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
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#3862FD' },
    { media: '(prefers-color-scheme: dark)', color: '#0f1013' },
  ],
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-IN" className={`${poppins.variable} ${malayalam.variable}`} suppressHydrationWarning>
      <head>
        <ThemeScript />
      </head>
      <body className="min-h-dvh">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:rounded-control focus:bg-surface focus:px-4 focus:py-3 focus:font-semibold focus:shadow-lg">
          Skip to content
        </a>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}

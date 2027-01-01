import { phoneAppScript } from '@adsapp/api';
import { ThemeScript } from '@adsapp/ui';
import { type Metadata, type Viewport } from 'next';
import { Noto_Sans_Malayalam, Roboto } from 'next/font/google';
import { type ReactNode } from 'react';
import { env } from '@/lib/env';
import { Providers } from './providers';
import './globals.css';

const roboto = Roboto({
  subsets: ['latin'],
  variable: '--font-roboto',
  display: 'swap',
});

/** Malayalam shop names and offers (UX P1-1): Roboto has no Malayalam glyphs. Loaded only when used. */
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
    { media: '(prefers-color-scheme: dark)', color: '#121212' },
  ],
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-IN" className={`${roboto.variable} ${malayalam.variable}`} suppressHydrationWarning>
      <head>
        <ThemeScript />
        <script dangerouslySetInnerHTML={{ __html: phoneAppScript }} />
        {/* Connect while the app's JavaScript is still loading: a new connection takes ~3 round trips. */}
        {!env.isDev && <link rel="preconnect" href={new URL(env.apiUrl).origin} />}
        {env.mediaOrigin && <link rel="preconnect" href={env.mediaOrigin} />}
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

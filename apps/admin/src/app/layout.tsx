import { type Metadata, type Viewport } from 'next';
import { Poppins } from 'next/font/google';
import { type ReactNode } from 'react';
import { Providers } from './providers';
import './globals.css';

const poppins = Poppins({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-poppins',
  display: 'swap',
});

export const metadata: Metadata = {
  title: { default: 'Adsapp Admin', template: '%s · Adsapp Admin' },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: '#3862FD', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-IN" className={poppins.variable}>
      <body className="min-h-dvh">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}

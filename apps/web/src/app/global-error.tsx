'use client';

import { useEffect } from 'react';
import { reportPageCrash } from '@/lib/report-page-crash';

/**
 * Last resort when the root layout itself fails (UX P1-10). It replaces the
 * whole document, so it has its own <html> and plain inline styles: the app's
 * CSS and fonts may be what broke.
 */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
    reportPageCrash(error);
  }, [error]);
  return (
    <html lang="en-IN">
      <body style={{ margin: 0, fontFamily: 'system-ui, sans-serif', background: '#eef0f3', color: '#101322' }}>
        <main style={{ maxWidth: 420, margin: '20vh auto', padding: 24, background: '#fff', borderRadius: 10, textAlign: 'center' }}>
          <h1 style={{ fontSize: 20, margin: '0 0 8px' }}>Something went wrong</h1>
          <p style={{ color: '#6b6b6b', margin: '0 0 20px' }}>Please try again. If it keeps happening, contact support.</p>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
            <button type="button" onClick={() => retry()} style={{ height: 44, padding: '0 16px', border: 0, borderRadius: 12, background: '#3862fd', color: '#fff', fontWeight: 600, cursor: 'pointer' }}>
              Try again
            </button>
            {/* A full page load, not client navigation: the app's router may be what failed. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/" style={{ display: 'inline-flex', alignItems: 'center', height: 44, padding: '0 16px', color: '#2f55e4', fontWeight: 600, textDecoration: 'none' }}>
              Go home
            </a>
          </div>
        </main>
      </body>
    </html>
  );
}

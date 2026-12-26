import { type MetadataRoute } from 'next';

/** PWA manifest (U-01): installs to the home screen. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Adsapp — offers and shops near you',
    short_name: 'Adsapp',
    description: 'Live offers, coupons and shops near you.',
    start_url: '/',
    display: 'standalone',
    background_color: '#EEF0F3',
    theme_color: '#3862FD',
    icons: [
      { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      // No rounded corners: the phone cuts its own shape.
      { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}

import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { type Media } from '@adsapp/shared';
import { LOGO } from '@adsapp/ui/logo';
import { ImageResponse } from 'next/og';
import sharp from 'sharp';
import { env } from '@/lib/env';
import { getShop } from './data';

/*
 * The picture a shared shop link shows (WhatsApp, Facebook, …): the top of the shop page as
 * a card (owner, 22 Dec 2026) — banner, round logo, name, category, followers and posts, place.
 * No "Open now": apps keep the picture for days, so it would soon be wrong.
 */

/** Drawn on the first request, then kept like the page instead of drawn again every time. */
export const generateStaticParams = () => [];

export const alt = 'Shop on Adsapp';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

/** Our logo in the corner. */
const LOGO_WIDTH = 150;

const C = {
  primary: '#3862fd',
  primarySoft: '#eef2ff',
  primaryInk: '#2a49c4',
  ink: '#111827',
  muted: '#5b6170',
  line: '#d6d9e0',
  canvas: '#eef0f3',
};

/** Fonts sit in apps/web/assets/og-fonts (woff; the image maker can't read woff2). */
function font(file: string) {
  return readFile(join(process.cwd(), 'assets/og-fonts', file));
}

/**
 * A shop photo as a PNG data URL, at most `px` wide; none if it can't be loaded in time (the card
 * still draws). Photos are stored as WebP, which the image maker can measure but not draw.
 */
async function photo(
  m: Media | null | undefined,
  which: 'md' | 'lg',
  px: number,
): Promise<string | null> {
  const url = m?.sizes[which] ?? m?.url;
  if (!url) return null;
  try {
    // In development photo links are paths on this app (the local media proxy).
    const res = await fetch(new URL(url, env.siteUrl), { signal: AbortSignal.timeout(4000) });
    if (!res.ok) return null;
    const png = await sharp(Buffer.from(await res.arrayBuffer()))
      .resize({ width: px, withoutEnlargement: true })
      .png()
      .toBuffer();
    return `data:image/png;base64,${png.toString('base64')}`;
  } catch {
    return null;
  }
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const shop = await getShop((await params).slug);
  const [banner, logo, r400, r500, r700, ml400, ml700] = await Promise.all([
    photo(shop.photos[0], 'lg', 1200),
    photo(shop.logo, 'md', 340),
    font('roboto-latin-400-normal.woff'),
    font('roboto-latin-500-normal.woff'),
    font('roboto-latin-700-normal.woff'),
    font('noto-sans-malayalam-malayalam-400-normal.woff'),
    font('noto-sans-malayalam-malayalam-700-normal.woff'),
  ]);
  const place = shop.place ? `${shop.place.name}, ${shop.place.district}` : shop.addressLine;
  const nameSize = shop.name.length > 34 ? 44 : shop.name.length > 22 ? 50 : 56;

  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        background: C.canvas,
        padding: 20,
        fontFamily: 'Roboto, Noto Sans Malayalam',
      }}
    >
      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          background: '#ffffff',
          borderRadius: 28,
          padding: 18,
        }}
      >
        <div
          style={{
            width: '100%',
            height: 230,
            display: 'flex',
            background: C.primarySoft,
            borderRadius: 20,
            overflow: 'hidden',
          }}
        >
          {banner && (
            <img src={banner} alt="" width={1124} height={230} style={{ objectFit: 'cover' }} />
          )}
        </div>
        <div
          style={{
            marginTop: -96,
            width: 184,
            height: 184,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: 999,
            border: '7px solid #ffffff',
            background: C.primarySoft,
            boxShadow: '0 8px 24px rgba(17,24,39,0.16)',
            overflow: 'hidden',
            color: C.primaryInk,
            fontSize: 60,
            fontWeight: 700,
          }}
        >
          {logo ? (
            <img src={logo} alt="" width={170} height={170} style={{ objectFit: 'cover' }} />
          ) : (
            initials(shop.name) || '?'
          )}
        </div>
        <div
          style={{
            marginTop: 14,
            maxWidth: 1000,
            fontSize: nameSize,
            fontWeight: 700,
            color: C.ink,
            lineHeight: 1.15,
            textAlign: 'center',
            lineClamp: 1,
          }}
        >
          {shop.name}
        </div>
        <div style={{ marginTop: 6, fontSize: 28, color: C.muted, display: 'flex' }}>
          {[shop.category?.name ?? 'Shop', place].filter(Boolean).join('  ·  ')}
        </div>
        <div style={{ marginTop: 'auto', display: 'flex', width: 560 }}>
          {[
            ['Followers', shop.followerCount],
            ['Posts', shop.offers.length],
          ].map(([label, value]) => (
            <div
              key={label}
              style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center' }}
            >
              <div style={{ fontSize: 24, color: C.muted, fontWeight: 500 }}>{label}</div>
              <div style={{ fontSize: 38, color: C.ink, fontWeight: 700 }}>{String(value)}</div>
            </div>
          ))}
        </div>
      </div>
      <div
        style={{
          position: 'absolute',
          right: 52,
          bottom: 44,
          display: 'flex',
        }}
      >
        <svg width={LOGO_WIDTH} height={(LOGO_WIDTH * LOGO.height) / LOGO.width} viewBox={`0 0 ${LOGO.width} ${LOGO.height}`}>
          <path fill="#3862fd" d={LOGO.ads} />
          <path fill="#ff00b3" d={LOGO.app} />
        </svg>
      </div>
    </div>,
    {
      ...size,
      fonts: [
        { name: 'Roboto', data: r400, weight: 400, style: 'normal' },
        { name: 'Roboto', data: r500, weight: 500, style: 'normal' },
        { name: 'Roboto', data: r700, weight: 700, style: 'normal' },
        { name: 'Noto Sans Malayalam', data: ml400, weight: 400, style: 'normal' },
        { name: 'Noto Sans Malayalam', data: ml700, weight: 700, style: 'normal' },
      ],
    },
  );
}

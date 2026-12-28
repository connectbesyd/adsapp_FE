'use client';

import { type PublicShop } from '@adsapp/shared';
import { Card, cn } from '@adsapp/ui';
import { Navigation } from 'lucide-react';
import { type ComponentType, type SVGProps } from 'react';
import { MapPin, MessageCircle, Phone } from '@/components/solid-icons';
import { haversine } from '@/lib/format';
import { useBrowseLocation } from '@/lib/location';
import { addressText } from './address';

/**
 * Where the shop is and how to reach it (owner's design, 27 Dec 2026): how far away it is, or its
 * place while the customer's location isn't known; the address; Directions, Call and WhatsApp.
 */
export function AddressCard({ shop, className }: { shop: PublicShop; className?: string }) {
  const { location } = useBrowseLocation();
  const distanceM = location && shop.location ? haversine(location, shop.location) : null;
  const { title, subtitle, landmark, lines } = addressText(shop, distanceM);
  const phone = shop.landline ?? shop.whatsapp;
  const mapsUrl = shop.location
    ? `https://www.google.com/maps/dir/?api=1&destination=${shop.location.lat},${shop.location.lng}`
    : null;
  if (!lines.length && !landmark && !phone && !mapsUrl) return null;

  return (
    <Card className={cn('flex flex-col p-[18px]', className)}>
      <h2 className="sr-only">Address</h2>
      <div className="flex items-center gap-3">
        <span className="bg-primary-hover flex size-11 shrink-0 items-center justify-center rounded-full text-white">
          <MapPin className="size-6" aria-hidden />
        </span>
        <div className="min-w-0">
          <p className="text-lg leading-snug font-semibold break-words">{title}</p>
          {subtitle && <p className="font-medium break-words">{subtitle}</p>}
        </div>
      </div>
      {(landmark || lines.length > 0) && (
        <div className="border-line mt-4 border-t pt-4 text-sm leading-relaxed break-words">
          {landmark && <p className="font-bold">{landmark}</p>}
          {lines.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>
      )}
      {(mapsUrl || phone) && (
        <div className="mt-4 flex flex-wrap gap-2">
          {mapsUrl && (
            <Action
              href={mapsUrl}
              external
              icon={Navigation}
              label="Directions"
              className="bg-accent-strong hover:bg-accent-hover basis-full text-white"
            />
          )}
          {phone && (
            <Action
              href={`tel:${phone.replace(/\s/g, '')}`}
              icon={Phone}
              label="Call"
              className={OUTLINE}
            />
          )}
          {shop.whatsapp && (
            <Action
              href={`https://wa.me/${shop.whatsapp.replace(/\D/g, '')}`}
              external
              icon={MessageCircle}
              iconClassName="text-success"
              label="WhatsApp"
              className={OUTLINE}
            />
          )}
        </div>
      )}
    </Card>
  );
}

/** Half the row each; one on its own fills it. */
const OUTLINE = 'border-field text-ink hover:bg-subtle flex-1 border';

function Action({
  href,
  external,
  icon: Icon,
  iconClassName,
  label,
  className,
}: {
  href: string;
  external?: boolean;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  iconClassName?: string;
  label: string;
  className: string;
}) {
  return (
    <a
      href={href}
      {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      className={cn(
        'rounded-control flex h-12 items-center justify-center gap-2 px-3 font-bold transition-colors',
        className,
      )}
    >
      <Icon className={cn('size-5 shrink-0', iconClassName)} aria-hidden />
      {label}
    </a>
  );
}

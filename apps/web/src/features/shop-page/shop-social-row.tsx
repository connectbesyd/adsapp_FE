import { type PublicShop, type ShopSocialLinks } from '@adsapp/shared';
import { Card, cn } from '@adsapp/ui';
import { Phone } from '@/components/solid-icons';
import { type ComponentType, type SVGProps } from 'react';
import {
  FacebookIcon,
  InstagramIcon,
  LinkedinIcon,
  WhatsappIcon,
  YoutubeIcon,
} from '@/components/brand-icons';
import { FULL_WIDTH_ON_PHONE } from '@/components/feed-post';

interface Link {
  key: string;
  label: string;
  href: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  /** Solid brand colour on a light wash of itself: readable in light and dark. */
  tone: string;
  external: boolean;
}

/** A solid phone, to match the solid brand symbols. */
function CallIcon(props: SVGProps<SVGSVGElement>) {
  return <Phone fill="currentColor" strokeWidth={1.5} {...props} />;
}

/** The shop's social links (solid brand symbols), then Call and WhatsApp. Links it hasn't added are left out; no links, no card. */
export function ShopSocialRow({ shop }: { shop: PublicShop }) {
  const phone = shop.landline ?? shop.whatsapp;
  // A server-rendered copy cached (60 s) before the API sent `social` has none: no icons, no crash.
  const social: Partial<ShopSocialLinks> = (shop.social as ShopSocialLinks | undefined) ?? {};
  const candidates: (Link | null | undefined | false | '')[] = [
    social.instagram && {
      key: 'instagram',
      label: 'Instagram',
      href: social.instagram,
      icon: InstagramIcon,
      tone: 'bg-[#e1306c]/12 text-[#e1306c] dark:text-[#f06292]',
      external: true,
    },
    social.linkedin && {
      key: 'linkedin',
      label: 'LinkedIn',
      href: social.linkedin,
      icon: LinkedinIcon,
      tone: 'bg-[#0a66c2]/12 text-[#0a66c2] dark:text-[#5aa3e6]',
      external: true,
    },
    social.facebook && {
      key: 'facebook',
      label: 'Facebook',
      href: social.facebook,
      icon: FacebookIcon,
      tone: 'bg-[#0866ff]/12 text-[#0866ff] dark:text-[#5f9cf5]',
      external: true,
    },
    social.youtube && {
      key: 'youtube',
      label: 'YouTube',
      href: social.youtube,
      icon: YoutubeIcon,
      tone: 'bg-[#ff0000]/10 text-[#e00000] dark:text-[#ff5c5c]',
      external: true,
    },
    phone && {
      key: 'call',
      label: 'Call',
      href: `tel:${phone.replace(/\s/g, '')}`,
      icon: CallIcon,
      tone: 'bg-primary-soft text-primary-ink',
      external: false,
    },
    shop.whatsapp && {
      key: 'whatsapp',
      label: 'WhatsApp',
      href: `https://wa.me/${shop.whatsapp.replace(/\D/g, '')}`,
      icon: WhatsappIcon,
      tone: 'bg-[#25d366]/15 text-[#1da851] dark:text-[#4ade80]',
      external: true,
    },
  ];
  const links = candidates.filter((l): l is Link => !!l);
  if (links.length === 0) return null;

  return (
    <Card className={cn('p-3 sm:p-4', FULL_WIDTH_ON_PHONE)}>
      <ul className="flex flex-wrap items-center justify-around gap-2">
        {links.map(({ key, label, href, icon: Icon, tone, external }) => (
          <li key={key}>
            <a
              href={href}
              aria-label={`${label}: ${shop.name}`}
              title={label}
              {...(external ? { target: '_blank', rel: 'noopener noreferrer nofollow' } : {})}
              className={cn(
                'flex size-12 items-center justify-center rounded-full transition-transform hover:scale-105 active:scale-95 motion-reduce:transition-none',
                tone,
              )}
            >
              <Icon className="size-6" aria-hidden />
            </a>
          </li>
        ))}
      </ul>
    </Card>
  );
}

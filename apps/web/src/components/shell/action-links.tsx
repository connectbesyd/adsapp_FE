'use client';

import { cn } from '@adsapp/ui';
import { CalendarHeart, ClipboardList, type AppIcon } from '@/components/solid-icons';
import Link from 'next/link';
import { type ComponentProps } from 'react';
import { useQuickLinks } from '@/features/feed/quick-links';
import { useCanBuy } from '@/lib/native';
import { useUserSession } from '@/lib/session';

export interface ActionLink {
  href: string;
  title: string;
  subtitle: string;
  icon: AppIcon;
  /** Icon tile colours; defaults to grey with a pink icon. */
  tone?: string;
}

/**
 * List a business or event, then the home shortcuts. Shown in the laptop side
 * card and in the phone bar's + menu.
 */
export function useActionLinks(): ActionLink[] {
  const session = useUserSession();
  const owner = session.user?.role === 'owner';
  const quickLinks = useQuickLinks();
  const canBuy = useCanBuy();
  // An event post is paid for, so the phone apps don't offer it.
  const postEvent: ActionLink = {
    href: '/events/new',
    title: 'List your events',
    subtitle: 'Build Your Audience',
    icon: CalendarHeart,
  };
  return [
    owner
      ? {
          href: '/shop',
          title: 'My shop dashboard',
          subtitle: 'Grow your business',
          icon: ClipboardList,
        }
      : {
          href: '/business',
          title: 'List your business',
          subtitle: 'Grow your business',
          icon: ClipboardList,
        },
    ...(canBuy ? [postEvent] : []),
    ...quickLinks.map((q) => ({
      href: q.href,
      title: q.label,
      subtitle: q.hint,
      icon: q.icon,
      tone: q.tone,
    })),
  ];
}

/**
 * The link whose page is open, so the laptop card can move its blue row there (owner, 30 Dec
 * 2026). A shop's booking pages belong to Book a token. Undefined on every other page.
 */
export function currentAction(
  links: ActionLink[],
  pathname: string,
  query: URLSearchParams,
): ActionLink | undefined {
  if (/^\/s\/[^/]+\/book(\/|$)/.test(pathname))
    return links.find((l) => l.href.includes('appointments='));
  return links.find((l) => {
    const [path, filters] = l.href.split('?');
    if (pathname !== path && !pathname.startsWith(`${path}/`)) return false;
    return [...new URLSearchParams(filters)].every(([k, v]) => query.get(k) === v);
  });
}

export function ActionRow({
  link,
  featured,
  className,
  ...rest
}: {
  link: ActionLink;
  /** The blue row. */
  featured: boolean;
} & Omit<ComponentProps<typeof Link>, 'href'>) {
  const Icon = link.icon;
  return (
    <Link
      {...rest}
      href={link.href}
      data-guide={`action:${link.href}`}
      className={cn(
        'rounded-control flex items-center gap-3 px-2.5 py-2 transition-colors',
        featured ? 'bg-primary hover:bg-primary-hover text-white' : 'text-ink hover:bg-subtle',
        className,
      )}
    >
      <span
        className={cn(
          'flex size-9 shrink-0 items-center justify-center rounded-[9px]',
          featured ? 'text-accent bg-white/20' : (link.tone ?? 'bg-subtle text-accent'),
        )}
      >
        <Icon className="size-[18px]" aria-hidden strokeWidth={2} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        {/* 16 px like the menu under this card (Home, Explore shops …), so both read the same size. */}
        <span className="truncate text-sm leading-tight font-medium">{link.title}</span>
        <span className={cn('text-xs leading-snug', featured ? 'text-white' : 'text-muted')}>
          {link.subtitle}
        </span>
      </span>
    </Link>
  );
}

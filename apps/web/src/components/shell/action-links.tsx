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

export function ActionRow({
  link,
  featured,
  className,
  ...rest
}: { link: ActionLink; featured: boolean } & Omit<ComponentProps<typeof Link>, 'href'>) {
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

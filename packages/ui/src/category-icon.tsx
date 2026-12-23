import { type ReactNode } from 'react';
import { cn } from './cn';

/**
 * Solid one-colour category icons (23 Dec 2026: the same ones everywhere, web and admin; they
 * replaced the 3D pictures), drawn in the text colour on a 24 px grid and fading a little
 * towards the bottom. Keyed by `Category.icon`, a lucide icon name from the backend seed.
 * A name without a drawing gets the shop front.
 */
const GLYPHS: Record<string, ReactNode> = {
  all: (
    <>
      <circle cx="6.75" cy="6.75" r="4" />
      <circle cx="17.25" cy="6.75" r="4" />
      <circle cx="6.75" cy="17.25" r="4" />
      <circle cx="17.25" cy="17.25" r="4" />
    </>
  ),
  'shopping-basket': (
    <>
      <path
        d="m7.5 9 3-5.5M16.5 9l-3-5.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path d="M3 9.5h18a1 1 0 0 1 1 1.2l-1.8 8.3a2.5 2.5 0 0 1-2.4 2H6.2a2.5 2.5 0 0 1-2.4-2L2 10.7A1 1 0 0 1 3 9.5ZM7.4 12.7v5H9v-5Zm3.8 0v5h1.6v-5Zm3.8 0v5h1.6v-5Z" />
    </>
  ),
  utensils: (
    <>
      <path
        d="M4.5 3v5.2a3.5 3.5 0 0 0 7 0V3M8 3v18"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path d="M19.5 3.1V20.9a1.1 1.1 0 0 1-2.2 0V15h-1.8a1 1 0 0 1-1-1v-3.5c0-3.8 1.3-7 3.7-8.3a.9.9 0 0 1 1.3.9Z" />
    </>
  ),
  cake: (
    <>
      <path d="M12 1.5c1 1.1 1.5 1.8 1.5 2.5a1.5 1.5 0 0 1-3 0c0-.7.5-1.4 1.5-2.5ZM11.1 6.3h1.8V9h-1.8Z" />
      <path d="M4 13a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v.8a2 2 0 0 1-4 0 2 2 0 0 1-4 0 2 2 0 0 1-4 0 2 2 0 0 1-4 0Z" />
      <path d="M4 17.2a3.5 3.5 0 0 0 4-.5 3.5 3.5 0 0 0 4 .5 3.5 3.5 0 0 0 4-.5 3.5 3.5 0 0 0 4 .5V20a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 20Z" />
    </>
  ),
  shirt: (
    <path d="M8.5 3 3 5.5a1.5 1.5 0 0 0-.8 1.8l1.2 3.8a1 1 0 0 0 1.2.7l1.9-.5v8.2A1.5 1.5 0 0 0 8 21h8a1.5 1.5 0 0 0 1.5-1.5v-8.2l1.9.5a1 1 0 0 0 1.2-.7l1.2-3.8a1.5 1.5 0 0 0-.8-1.8L15.5 3a3.5 3.5 0 0 1-7 0Z" />
  ),
  footprints: (
    <>
      <path d="M2 6.6c0-.7.7-1 1.2-.7 1.4.9 3 .6 4-.9.4-.6 1.2-.7 1.7-.2l5.3 5.6c.8.8 1.8 1.3 2.9 1.5l2.2.4a3.2 3.2 0 0 1 2.7 3.2V16H2Z" />
      <rect x="2" y="17.3" width="20" height="2.7" rx="1.35" />
    </>
  ),
  smartphone: (
    <path d="M8.5 1.5h7a3 3 0 0 1 3 3v15a3 3 0 0 1-3 3h-7a3 3 0 0 1-3-3v-15a3 3 0 0 1 3-3ZM10 4v1.5h4V4Zm0 14v1.6h4V18Z" />
  ),
  sparkles: (
    <>
      <path d="M9.5 2.5c1 5.2 2.8 7 8 8-5.2 1-7 2.8-8 8-1-5.2-2.8-7-8-8 5.2-1 7-2.8 8-8Z" />
      <path d="M18.5 14c.5 2.7 1.3 3.5 4 4-2.7.5-3.5 1.3-4 4-.5-2.7-1.3-3.5-4-4 2.7-.5 3.5-1.3 4-4Z" />
      <circle cx="19" cy="4.5" r="1.7" />
    </>
  ),
  pill: (
    <g transform="rotate(-45 12 12)">
      <path d="M11.3 7H6.5a5 5 0 0 0 0 10h4.8Z" />
      <path d="M12.7 7h4.8a5 5 0 0 1 0 10h-4.8Z" opacity=".6" />
    </g>
  ),
  sofa: (
    <>
      <path d="M6.5 4h11A2.5 2.5 0 0 1 20 6.5v2.6a3.5 3.5 0 0 0-2.5 3.4v.5h-11v-.5A3.5 3.5 0 0 0 4 9.1V6.5A2.5 2.5 0 0 1 6.5 4Z" />
      <path d="M3 10.5a2 2 0 0 1 2 2v2h14v-2a2 2 0 1 1 4 0V17a2 2 0 0 1-2 2v1.5h-2V19H5v1.5H3V19a2 2 0 0 1-2-2v-4.5a2 2 0 0 1 2-2Z" />
    </>
  ),
  gem: (
    <>
      <path d="M6.6 3.5h10.8L22 9.3H2Z" />
      <path d="M2.2 10.7h4.9l3.3 8.7ZM8.6 10.7h6.8L12 20.5ZM16.9 10.7h4.9l-8.2 8.7Z" />
    </>
  ),
  'book-open': (
    <>
      <path d="M11.2 6.2C9 4.6 6 4 2.9 4.1a1 1 0 0 0-.9 1v12.4a1 1 0 0 0 1 1c3-.1 5.8.5 8.2 2Z" />
      <path d="M12.8 6.2c2.2-1.6 5.2-2.2 8.3-2.1a1 1 0 0 1 .9 1v12.4a1 1 0 0 1-1 1c-3-.1-5.8.5-8.2 2Z" />
    </>
  ),
  wrench: (
    <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76Z" />
  ),
  store: (
    <>
      <path d="M4.6 3h14.8L22 8.3a2.5 2.5 0 0 1-5 0 2.5 2.5 0 0 1-5 0 2.5 2.5 0 0 1-5 0 2.5 2.5 0 0 1-5 0Z" />
      <path d="M4 12.3a4 4 0 0 0 3-.8 4 4 0 0 0 5 0 4 4 0 0 0 5 0 4 4 0 0 0 3 .8V20a1 1 0 0 1-1 1h-4.5v-5h-5v5H5a1 1 0 0 1-1-1Z" />
    </>
  ),
};

export function CategoryGlyph({
  icon,
  className,
}: {
  icon: string | null;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      fillRule="evenodd"
      aria-hidden
      className={cn(
        'size-7 shrink-0 [mask-image:linear-gradient(to_bottom,#000_35%,rgb(0_0_0/0.65))]',
        className,
      )}
    >
      {(icon && GLYPHS[icon]) || GLYPHS.store}
    </svg>
  );
}

/** A category's icon in brand blue: on a light blue tile, or `plain` for rows of a list. */
export function CategoryIcon({
  icon,
  className,
  iconClassName,
  plain,
}: {
  icon: string | null;
  className?: string;
  iconClassName?: string;
  plain?: boolean;
}) {
  return (
    <span
      className={cn(
        'text-primary-ink inline-flex shrink-0 items-center justify-center',
        !plain && 'bg-primary-soft rounded-[30%]',
        className,
      )}
    >
      <CategoryGlyph
        icon={icon}
        className={cn(plain ? 'size-full' : 'size-[56%]', iconClassName)}
      />
    </span>
  );
}

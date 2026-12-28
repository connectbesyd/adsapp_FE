import { type ComponentType, type SVGProps } from 'react';
import { CategoryGlyph } from './category-glyph';
import { cn } from './cn';

/**
 * Solid icons in the same style as the category icons (owner, 23 Dec 2026), for things: coupons,
 * notifications, orders, places. Same names and props as lucide-react, so either can be used
 * where an `AppIcon` is wanted. Controls (arrows, search, close, plus, edit) stay lucide lines,
 * and so do the like and save buttons, where outline and filled mean off and on.
 *
 * Web and admin both use these. Import them from '@adsapp/ui/solid-icons', not '@adsapp/ui'.
 */
export type AppIcon = ComponentType<SVGProps<SVGSVGElement>>;

const FADE = '[mask-image:linear-gradient(to_bottom,#000_35%,rgb(0_0_0/0.65))]';

/** `line` is drawn as a stroke on top of the filled shape. Exported for an app's own extra icons. */
export function solid(name: string, d: string, line?: string, width?: number): AppIcon {
  // strokeWidth is lucide's; a solid shape has no use for it.
  function Icon({ className, strokeWidth: _, ...rest }: SVGProps<SVGSVGElement>) {
    return (
      <svg
        viewBox="0 0 24 24"
        width={24}
        height={24}
        fill="currentColor"
        aria-hidden={rest['aria-label'] ? undefined : true}
        role={rest['aria-label'] ? 'img' : undefined}
        {...rest}
        className={cn('shrink-0', FADE, className)}
      >
        <path d={d} fillRule="evenodd" />
        {line && (
          <path
            d={line}
            fill="none"
            stroke="currentColor"
            strokeWidth={width}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
      </svg>
    );
  }
  Icon.displayName = name;
  return Icon;
}

export const House = solid(
  'House',
  'M10.8 2.9a1.9 1.9 0 0 1 2.4 0l7.9 6.6a1.6 1.6 0 0 1 .6 1.2v8.8a2 2 0 0 1-2 2h-4.2V15a1 1 0 0 0-1-1h-5a1 1 0 0 0-1 1v6.5H4.3a2 2 0 0 1-2-2v-8.8a1.6 1.6 0 0 1 .6-1.2Z',
);
export const Bell = solid(
  'Bell',
  'M12 1.8a1.5 1.5 0 0 0-1.5 1.5v.8a6.5 6.5 0 0 0-5 6.3V14l-1.7 2.6a1.2 1.2 0 0 0 1 1.9h14.4a1.2 1.2 0 0 0 1-1.9L18.5 14v-3.6a6.5 6.5 0 0 0-5-6.3v-.8A1.5 1.5 0 0 0 12 1.8ZM9 19.8h6a3 3 0 0 1-6 0Z',
);
export const Ticket = solid(
  'Ticket',
  'M4 5h16a2 2 0 0 1 2 2v2.6a2.5 2.5 0 0 0 0 4.8V17a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-2.6a2.5 2.5 0 0 0 0-4.8V7a2 2 0 0 1 2-2ZM14 7.5h1.5v2H14ZM14 11h1.5v2H14ZM14 14.5h1.5v2H14Z',
);
export const TicketPercent = solid(
  'TicketPercent',
  'M4 5h16a2 2 0 0 1 2 2v2.6a2.5 2.5 0 0 0 0 4.8V17a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-2.6a2.5 2.5 0 0 0 0-4.8V7a2 2 0 0 1 2-2ZM7.9 9.8a1.4 1.4 0 1 0 2.8 0a1.4 1.4 0 1 0 -2.8 0ZM13.3 14.2a1.4 1.4 0 1 0 2.8 0a1.4 1.4 0 1 0 -2.8 0ZM14.6 8.2l1.2 1.2-6.4 6.4-1.2-1.2Z',
);
export const CalendarDays = solid(
  'CalendarDays',
  'M7 2a1 1 0 0 1 1 1v1h8V3a1 1 0 1 1 2 0v1h1a3 3 0 0 1 3 3v1.5H2V7a3 3 0 0 1 3-3h1V3a1 1 0 0 1 1-1ZM2 10h20v9a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3ZM6 12.8h2.2v2.2h-2.2ZM10.9 12.8h2.2v2.2h-2.2ZM15.8 12.8h2.2v2.2h-2.2ZM6 16.8h2.2v2.2h-2.2ZM10.9 16.8h2.2v2.2h-2.2Z',
);
export const CalendarClock = solid(
  'CalendarClock',
  'M7 2a1 1 0 0 1 1 1v1h8V3a1 1 0 1 1 2 0v1h1a3 3 0 0 1 3 3v1.5H2V7a3 3 0 0 1 3-3h1V3a1 1 0 0 1 1-1ZM2 10h20v9a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3ZM7.7 16a4.3 4.3 0 1 0 8.6 0a4.3 4.3 0 1 0 -8.6 0ZM11.3 13.2h1.4v2.4l1.8 1.1-.7 1.2-2.5-1.5Z',
);
export const CalendarHeart = solid(
  'CalendarHeart',
  'M7 2a1 1 0 0 1 1 1v1h8V3a1 1 0 1 1 2 0v1h1a3 3 0 0 1 3 3v1.5H2V7a3 3 0 0 1 3-3h1V3a1 1 0 0 1 1-1ZM2 10h20v9a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3ZM12 19.8l-3.3-3.2a2 2 0 0 1 2.9-2.8l.4.4.4-.4a2 2 0 0 1 2.9 2.8Z',
);
export const CalendarCheck = solid(
  'CalendarCheck',
  'M7 2a1 1 0 0 1 1 1v1h8V3a1 1 0 1 1 2 0v1h1a3 3 0 0 1 3 3v1.5H2V7a3 3 0 0 1 3-3h1V3a1 1 0 0 1 1-1ZM2 10h20v9a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3ZM10.9 19.5l-3.2-3.2 1.2-1.2 2 2 4.2-4.2 1.2 1.2Z',
);
export const CalendarPlus = solid(
  'CalendarPlus',
  'M7 2a1 1 0 0 1 1 1v1h8V3a1 1 0 1 1 2 0v1h1a3 3 0 0 1 3 3v1.5H2V7a3 3 0 0 1 3-3h1V3a1 1 0 0 1 1-1ZM2 10h20v9a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3ZM11.2 12.5h1.6v2.7h2.7v1.6h-2.7v2.7h-1.6v-2.7H8.5v-1.6h2.7Z',
);
export const CalendarX2 = solid(
  'CalendarX2',
  'M7 2a1 1 0 0 1 1 1v1h8V3a1 1 0 1 1 2 0v1h1a3 3 0 0 1 3 3v1.5H2V7a3 3 0 0 1 3-3h1V3a1 1 0 0 1 1-1ZM2 10h20v9a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3ZM9.9 12.7l2.1 2.1 2.1-2.1 1.2 1.2-2.1 2.1 2.1 2.1-1.2 1.2-2.1-2.1-2.1 2.1-1.2-1.2 2.1-2.1-2.1-2.1Z',
);
export const Clapperboard = solid(
  'Clapperboard',
  'M2.5 9V6.5A2.5 2.5 0 0 1 5 4h1.6l2 5ZM10.2 9l-2-5h4.2l2 5ZM16 9l-2-5h5a2.5 2.5 0 0 1 2.5 2.5V9ZM2.5 10.5h19V19a2.5 2.5 0 0 1-2.5 2.5H5A2.5 2.5 0 0 1 2.5 19ZM10 13.2v5.4l4.7-2.7Z',
);
export const Package = solid(
  'Package',
  'M11 2.4a2 2 0 0 1 2 0l7.6 4.2L12 11.3 3.4 6.6ZM2.6 8.1l8.6 4.7v9l-7.6-4.3a2 2 0 0 1-1-1.7ZM21.4 8.1l-8.6 4.7v9l7.6-4.3a2 2 0 0 0 1-1.7Z',
);
export const Heart = solid(
  'Heart',
  'M12 21.2l-8.3-8.1a5.6 5.6 0 0 1 7.9-7.9l.4.4.4-.4a5.6 5.6 0 0 1 7.9 7.9Z',
);
export const Settings = solid(
  'Settings',
  'M4.5 12a7.5 7.5 0 1 0 15 0a7.5 7.5 0 1 0 -15 0ZM9 12a3 3 0 1 0 6 0a3 3 0 1 0 -6 0Z',
  'M12 2.7v2.5M12 18.8v2.5M2.7 12h2.5M18.8 12h2.5M5.4 5.4l1.8 1.8M16.8 16.8l1.8 1.8M18.6 5.4l-1.8 1.8M7.2 16.8l-1.8 1.8',
  3.4,
);
export const UserRound = solid(
  'UserRound',
  'M7.3 7.2a4.7 4.7 0 1 0 9.4 0a4.7 4.7 0 1 0 -9.4 0ZM12 13.6c5 0 8.5 2.6 8.5 6.2a1.7 1.7 0 0 1-1.7 1.7H5.2a1.7 1.7 0 0 1-1.7-1.7c0-3.6 3.5-6.2 8.5-6.2Z',
);
export const Users = solid(
  'Users',
  'M5 7.8a4 4 0 1 0 8 0a4 4 0 1 0 -8 0ZM9 13.4c4.2 0 7 2.2 7 5.3a1.6 1.6 0 0 1-1.6 1.6H3.6A1.6 1.6 0 0 1 2 18.7c0-3.1 2.8-5.3 7-5.3ZM14.6 4.2a4 4 0 1 1 0 7.2 6 6 0 0 0 0-7.2ZM17.6 20.3h2.8a1.6 1.6 0 0 0 1.6-1.6c0-2.7-2-4.7-5.2-5.1 1.1 1.3 1.7 3 1.7 5.1 0 .6-.3 1.1-.9 1.6Z',
);
export const Compass = solid(
  'Compass',
  'M2 12a10 10 0 1 0 20 0a10 10 0 1 0 -20 0ZM16.8 7.2l-2.9 6.7-6.7 2.9 2.9-6.7Z',
);
export const Images = solid(
  'Images',
  'M7 3h12a3 3 0 0 1 3 3v9a2 2 0 0 1-2 2V8a3 3 0 0 0-3-3H5a2 2 0 0 1 2-2ZM4 6.5h12A2.5 2.5 0 0 1 18.5 9v9.5A2.5 2.5 0 0 1 16 21H4a2.5 2.5 0 0 1-2.5-2.5V9A2.5 2.5 0 0 1 4 6.5ZM4.5 10.8a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0 -3 0ZM3.5 18.5l4-4 2.5 2.5 3-3.5 3.5 5Z',
);
export const Bike = solid(
  'Bike',
  'M1.5 16.5a4 4 0 1 0 8 0a4 4 0 1 0 -8 0ZM4 16.5a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0 -3 0ZM14.5 16.5a4 4 0 1 0 8 0a4 4 0 1 0 -8 0ZM17 16.5a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0 -3 0Z',
  'M5.5 16.5 9 9.5h6.5l3 7M9 9.5l3.5 6.5M7.5 7h3M13.5 6h1.3l.7 3.5',
  2,
);
export const ClipboardList = solid(
  'ClipboardList',
  'M9 2h6a1.5 1.5 0 0 1 1.5 1.5H18A2.5 2.5 0 0 1 20.5 6v13.5A2.5 2.5 0 0 1 18 22H6a2.5 2.5 0 0 1-2.5-2.5V6A2.5 2.5 0 0 1 6 3.5h1.5A1.5 1.5 0 0 1 9 2ZM9 4v1.6h6V4ZM7 9.5h10v1.7H7ZM7 13h10v1.7H7ZM7 16.5h6v1.7H7Z',
);
export const MapPin = solid(
  'MapPin',
  'M12 1.8a8 8 0 0 1 8 8c0 5.3-5 10-7.2 12a1.2 1.2 0 0 1-1.6 0C9 19.8 4 15.1 4 9.8a8 8 0 0 1 8-8ZM9.1 9.8a2.9 2.9 0 1 0 5.8 0a2.9 2.9 0 1 0 -5.8 0Z',
);
export const ShoppingBag = solid(
  'ShoppingBag',
  'M12 2a4.5 4.5 0 0 1 4.5 4.5V7h2A1.5 1.5 0 0 1 20 8.4l.9 11a2.5 2.5 0 0 1-2.5 2.6H5.6a2.5 2.5 0 0 1-2.5-2.6l.9-11A1.5 1.5 0 0 1 5.5 7h2v-.5A4.5 4.5 0 0 1 12 2ZM9.3 7h5.4v-.5a2.7 2.7 0 0 0-5.4 0ZM7.5 10h1.8a2.7 2.7 0 0 0 5.4 0h1.8a4.5 4.5 0 0 1-9 0Z',
);
export const Bookmark = solid(
  'Bookmark',
  'M7 2.5h10A2.5 2.5 0 0 1 19.5 5v15.6a1 1 0 0 1-1.6.8L12 17l-5.9 4.4a1 1 0 0 1-1.6-.8V5A2.5 2.5 0 0 1 7 2.5Z',
);
export const LifeBuoy = solid(
  'LifeBuoy',
  'M2 12a10 10 0 1 0 20 0a10 10 0 1 0 -20 0ZM8.4 12a3.6 3.6 0 1 0 7.2 0a3.6 3.6 0 1 0 -7.2 0ZM5.2 6.4 6.4 5.2 9 7.8 7.8 9ZM18.8 6.4 17.6 5.2 15 7.8 16.2 9ZM5.2 17.6 6.4 18.8 9 16.2 7.8 15ZM18.8 17.6 17.6 18.8 15 16.2 16.2 15Z',
);
export const Shield = solid(
  'Shield',
  'M12 1.8l8 3v6.4c0 5-3.3 8.9-8 11-4.7-2.1-8-6-8-11V4.8ZM10.9 15.8 7.6 12.5l1.3-1.3 2 2 4.3-4.3 1.3 1.3Z',
);
export const FileText = solid(
  'FileText',
  'M6.5 2H13v5.5A1.5 1.5 0 0 0 14.5 9H20v10.5a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2ZM14.6 2.4l5 5h-5ZM7.5 12h9v1.6h-9ZM7.5 15.8h6v1.6h-6Z',
);
export const Coins = solid(
  'Coins',
  'M2 8.5a6.5 6.5 0 1 0 13 0a6.5 6.5 0 1 0 -13 0ZM7.7 5.5h1.6v6H7.7ZM16.9 8.9a6.5 6.5 0 1 1-8 8 8.4 8.4 0 0 0 8-8Z',
);
export const BadgeCheck = solid(
  'BadgeCheck',
  'M12.0 2.0L15.2 4.3L19.1 4.9L19.7 8.8L22.0 12.0L19.7 15.2L19.1 19.1L15.2 19.7L12.0 22.0L8.8 19.7L4.9 19.1L4.3 15.2L2.0 12.0L4.3 8.8L4.9 4.9L8.8 4.3ZM10.9 15.8 7.6 12.5l1.3-1.3 2 2 4.3-4.3 1.3 1.3Z',
  'M12.0 2.0L15.2 4.3L19.1 4.9L19.7 8.8L22.0 12.0L19.7 15.2L19.1 19.1L15.2 19.7L12.0 22.0L8.8 19.7L4.9 19.1L4.3 15.2L2.0 12.0L4.3 8.8L4.9 4.9L8.8 4.3Z',
  1.4,
);
export const BarChart3 = solid(
  'BarChart3',
  'M4 12h2.5A1.5 1.5 0 0 1 8 13.5V21H2.5v-7.5A1.5 1.5 0 0 1 4 12ZM10.7 3h2.6a1.5 1.5 0 0 1 1.5 1.5V21H9.2V4.5A1.5 1.5 0 0 1 10.7 3ZM17.5 8H20a1.5 1.5 0 0 1 1.5 1.5V21H16V9.5A1.5 1.5 0 0 1 17.5 8Z',
);
export const MessageCircle = solid(
  'MessageCircle',
  'M12 2.5c5.5 0 10 4 10 9s-4.5 9-10 9c-1.3 0-2.6-.2-3.7-.7l-4.7 1.6a1 1 0 0 1-1.3-1.2l1.2-3.9A8.5 8.5 0 0 1 2 11.5c0-5 4.5-9 10-9Z',
);
export const GalleryHorizontal = solid(
  'GalleryHorizontal',
  'M8 4h8a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2ZM2 6.5h2.2v11H2ZM19.8 6.5H22v11h-2.2Z',
);
export const Megaphone = solid(
  'Megaphone',
  'M20.5 3.2v15.6a1 1 0 0 1-1.5.9L12 16V6l7-3.7a1 1 0 0 1 1.5.9ZM10.5 6.5v9H6a4.5 4.5 0 0 1 0-9ZM6 17h3.5l1 3.8a1 1 0 0 1-1 1.2H8a1 1 0 0 1-1-.8Z',
);
export const CreditCard = solid(
  'CreditCard',
  'M4.5 4h15A2.5 2.5 0 0 1 22 6.5V8H2V6.5A2.5 2.5 0 0 1 4.5 4ZM2 10.5h20v7a2.5 2.5 0 0 1-2.5 2.5h-15A2.5 2.5 0 0 1 2 17.5ZM5 15h4v1.7H5Z',
);
export const Gift = solid(
  'Gift',
  'M3.5 7.5h7.7V12H2.5V8.5a1 1 0 0 1 1-1ZM12.8 7.5h7.7a1 1 0 0 1 1 1V12h-8.7ZM3.5 13.5h7.7V22H6a2.5 2.5 0 0 1-2.5-2.5ZM12.8 13.5h7.7v6A2.5 2.5 0 0 1 18 22h-5.2Z',
  'M12 7C9 7 7 6 7 4.3S9.5 2 12 7c2.5-5 5-4.4 5-2.7S15 7 12 7Z',
  1.8,
);
export const Flag = solid(
  'Flag',
  'M5 2a1.2 1.2 0 0 1 1.2 1.2V4c4-2 7.3 1.8 12.9.2a1 1 0 0 1 1.3 1v9a1.2 1.2 0 0 1-.8 1.1c-5.6 1.9-9.4-1.8-13.4 0v5.5a1.2 1.2 0 0 1-2.4 0V3.2A1.2 1.2 0 0 1 5 2Z',
);
export const Clock = solid(
  'Clock',
  'M2 12a10 10 0 1 0 20 0a10 10 0 1 0 -20 0ZM11.1 6.5h1.8v5l3.4 2-.9 1.6-4.3-2.6Z',
);
export const Phone = solid(
  'Phone',
  'M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92Z',
);
export const Tag = solid(
  'Tag',
  'M4.5 2.5h7a2 2 0 0 1 1.4.6l8.3 8.3a2 2 0 0 1 0 2.8l-7 7a2 2 0 0 1-2.8 0l-8.3-8.3a2 2 0 0 1-.6-1.4v-7a2 2 0 0 1 2-2ZM6 7.5a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0 -3 0Z',
);
export const Lock = solid(
  'Lock',
  'M12 1.8a5 5 0 0 1 5 5V10h.5a2.5 2.5 0 0 1 2.5 2.5v7a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 19.5v-7A2.5 2.5 0 0 1 6.5 10H7V6.8a5 5 0 0 1 5-5ZM9 10h6V6.8a3 3 0 0 0-6 0ZM11.1 14h1.8v4h-1.8Z',
);
export const QrCode = solid(
  'QrCode',
  'M3.5 2h5a1.5 1.5 0 0 1 1.5 1.5v5a1.5 1.5 0 0 1-1.5 1.5h-5A1.5 1.5 0 0 1 2 8.5v-5A1.5 1.5 0 0 1 3.5 2ZM4.5 4.5h3v3h-3ZM15.5 2h5a1.5 1.5 0 0 1 1.5 1.5v5a1.5 1.5 0 0 1-1.5 1.5h-5A1.5 1.5 0 0 1 14 8.5v-5A1.5 1.5 0 0 1 15.5 2ZM16.5 4.5h3v3h-3ZM3.5 14h5a1.5 1.5 0 0 1 1.5 1.5v5a1.5 1.5 0 0 1-1.5 1.5h-5A1.5 1.5 0 0 1 2 20.5v-5A1.5 1.5 0 0 1 3.5 14ZM4.5 16.5h3v3h-3ZM14 14h3v3h-3ZM19 14h3v3h-3ZM16.5 16.5h3v3h-3ZM14 19h3v3h-3ZM19 19h3v3h-3Z',
);
export { House as Home, UserRound as User, Clock as Clock3 };

/**
 * Follow a shop: the shop front with a plus in its lower right corner. No door: beside the plus
 * it leaves two thin legs, which read as an "n" at button size.
 */
export const StorePlus = solid(
  'StorePlus',
  'M4.6 3h14.8L22 8.3a2.5 2.5 0 0 1-5 0 2.5 2.5 0 0 1-5 0 2.5 2.5 0 0 1-5 0 2.5 2.5 0 0 1-5 0ZM4 12.3a4 4 0 0 0 3-.8 4 4 0 0 0 5 0c.7.45 1.45.7 2.3.78a5.7 5.7 0 0 0-.55 8.72H5a1 1 0 0 1-1-1Z',
  'M17.8 13.9v6.2M14.7 17h6.2',
  2.4,
);

/** The shop front, the same drawing as the "store" category. */
export function Store({ className, ...rest }: SVGProps<SVGSVGElement>) {
  return <CategoryGlyph icon="store" className={cn('size-6', className)} {...rest} />;
}

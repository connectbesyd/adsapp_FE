import { solid } from '@adsapp/ui/solid-icons';

/**
 * Every icon for *things* in the panel: the user app's solid set, plus the few only admins need.
 * Controls (arrows, search, close, plus, edit) stay lucide lines, as in the user app.
 */
export * from '@adsapp/ui/solid-icons';

const DISC = 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Z';

export const Gauge = solid(
  'Gauge',
  'M12 3.5a10 10 0 0 0-8.9 14.6 2.2 2.2 0 0 0 2 1.2h13.8a2.2 2.2 0 0 0 2-1.2A10 10 0 0 0 12 3.5ZM16.6 8.4 13.9 14a2.2 2.2 0 1 1-2-1.4Z',
);
export const Sparkles = solid(
  'Sparkles',
  'M10 3.2c.5 0 .9.3 1 .8l1.2 3.9a3 3 0 0 0 2 2l3.9 1.2a1 1 0 0 1 0 2l-3.9 1.2a3 3 0 0 0-2 2L11 20.2a1 1 0 0 1-2 0l-1.2-3.9a3 3 0 0 0-2-2l-3.9-1.2a1 1 0 0 1 0-2l3.9-1.2a3 3 0 0 0 2-2L9 4c.1-.5.5-.8 1-.8ZM19 1.8l.9 2.3 2.3.9-2.3.9-.9 2.3-.9-2.3-2.3-.9 2.3-.9ZM19.5 16.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7Z',
);
export const Receipt = solid(
  'Receipt',
  'M5 3a1 1 0 0 1 1.4-.9L8 3.1l1.5-1a1 1 0 0 1 1.1 0l1.4 1 1.4-1a1 1 0 0 1 1.1 0l1.5 1 1.6-1A1 1 0 0 1 19 3v18a1 1 0 0 1-1.4.9L16 20.9l-1.5 1a1 1 0 0 1-1.1 0l-1.4-1-1.4 1a1 1 0 0 1-1.1 0l-1.5-1-1.6 1A1 1 0 0 1 5 21ZM8.2 7.5h7.6v1.8H8.2ZM8.2 11.2h7.6V13H8.2ZM8.2 14.9h4.6v1.8H8.2Z',
);
export const Activity = solid(
  'Activity',
  'M6 2h12a4 4 0 0 1 4 4v12a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V6a4 4 0 0 1 4-4ZM5.4 11.4h2.7l2-4.7a.9.9 0 0 1 1.7 0l2.5 6.9.7-1.2a1 1 0 0 1 .9-.5h2.7v1.9h-2.1l-1.8 3.2a.9.9 0 0 1-1.7-.1L11 10.4l-1.2 2.4a.9.9 0 0 1-.8.5H5.4Z',
);
export const IdCard = solid(
  'IdCard',
  'M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2ZM8 7.6a2.1 2.1 0 1 0 0 4.2 2.1 2.1 0 0 0 0-4.2ZM4.7 16.4a3.3 3.3 0 0 1 6.6 0ZM13.8 8.6h5.4v1.8h-5.4ZM13.8 13h5.4v1.8h-5.4Z',
);
export const Magnifier = solid(
  'Magnifier',
  'M10.5 2a8.5 8.5 0 1 0 5.1 15.3l4 4a1.2 1.2 0 0 0 1.7-1.7l-4-4A8.5 8.5 0 0 0 10.5 2ZM10.5 6a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9Z',
);
export const Wallet = solid(
  'Wallet',
  'M5 4h12a2 2 0 0 1 2 2v1H6a1 1 0 0 0 0 2h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3ZM17 13.1a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 0 0 0-2.8Z',
);
export const PauseCircle = solid('PauseCircle', `${DISC}M8.4 8h2.4v8H8.4ZM13.2 8h2.4v8h-2.4Z`);
export const NoEntry = solid('NoEntry', `${DISC}M6.8 10.7h10.4v2.6H6.8Z`);
export const Alert = solid(
  'Alert',
  'M10.3 3.4a2 2 0 0 1 3.4 0l8.4 14.3a2 2 0 0 1-1.7 3H3.6a2 2 0 0 1-1.7-3ZM11 9v5h2V9ZM11 15.8v2h2v-2Z',
);

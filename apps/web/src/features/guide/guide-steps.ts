/** What the guide knows about the visitor, for the words it uses. */
export interface GuideContext {
  phone: boolean;
  signedIn: boolean;
  /** Has a shop already. */
  owner: boolean;
  /** There are events near their place, so the guide can show them. */
  events: boolean;
  /** Can post an event here: not in the phone apps (`useCanBuy`). */
  postsEvents: boolean;
}

export interface GuideStep {
  id: string;
  title: string;
  body: string;
  /**
   * What to point at: the first selector with something on screen wins. None on screen (a tablet
   * has no + button) = the bubble sits in the middle and `unpointed` is said instead of `body`.
   */
  targets: string[];
  unpointed?: string;
  /** Point at everything the selector matches, as one box. */
  group?: boolean;
  /** No room round it on phones: a tab fills its place in the bottom bar. */
  snug?: boolean;
  /** Needs the phone's + menu open. */
  menu?: boolean;
}

const at = (name: string) => `[data-guide="${name}"]`;

/**
 * The tour, in the mascot's voice (brand guidelines p. 16): short, happy sentences, one idea at a
 * time, never pushy. Elements are marked with `data-guide` in the shell and on Home.
 */
export function guideSteps({
  phone,
  signedIn,
  owner,
  events,
  postsEvents,
}: GuideContext): GuideStep[] {
  const steps: (GuideStep | false)[] = [
    {
      id: 'location',
      title: 'Start with your place',
      body: 'Tell me where you are. I’ll find the shops close to you.',
      targets: [at('choose-location'), at('location')],
    },
    {
      id: 'offers',
      title: 'Offers near you',
      body: 'Shops around you post their offers here. Tap one to see more.',
      unpointed: 'Pick your place, and offers from shops around you fill this page.',
      targets: [`${at('feed')} article`, at('filters'), at('nav:/?type=offers')],
    },
    {
      id: 'coupons',
      title: 'Scratch and save',
      body: 'Get a coupon, scratch it and show the code at the shop. Your coupons wait for you here.',
      targets: [at('wallet')],
    },
    {
      id: 'events',
      title: events ? 'Events near you' : 'What’s on nearby',
      body: events
        ? 'Here’s what’s on close to you. Open one and tap “I’m going”.'
        : 'Sales, shows and festivals close to you. Tap “I’m going” on the ones you like.',
      // Laptops have the events themselves in the right column; elsewhere they are in the bubble.
      targets: [at('events-near-you'), at('tab:/events'), at('nav:/events')],
      snug: true,
    },
    phone && {
      id: 'plus',
      title: 'The + button',
      body: 'This is where you add your own things. Let’s look inside!',
      targets: [at('plus')],
    },
    {
      id: 'business',
      title: owner ? 'Your shop' : 'Have a shop?',
      body: owner
        ? 'Post your offers and coupons from your dashboard.'
        : 'List it here. Then you can post offers and coupons for people nearby.',
      unpointed: owner
        ? 'Open your account to reach your dashboard. Post your offers and coupons there.'
        : 'Open your profile and tap “List your business”. Then you can post offers and coupons.',
      targets: [at('action:/shop'), at('action:/business')],
      menu: true,
    },
    postsEvents && {
      id: 'post-event',
      title: 'Planning an event?',
      body: 'Post it here. Add the date and photos, and people nearby will see it.',
      unpointed: 'Open Events and tap “Post an event”. People nearby will see it.',
      targets: [at('action:/events/new')],
      menu: true,
    },
    {
      id: 'book',
      title: 'Book or order',
      body: 'Take a token before you go, or get things brought to your door.',
      unpointed: 'Shops near you can take bookings and bring things to your door.',
      targets: [`${at('action:/shops?appointments=true')}, ${at('action:/shops?delivery=true')}`],
      group: true,
      menu: true,
    },
    {
      id: 'profile',
      title: 'Your own corner',
      body: signedIn
        ? 'Your orders, bookings and saved offers are all in here.'
        : 'Log in here to keep your coupons, orders and saved offers together.',
      targets: [at('tab:/profile'), at('account')],
      snug: true,
    },
  ];
  return steps.filter((s) => s !== false);
}

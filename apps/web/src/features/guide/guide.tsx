'use client';

import { Button, cn, IconButton } from '@adsapp/ui';
import { X } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Mascot, MascotHead } from '@/components/mascot';
import { useBrowseLocation } from '@/lib/location';
import { MD, useMediaQuery, XL } from '@/lib/media-query';
import { useCanBuy } from '@/lib/native';
import { useUserSession } from '@/lib/session';
import { useEventFeed } from '@/queries/community';
import { GuideEvents } from './guide-events';
import { type Box, bubblePlace, ringBox } from './guide-layout';
import { type GuideStep, guideSteps } from './guide-steps';
import { guideStore, useGuide } from './guide-store';

/**
 * The mascot's guide: "Need a hand?", then a spotlight on the real buttons one by one, then
 * goodbye. One native <dialog> over the page, so the page behind can't be tapped or tabbed into,
 * and Esc (or Android's back button) closes it.
 */
export function Guide() {
  const { phase } = useGuide();
  const dialog = useRef<HTMLDialogElement>(null);
  const [finished, setFinished] = useState(false);

  // Layout effect: on the way out the dialog must close while it is still on the page, or the
  // focus isn't given back.
  useLayoutEffect(() => {
    const el = dialog.current;
    if (el && !el.open) {
      el.showModal();
      // The browser would focus the first button and ring it, as if "Yes" were already picked.
      (el.querySelector<HTMLElement>('[data-guide-next]') ?? el).focus();
    }
    return () => el?.close();
  }, []);

  // The page keeps still under the spotlight; the guide moves it itself.
  useEffect(() => {
    const root = document.documentElement;
    const before = root.style.overflow;
    root.style.overflow = 'hidden';
    return () => {
      root.style.overflow = before;
    };
  }, []);

  const decline = () => {
    guideStore.finish();
    toast('Need me later? Tap “Show me around” in the menu.');
  };

  return (
    <dialog
      ref={dialog}
      aria-label="Adsapp guide"
      tabIndex={-1}
      onCancel={(e) => {
        e.preventDefault();
        if (phase === 'asking') decline();
        else guideStore.finish();
      }}
      className="text-ink fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-hidden bg-transparent p-0 outline-none backdrop:bg-transparent"
    >
      {phase === 'asking' ? (
        <MascotCard
          title="Need a hand?"
          body="Hi! New here? Let me show you offers, coupons, events and how to post your own."
        >
          <Button size="lg" block onClick={guideStore.start}>
            Yes, show me
          </Button>
          <Button size="lg" block variant="ghost" onClick={decline}>
            No, thanks
          </Button>
        </MascotCard>
      ) : finished ? (
        <MascotCard
          title="You’re all set!"
          body="Happy saving! For another look, tap “Show me around” in the menu."
        >
          <Button size="lg" block autoFocus onClick={guideStore.finish}>
            Start exploring
          </Button>
        </MascotCard>
      ) : (
        <Tour onDone={() => setFinished(true)} />
      )}
    </dialog>
  );
}

/** The mascot standing behind a card, for the question and the goodbye. */
function MascotCard({
  title,
  body,
  children,
}: {
  title: string;
  body: string;
  children: React.ReactNode;
}) {
  const [seen, setSeen] = useState(false);
  return (
    <div className="animate-fade-in flex h-full items-end justify-center bg-[rgb(16_19_34/0.6)] p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:items-center">
      <div className="relative w-full max-w-[400px]">
        {/* It pops up from behind the card once its picture is here. */}
        <div className="absolute inset-x-0 bottom-full -mb-[4.5rem] flex h-[min(17rem,42dvh)] justify-center overflow-hidden">
          <Mascot
            onLoad={() => setSeen(true)}
            className={cn(
              'h-full transition-transform duration-500 ease-[cubic-bezier(0.2,0.9,0.3,1)]',
              seen ? 'translate-y-0' : 'translate-y-full',
            )}
          />
        </div>
        <div className="bg-surface shadow-pop relative flex flex-col gap-5 dark:ring-1 dark:ring-white/15 rounded-[20px] p-5 text-center">
          <div className="flex flex-col gap-1.5">
            <h2 className="text-2xl font-extrabold">{title}</h2>
            <p className="text-muted text-base text-pretty">{body}</p>
          </div>
          <div className="flex flex-col gap-1">{children}</div>
        </div>
      </div>
    </div>
  );
}

/** How many events the bubble has room for. */
const EVENTS_SHOWN = 2;

function Tour({ onDone }: { onDone: () => void }) {
  const phone = !useMediaQuery(MD);
  /** The right column, with its own "Events near you" (app-shell.tsx). */
  const threeColumns = useMediaQuery(XL);
  const { user } = useUserSession();
  const postsEvents = useCanBuy();
  // Asked for as the tour starts, so they are here by the events step. The same list as that column.
  const { location, radiusKm } = useBrowseLocation();
  const feed = useEventFeed(location, radiusKm, 'distance', '');
  const events = location ? (feed.data?.pages[0]?.items ?? []).slice(0, EVENTS_SHOWN) : [];
  const steps = guideSteps({
    phone,
    signedIn: !!user,
    owner: user?.role === 'owner',
    events: events.length > 0,
    postsEvents,
  });
  const [index, setIndex] = useState(0);
  // Turning the phone sideways can take the + step away.
  const n = Math.min(index, steps.length - 1);
  const step = steps[n]!;
  const last = n === steps.length - 1;
  const bubble = useRef<HTMLDivElement>(null);
  const view = useSpotlight(step, bubble);

  const menu = phone && !!step.menu;
  useEffect(() => guideStore.setMenu(menu), [menu]);
  useEffect(() => () => guideStore.setMenu(false), []);

  const next = () => {
    if (!last) return setIndex(n + 1);
    window.scrollTo({ top: 0 });
    onDone();
  };
  const box = view?.box;

  return (
    <>
      {/* The dark is this box's huge shadow, so the box itself is the hole. Tapping it goes on too. */}
      <div
        aria-hidden
        onClick={next}
        className={cn(
          'fixed cursor-pointer shadow-[0_0_0_200vmax_rgb(16_19_34/0.65)]',
          box && 'ring-2 ring-white ring-inset',
          view?.moving &&
            'transition-[left,top,width,height,border-radius] duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)]',
        )}
        style={
          box
            ? { left: box.left, top: box.top, width: box.width, height: box.height, borderRadius: box.radius }
            : { left: '50%', top: '50%', width: 0, height: 0 }
        }
      />
      <div
        ref={bubble}
        className={cn(
          'fixed top-0 left-0 flex w-[calc(100%-1.5rem)] max-w-[400px] items-end gap-2',
          view?.moving && 'transition-transform duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)]',
        )}
        style={
          view
            ? { transform: `translate(${view.at.x}px, ${view.at.y}px)` }
            : { opacity: 0 } // not `visibility`: Next must be able to take the focus already
        }
      >
        <MascotHead className="shadow-pop size-16 sm:size-20" />
        {/* Square at the mascot's side, as in the brand guidelines. */}
        <div className="bg-surface shadow-pop relative flex min-w-0 dark:ring-1 dark:ring-white/15 flex-1 flex-col gap-3 rounded-[18px] rounded-bl-[4px] p-4">
          <div role="status">
            <div key={step.id} className="animate-fade-in flex flex-col gap-1">
              <h2 className="pr-8 text-base font-bold">{step.title}</h2>
              <p className="text-muted text-sm text-pretty">
                {view && !box ? (step.unpointed ?? step.body) : step.body}
              </p>
            </div>
          </div>
          {step.id === 'events' && location && events.length > 0 && !threeColumns && (
            <GuideEvents events={events} origin={location} />
          )}
          <div className="flex items-center gap-1">
            <span className="text-muted mr-auto text-xs">
              {n + 1} of {steps.length}
            </span>
            {n > 0 && (
              <Button size="sm" variant="ghost" onClick={() => setIndex(n - 1)}>
                Back
              </Button>
            )}
            {/* The same button on every step, so Enter keeps going. */}
            <Button size="sm" autoFocus data-guide-next onClick={next}>
              {last ? 'Done' : 'Next'}
            </Button>
          </div>
          <IconButton
            label="Close the guide"
            tone="plain"
            size="sm"
            className="absolute top-1.5 right-1.5"
            onClick={guideStore.finish}
          >
            <X className="size-4" aria-hidden />
          </IconButton>
        </div>
      </div>
    </>
  );
}

interface View {
  box: Box | null;
  at: { x: number; y: number };
  /** Glide to the place; false for the first one, which just appears there. */
  moving: boolean;
}

/** Bars slide back and the + menu rises for a moment after each step: keep measuring this long. */
const SETTLE_MS = 900;
/** Clear of the top bars when the page is scrolled to a post. */
const TOP_BAR = { phone: 80, wide: 116 };

function onScreen(selector: string, group?: boolean): HTMLElement[] {
  const found = [...document.querySelectorAll<HTMLElement>(selector)].filter(
    (el) => el.getClientRects().length > 0,
  );
  return group ? found : found.slice(0, 1);
}

/** What is in the page itself can be further down, so the page goes to it; bars and menus are there at the top. */
function bringIntoView(els: HTMLElement[]) {
  window.scrollTo({ top: 0 });
  const el = els[0];
  if (!el) return;
  const rects = els.map((e) => e.getBoundingClientRect());
  const top = Math.min(...rects.map((r) => r.top));
  const bottom = Math.max(...rects.map((r) => r.bottom));

  if (el.closest('main')) {
    const bar = window.matchMedia(MD).matches ? TOP_BAR.wide : TOP_BAR.phone;
    if (bottom > window.innerHeight * 0.6) window.scrollTo({ top: Math.max(0, top - bar) });
    return;
  }
  // A laptop's side column scrolls by itself, and "Show me around" is at its very end: what we point
  // at can be above what shows of it, or below. Only that column moves, never the page.
  const column = el.closest('.overflow-y-auto');
  if (!column) return;
  const shown = column.getBoundingClientRect();
  if (top >= shown.top && bottom <= Math.min(shown.bottom, window.innerHeight)) return;
  column.scrollTop += top - shown.top - Math.max(12, (shown.height - (bottom - top)) / 2);
}

/** Follows the step's target on screen, and finds the bubble's place next to it. */
function useSpotlight(step: GuideStep, bubble: React.RefObject<HTMLDivElement | null>) {
  const [view, setView] = useState<View | null>(null);
  const { targets, group, snug } = step;
  const key = `${step.id}|${targets.join('|')}`;

  useEffect(() => {
    let frame = 0;
    let until = 0;
    let seen: HTMLElement | null | undefined = null;

    const read = () => {
      const els = targets.map((t) => onScreen(t, group)).find((found) => found.length > 0) ?? [];
      // A new step, or its post has just loaded.
      if (els[0] !== seen) {
        seen = els[0];
        bringIntoView(els);
      }
      const screen = { width: window.innerWidth, height: window.innerHeight };
      const radius = els.length === 1 ? parseFloat(getComputedStyle(els[0]!).borderTopLeftRadius) : 10;
      const size = { width: bubble.current?.offsetWidth ?? 0, height: bubble.current?.offsetHeight ?? 0 };
      const box = ringBox(
        els.map((el) => el.getBoundingClientRect()),
        Math.min(radius || 8, 999),
        screen,
        size.height,
        snug && screen.width < 768 ? 0 : undefined,
      );
      const at = bubblePlace(box, size, screen);
      setView((was) =>
        was && JSON.stringify([was.box, was.at]) === JSON.stringify([box, at])
          ? was
          : { box, at, moving: was !== null },
      );
      frame = performance.now() < until ? requestAnimationFrame(read) : 0;
    };
    const measure = () => {
      until = performance.now() + SETTLE_MS;
      if (!frame) frame = requestAnimationFrame(read);
    };

    measure();
    const resized = new ResizeObserver(measure);
    resized.observe(document.body);
    if (bubble.current) resized.observe(bubble.current);
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      resized.disconnect();
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure);
    };
    // `key` stands for the targets: the steps are made again on every render.
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  return view;
}

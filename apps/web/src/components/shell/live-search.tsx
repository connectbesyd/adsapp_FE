'use client';

import { type Category, type FeedItem, type ShopCard, imageSrcSet } from '@adsapp/shared';
import { Avatar, cn, Spinner } from '@adsapp/ui';
import { Clock3, Mic, Search, X } from 'lucide-react';
import { usePathname, useRouter } from 'next/navigation';
import {
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useEffectEvent,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { CategoryIcon } from '@/components/category-icon';
import { distance, haversine } from '@/lib/format';
import { useBrowseLocation } from '@/lib/location';
import { readRecentSearches, saveRecentSearch } from '@/lib/recent-searches';
import { useCategories, useFeed, useShopList } from '@/queries/browse';

/** The API needs 2–60 characters. */
const MIN = 2;
const MAX = 60;
const PER_GROUP = 4;
const ALL = {
  type: 'all' as const,
  category: null,
  openNow: false,
  appointments: false,
  delivery: false,
  discountType: null,
  sort: 'popular' as const,
};

function useDebounced<T>(value: T, ms: number): T {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

/** One row of the drop-down: go somewhere, or fill the box with a recent search. */
type Option =
  | { kind: 'go'; key: string; href: string; node: ReactNode }
  | { kind: 'fill'; key: string; term: string; node: ReactNode };

export interface LiveSearchProps {
  className?: string;
  autoFocus?: boolean;
  /** Start with this text (the /search page passes its `q`). */
  defaultValue?: string;
  /** `onCanvas`: on the grey page, so it gets a white fill (no border, 16 Dec 2026). */
  tone?: 'onSurface' | 'onCanvas';
  /** Rounded-pill box (phones) instead of the 12 px control radius. */
  pill?: boolean;
  /** Told when the drop-down opens or closes (the phone bar stays put while it's open). */
  onOpenChange?: (open: boolean) => void;
  /**
   * The phone home look (17 Dec 2026): a soft rounded box, "Try 'Bakery'" hints cycling
   * through the categories, and a mic for voice search where the browser has one.
   */
  hints?: boolean;
}

/**
 * Search shops, offers and items (U-07) without leaving the page: matches
 * show in a drop-down while typing (categories, shops, offers), recent
 * searches before that. Enter or "See all results" opens /search for the
 * full lists.
 */
export function LiveSearch({
  className,
  autoFocus,
  defaultValue = '',
  tone = 'onSurface',
  pill,
  onOpenChange,
  hints,
}: LiveSearchProps) {
  const router = useRouter();
  const pathname = usePathname();
  const listId = useId();
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState(defaultValue);
  const [open, setOpenState] = useState(false);
  const [active, setActive] = useState(-1);
  const [recent, setRecent] = useState<string[]>([]);

  const typed = q.trim();
  const term = useDebounced(typed.slice(0, MAX), 300);
  const searching = open && term.length >= MIN;
  const { location, radiusKm } = useBrowseLocation();
  const offers = useFeed(searching ? location : null, radiusKm, ALL, term);
  const shops = useShopList(searching ? location : null, radiusKm, {}, term);
  const categories = useCategories();
  const hint = useRotatingHint(hints ? categories.data : undefined);

  const setOpen = (v: boolean) => {
    setOpenState(v);
    setActive(-1);
    onOpenChange?.(v);
    if (v) setRecent(readRecentSearches());
  };
  const voice = useVoiceSearch(hints ?? false, (text) => {
    setQ(text.slice(0, MAX));
    if (!open) setOpen(true);
    input.current?.focus();
  });

  // Close on a tap outside, and when the page changes.
  const close = useEffectEvent(() => {
    setOpen(false);
    input.current?.blur();
  });
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) close();
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [open]);
  const lastPath = useRef(pathname);
  useEffect(() => {
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;
    close();
  }, [pathname]);

  function go(href: string) {
    saveRecentSearch(term || typed);
    setOpen(false);
    input.current?.blur();
    router.push(href);
  }

  const seeAll = `/search?q=${encodeURIComponent(typed.slice(0, MAX))}`;
  const options = buildOptions({
    typed,
    term,
    recent,
    origin: location,
    categories: categories.data ?? [],
    shops: shops.data?.pages[0]?.items ?? [],
    offers: offers.data?.pages[0]?.items ?? [],
    seeAll,
  });
  const loading = searching && (offers.isPending || shops.isPending);
  const failed = searching && offers.isError && shops.isError;

  function choose(o: Option) {
    if (o.kind === 'go') return go(o.href);
    setQ(o.term);
    setActive(-1);
    input.current?.focus();
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) return setOpen(true);
      if (options.length === 0) return;
      // -1 = back in the box; wraps round at both ends.
      const n = options.length;
      const step = e.key === 'ArrowDown' ? 1 : -1;
      setActive((i) => (i + step < -1 ? n - 1 : i + step >= n ? -1 : i + step));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const o = active >= 0 ? options[active] : undefined;
      if (o) choose(o);
      else if (typed.length >= MIN) go(seeAll);
    } else if (e.key === 'Escape') {
      if (open) {
        e.preventDefault();
        setOpen(false);
      }
    }
  }

  const activeId = active >= 0 && options[active] ? `${listId}-${active}` : undefined;
  const groups = groupOf(options);

  return (
    <div ref={box} role="search" className={cn('relative', className)}>
      <label className="relative block">
        <span className="sr-only">Search shops, offers or items</span>
        <Search
          className="text-muted pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2"
          aria-hidden
        />
        <input
          ref={input}
          type="search"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={activeId}
          autoComplete="off"
          enterKeyHint="search"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setActive(-1);
            if (!open) setOpen(true);
          }}
          onFocus={() => !open && setOpen(true)}
          onClick={() => !open && setOpen(true)}
          onKeyDown={onKeyDown}
          maxLength={MAX}
          autoFocus={autoFocus}
          placeholder={hint ? `Try '${hint}'` : 'Search shops, offers or items'}
          className={cn(
            'placeholder:text-muted focus:bg-surface w-full pl-12 text-base',
            hints ? 'h-11 rounded-[12px]' : 'h-11',
            hints && voice.supported ? 'pr-[4.25rem]' : 'pr-10',
            'focus:ring-2 focus:outline-none md:text-sm [&::-webkit-search-cancel-button]:hidden',
            !hints && (pill ? 'rounded-full' : 'rounded-control'),
            tone === 'onCanvas'
              ? 'bg-surface focus:ring-primary/50 border-0'
              : // White with a thin border on the white bars, no grey fill (18 Dec 2026); the blue
                // ring shows it while typing.
                'bg-surface border-line focus:ring-primary/50 border',
          )}
        />
        {q && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              setQ('');
              input.current?.focus();
            }}
            className={cn(
              'text-muted hover:bg-subtle absolute top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-full',
              hints && voice.supported ? 'right-[3.25rem]' : 'right-2',
            )}
          >
            <X className="size-4" />
          </button>
        )}
        {hints && voice.supported && (
          <span className="absolute inset-y-0 right-1 flex items-center">
            <span className="bg-line h-5 w-px" aria-hidden />
            <button
              type="button"
              aria-label={voice.listening ? 'Stop voice search' : 'Search by voice'}
              aria-pressed={voice.listening}
              onClick={voice.toggle}
              className={cn(
                'ml-1 flex size-9 items-center justify-center rounded-full transition-colors',
                voice.listening ? 'bg-primary text-white' : 'text-primary hover:bg-subtle',
              )}
            >
              <Mic className={cn('size-5', voice.listening && 'animate-pulse')} aria-hidden />
            </button>
          </span>
        )}
      </label>

      {open && (
        <div className="border-line bg-surface text-ink shadow-pop absolute inset-x-0 top-[calc(100%+6px)] z-50 max-h-[min(70dvh,480px)] overflow-y-auto overscroll-contain rounded-[14px] border p-1.5">
          <ul id={listId} role="listbox" aria-label="Search suggestions" className="flex flex-col">
            {groups.map(({ title, items }) => (
              <li key={title} role="presentation" className="flex flex-col">
                {title && (
                  <p className="text-muted px-2.5 pt-2 pb-1 text-xs font-semibold tracking-wide uppercase">
                    {title}
                  </p>
                )}
                <ul role="presentation" className="flex flex-col">
                  {items.map(({ option, index }) => (
                    <li
                      key={option.key}
                      id={`${listId}-${index}`}
                      role="option"
                      aria-selected={index === active}
                      onPointerDown={(e) => e.preventDefault()}
                      onPointerEnter={() => setActive(index)}
                      onClick={() => choose(option)}
                      className={cn(
                        'rounded-control flex min-h-11 cursor-pointer items-center gap-3 px-2.5 py-1.5',
                        index === active && 'bg-subtle',
                      )}
                    >
                      {option.node}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
          {typed.length < MIN && recent.length === 0 && (
            <Hint>Type a shop, offer or item, like “saree” or “cake”.</Hint>
          )}
          {typed.length >= MIN && !location && (
            <Hint>Choose your location at the top to search nearby.</Hint>
          )}
          {loading && (
            <div className="text-muted flex items-center gap-2 px-2.5 py-3 text-sm">
              <Spinner className="size-4" /> Searching nearby…
            </div>
          )}
          {failed && <Hint>Couldn’t search right now. Check your connection and try again.</Hint>}
          {searching && !loading && !failed && options.length === 1 && (
            <Hint>No matches nearby for “{term}”. Try another word or a bigger radius.</Hint>
          )}
        </div>
      )}
    </div>
  );
}

function Hint({ children }: { children: ReactNode }) {
  return <p className="text-muted px-2.5 py-3 text-sm">{children}</p>;
}

/** Bold the part of `text` that matches the search. */
function Mark({ text, term }: { text: string; term: string }) {
  const i = term ? text.toLowerCase().indexOf(term.toLowerCase()) : -1;
  if (i < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, i)}
      <strong className="text-ink font-semibold">{text.slice(i, i + term.length)}</strong>
      {text.slice(i + term.length)}
    </>
  );
}

function Row({ lead, title, sub }: { lead: ReactNode; title: ReactNode; sub?: ReactNode }) {
  return (
    <>
      {lead}
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-ink truncate text-sm">{title}</span>
        {sub && <span className="text-muted truncate text-xs">{sub}</span>}
      </span>
    </>
  );
}

const GROUP_TITLES = {
  recent: 'Recent searches',
  category: 'Categories',
  shop: 'Shops',
  offer: 'Offers',
  all: '',
} as const;
type Group = keyof typeof GROUP_TITLES;

function groupOf(options: Option[]) {
  const out: { title: string; items: { option: Option; index: number }[] }[] = [];
  options.forEach((option, index) => {
    const title = GROUP_TITLES[option.key.split(':')[0] as Group];
    const last = out[out.length - 1];
    if (last && last.title === title) last.items.push({ option, index });
    else out.push({ title, items: [{ option, index }] });
  });
  return out;
}

function buildOptions(p: {
  typed: string;
  term: string;
  recent: string[];
  origin: { lat: number; lng: number } | null;
  categories: Category[];
  shops: ShopCard[];
  offers: FeedItem[];
  seeAll: string;
}): Option[] {
  if (p.typed.length < MIN) {
    return p.recent.map((r) => ({
      kind: 'fill',
      key: `recent:${r}`,
      term: r,
      node: <Row lead={<Clock3 className="text-muted size-5 shrink-0" aria-hidden />} title={r} />,
    }));
  }
  const t = p.term.toLowerCase();
  const out: Option[] = [];
  for (const c of p.categories.filter((c) => c.name.toLowerCase().includes(t)).slice(0, 3)) {
    out.push({
      kind: 'go',
      key: `category:${c.slug}`,
      href: `/?category=${encodeURIComponent(c.slug)}`,
      node: (
        <Row
          lead={
            <CategoryIcon
              icon={c.icon}
              slug={c.slug}
              className="size-9 shrink-0"
              iconClassName="size-5"
            />
          }
          title={<Mark text={c.name} term={p.term} />}
          sub="Category"
        />
      ),
    });
  }
  for (const s of p.shops.slice(0, PER_GROUP)) {
    const away = p.origin ? distance(haversine(p.origin, s.location)) : null;
    out.push({
      kind: 'go',
      key: `shop:${s.id}`,
      href: `/s/${s.slug}`,
      node: (
        <Row
          lead={
            <Avatar
              src={s.logo?.sizes.sm}
              srcSet={imageSrcSet(s.logo)}
              name={s.name}
              size="sm"
              className="size-9"
            />
          }
          title={<Mark text={s.name} term={p.term} />}
          sub={[s.category?.name, away].filter(Boolean).join(' · ')}
        />
      ),
    });
  }
  for (const { offer, shop } of p.offers.slice(0, PER_GROUP)) {
    out.push({
      kind: 'go',
      key: `offer:${offer.id}`,
      href: `/s/${shop.slug}/offers/${offer.id}`,
      node: (
        <Row
          lead={
            offer.poster ? (
              // eslint-disable-next-line @next/next/no-img-element -- CDN thumbnail
              <img
                src={offer.poster.sizes.sm}
                alt=""
                className="size-9 shrink-0 rounded-[8px] object-cover"
              />
            ) : (
              <span className="bg-accent-soft text-accent-strong flex size-9 shrink-0 items-center justify-center rounded-[8px] text-[10px] font-bold">
                %
              </span>
            )
          }
          title={<Mark text={offer.title} term={p.term} />}
          sub={`${offer.discountLabel} · ${shop.name}`}
        />
      ),
    });
  }
  if (p.term.length >= MIN) {
    out.push({
      kind: 'go',
      key: `all:${p.term}`,
      href: p.seeAll,
      node: (
        <Row
          lead={<Search className="text-primary size-5 shrink-0" aria-hidden />}
          title={
            <span className="text-primary-ink font-semibold">
              See all results for “{p.typed.slice(0, MAX)}”
            </span>
          }
        />
      ),
    });
  }
  return out;
}

/** Short search hints from the category names ("Grocery & Supermarket" → "Grocery"), one every 3 s. */
function useRotatingHint(categories: Category[] | undefined): string | null {
  const words = (categories ?? [])
    .map((c) => c.name.split(/\s*[&,/]\s*/)[0]!.trim())
    .filter(Boolean);
  const [i, setI] = useState(0);
  const count = words.length;
  useEffect(() => {
    if (count < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = window.setInterval(() => setI((n) => n + 1), 3000);
    return () => window.clearInterval(id);
  }, [count]);
  return count ? words[i % count]! : null;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
}
type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

const noSubscribe = () => () => {};

function speechCtor(): SpeechRecognitionCtor | undefined {
  if (typeof window === 'undefined') return undefined;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}

/** Voice search with the browser's speech recognition; `supported` is false where there is none. */
function useVoiceSearch(enabled: boolean, onText: (text: string) => void) {
  // False on the server and in browsers without speech recognition.
  const available = useSyncExternalStore(
    noSubscribe,
    () => !!speechCtor(),
    () => false,
  );
  const supported = enabled && available;
  const [listening, setListening] = useState(false);
  const rec = useRef<SpeechRecognitionLike | null>(null);
  const deliver = useRef(onText);
  useEffect(() => {
    deliver.current = onText;
  });
  useEffect(() => () => rec.current?.stop(), []);

  function toggle() {
    if (listening) {
      rec.current?.stop();
      return;
    }
    const Ctor = speechCtor();
    if (!Ctor) return;
    const r = new Ctor();
    r.lang = 'en-IN';
    r.interimResults = false;
    r.maxAlternatives = 1;
    r.onresult = (e) => {
      const text = e.results[0]?.[0]?.transcript?.trim();
      if (text) deliver.current(text);
    };
    r.onend = () => setListening(false);
    r.onerror = () => setListening(false);
    rec.current = r;
    setListening(true);
    r.start();
  }

  return { supported, listening, toggle };
}

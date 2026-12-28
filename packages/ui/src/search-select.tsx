'use client';

import { closestTo } from '@adsapp/shared';
import { Check, ChevronDown, Search } from 'lucide-react';
import {
  type KeyboardEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { cn } from './cn';
import { useVoiceSearch, VoiceButton } from './voice';

/*
 * A drop-down list with a search box at the top, each choice with its own icon (owner's design,
 * 21 Dec 2026: categories). The field shows the chosen icon in a small tile and its name; the
 * list opens under it with "Find a …", the chosen row tinted with a tick. `chip` is the same
 * list opened from a filter chip ("All ▾").
 *
 * The list is drawn in a portal with fixed position, so a scrolling chip row or a card with
 * overflow never cuts it off. A misspelled search ("bakry") offers the closest names instead of
 * nothing (27 Dec 2026). On touch screens the search box is not focused on open, so the
 * keyboard doesn't cover the list; a tap on it starts a search.
 */

export interface SearchSelectOption {
  value: string;
  label: string;
  /** Shown in the list row and, for the chosen one, in the field's tile. */
  icon?: ReactNode;
  disabled?: boolean;
}

interface Common {
  options: SearchSelectOption[];
  /** Field text when nothing is chosen. */
  placeholder?: string;
  /** "Find a category". */
  searchPlaceholder?: string;
  /** Hide the search box (short lists). Default: shown from 6 options. */
  searchable?: boolean;
  variant?: 'field' | 'chip';
  className?: string;
  id?: string;
  disabled?: boolean;
  'aria-label'?: string;
  'aria-invalid'?: boolean | 'true' | 'false';
  'aria-describedby'?: string;
  /** Called when the list closes (react-hook-form's onBlur). */
  onBlur?: () => void;
  /** Text on the field or chip instead of the chosen name ("All", "Sort: Nearest"). */
  triggerText?: string;
  /** Chip only: drawn as "on" (dark). Default: something other than '' is chosen. */
  active?: boolean;
}

export type SearchSelectProps = Common &
  (
    | { multiple?: false; value: string; onChange: (value: string) => void; max?: never }
    | {
        multiple: true;
        value: string[];
        onChange: (value: string[]) => void;
        /** Most that can be ticked; the rest go grey once full. */
        max?: number;
      }
  );

const PANEL_GAP = 8;
const PANEL_MAX_H = 340;

export function SearchSelect(props: SearchSelectProps) {
  const {
    options,
    placeholder = 'Choose',
    searchPlaceholder = 'Search',
    variant = 'field',
    className,
    disabled,
    onBlur,
  } = props;
  const uid = useId();
  const id = props.id ?? uid;
  const listId = `${id}-list`;
  const valueId = `${id}-value`;
  const ownLabelId = `${id}-own-label`;
  const searchable = props.searchable ?? options.length >= 6;

  const chosen = props.multiple ? props.value : props.value ? [props.value] : [];
  const chosenOptions = chosen
    .map((v) => options.find((o) => o.value === v))
    .filter((o): o is SearchSelectOption => !!o);
  const full = props.multiple && props.max != null && props.value.length >= props.max;

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const voice = useVoiceSearch(true, (text) => {
    setQuery(text.slice(0, 60));
    setActive(0);
    searchRef.current?.focus();
  });
  const [active, setActive] = useState(0);
  /** Moved with the arrow keys: only then the highlighted row gets its outline. */
  const [keyNav, setKeyNav] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number; width: number; maxH: number } | null>(
    null,
  );
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  /** `close`: nothing has the typed text in its name, these are spelled nearly like it. */
  const { shown, close: onlyClose } = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return { shown: options, close: false };
    const hits = options.filter((o) => o.label.toLowerCase().includes(q));
    if (hits.length > 0) return { shown: hits, close: false };
    const near = closestTo(q, options, (o) => o.label);
    return { shown: near, close: near.length > 0 };
  }, [options, query]);

  const isOff = useCallback(
    (o: SearchSelectOption) => !!o.disabled || (!!full && !chosen.includes(o.value)),
    [full, chosen],
  );

  const place = useCallback(() => {
    const t = triggerRef.current;
    if (!t) return;
    const r = t.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const width = Math.min(Math.max(r.width, 272), vw - 24);
    const left = Math.min(Math.max(12, r.left), vw - width - 12);
    const below = vh - r.bottom - PANEL_GAP - 12;
    const above = r.top - PANEL_GAP - 12;
    // Opens upward only when there's clearly more room above (a field near the bottom).
    if (below < 220 && above > below) {
      const maxH = Math.min(PANEL_MAX_H, above);
      setPos({ top: r.top - PANEL_GAP - maxH, left, width, maxH });
    } else {
      setPos({ top: r.bottom + PANEL_GAP, left, width, maxH: Math.min(PANEL_MAX_H, below) });
    }
  }, []);

  const close = useCallback(
    (focusTrigger: boolean) => {
      setOpen(false);
      setQuery('');
      if (focusTrigger) triggerRef.current?.focus();
      onBlur?.();
    },
    [onBlur],
  );

  function openList() {
    if (disabled) return;
    const first = chosen.length ? options.findIndex((o) => o.value === chosen[0]) : 0;
    setActive(Math.max(0, first));
    setKeyNav(false);
    place();
    setOpen(true);
  }

  // Focus inside the list once it is drawn: the search box with a mouse, the list on touch.
  useLayoutEffect(() => {
    if (!open) return;
    const coarse = window.matchMedia('(pointer: coarse)').matches;
    if (searchable && !coarse) searchRef.current?.focus();
    else listRef.current?.focus();
  }, [open, searchable]);

  // Follow the field while the page scrolls or the window resizes; close on a tap outside.
  useEffect(() => {
    if (!open) return;
    const onMove = (e: Event) => {
      if (e.target instanceof Node && panelRef.current?.contains(e.target)) return;
      place();
    };
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (triggerRef.current?.contains(t) || panelRef.current?.contains(t)) return;
      close(false);
    };
    window.addEventListener('resize', onMove);
    document.addEventListener('scroll', onMove, { capture: true, passive: true });
    document.addEventListener('pointerdown', onDown);
    return () => {
      window.removeEventListener('resize', onMove);
      document.removeEventListener('scroll', onMove, { capture: true });
      document.removeEventListener('pointerdown', onDown);
    };
  }, [open, place, close]);

  // Keep the highlighted row in view.
  useEffect(() => {
    if (!open) return;
    document.getElementById(`${id}-opt-${active}`)?.scrollIntoView({ block: 'nearest' });
  }, [active, open, id]);

  function pick(o: SearchSelectOption) {
    if (isOff(o)) return;
    if (props.multiple) {
      const on = props.value.includes(o.value);
      props.onChange(on ? props.value.filter((v) => v !== o.value) : [...props.value, o.value]);
    } else {
      props.onChange(o.value);
      close(true);
    }
  }

  function move(from: number, step: 1 | -1) {
    if (!shown.length) return;
    let i = from;
    for (let n = 0; n < shown.length; n++) {
      i = (i + step + shown.length) % shown.length;
      if (!isOff(shown[i]!)) return setActive(i);
    }
  }

  function onPanelKey(e: KeyboardEvent) {
    if (e.key.startsWith('Arrow') || e.key === 'Home' || e.key === 'End') setKeyNav(true);
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        move(active, 1);
        break;
      case 'ArrowUp':
        e.preventDefault();
        move(active, -1);
        break;
      case 'Home':
        if (e.target === searchRef.current) return;
        e.preventDefault();
        move(-1, 1);
        break;
      case 'End':
        if (e.target === searchRef.current) return;
        e.preventDefault();
        move(shown.length, -1);
        break;
      case 'Enter': {
        e.preventDefault();
        const o = shown[active];
        if (o) pick(o);
        break;
      }
      case ' ':
        if (e.target === searchRef.current) return;
        e.preventDefault();
        if (shown[active]) pick(shown[active]);
        break;
      case 'Escape':
        e.preventDefault();
        close(true);
        break;
      case 'Tab':
        close(false);
        break;
    }
  }

  const valueText =
    props.triggerText ??
    (chosenOptions.length ? chosenOptions.map((o) => o.label).join(', ') : placeholder);
  const tileIcon = chosenOptions[0]?.icon;
  const invalid = props['aria-invalid'] === true || props['aria-invalid'] === 'true';
  // Named by its label (Field gives it `${id}-label`) or aria-label, then the chosen value.
  const labelledBy = `${props['aria-label'] ? ownLabelId : `${id}-label`} ${valueId}`;
  const portalTarget =
    typeof document === 'undefined'
      ? null
      : ((triggerRef.current?.closest('dialog') as HTMLElement | null) ?? document.body);

  return (
    <>
      {props['aria-label'] && (
        <span id={ownLabelId} hidden>
          {props['aria-label']}
        </span>
      )}
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-labelledby={labelledBy}
        aria-invalid={invalid || undefined}
        aria-describedby={props['aria-describedby']}
        onClick={() => (open ? close(false) : openList())}
        onKeyDown={(e) => {
          if (!open && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
            e.preventDefault();
            openList();
          }
        }}
        className={cn(
          'flex items-center text-left transition-[border-color,box-shadow,background-color] disabled:cursor-not-allowed',
          variant === 'field'
            ? cn(
                'rounded-field border-field bg-surface text-ink hover:border-line-strong/70 focus-visible:border-primary focus-visible:ring-primary/15 disabled:bg-canvas disabled:text-muted h-13 w-full gap-3 border pr-4 text-base focus-visible:ring-4 focus-visible:outline-none disabled:border-transparent',
                tileIcon ? 'pl-2' : 'pl-4',
                open && 'border-primary ring-primary/15 ring-4',
                invalid && 'border-danger ring-danger/10 ring-4',
              )
            : cn(
                'h-9 shrink-0 gap-1.5 rounded-full border px-4 text-sm font-semibold pointer-coarse:h-11',
                (props.active ?? chosen.some((v) => v !== ''))
                  ? 'border-ink bg-ink text-surface'
                  : 'border-field bg-surface text-ink hover:bg-subtle',
              ),
          className,
        )}
      >
        {variant === 'field' && tileIcon && (
          <span
            aria-hidden
            className="bg-canvas flex size-9 shrink-0 items-center justify-center rounded-[10px] [&_svg]:size-[18px]"
          >
            {tileIcon}
          </span>
        )}
        <span
          id={valueId}
          className={cn(
            'min-w-0 truncate',
            // The extra pixel keeps the last letter whole on 125% and 150% screens.
            variant === 'field' ? 'flex-1' : 'pr-px',
            !chosenOptions.length && variant === 'field' && 'text-muted/80',
          )}
        >
          {valueText}
        </span>
        <ChevronDown
          aria-hidden
          className={cn(
            'shrink-0 transition-transform duration-150',
            variant === 'field' ? 'size-5' : 'size-4',
            open && 'rotate-180',
            open && variant === 'field' ? 'text-primary' : variant === 'field' && 'text-muted',
          )}
        />
      </button>

      {open &&
        pos &&
        portalTarget &&
        createPortal(
          <div
            ref={panelRef}
            onKeyDown={onPanelKey}
            style={{ top: pos.top, left: pos.left, width: pos.width, maxHeight: pos.maxH }}
            className="border-line bg-surface shadow-pop fixed z-[60] flex flex-col gap-1 overflow-hidden rounded-2xl border p-2"
          >
            {searchable && (
              // Same look as the feed's search box (22 Dec 2026).
              <label className="bg-surface border-line focus-within:ring-primary/50 relative flex h-10 shrink-0 items-center rounded-[12px] border focus-within:ring-2">
                <Search
                  className="text-muted pointer-events-none absolute left-4 size-5"
                  aria-hidden
                />
                <span className="sr-only">{searchPlaceholder}</span>
                <input
                  ref={searchRef}
                  type="search"
                  role="combobox"
                  aria-expanded
                  aria-controls={listId}
                  aria-autocomplete="list"
                  aria-activedescendant={shown[active] ? `${id}-opt-${active}` : undefined}
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setActive(0);
                  }}
                  placeholder={searchPlaceholder}
                  autoComplete="off"
                  enterKeyHint="done"
                  className={cn(
                    'text-ink placeholder:text-muted h-full w-full bg-transparent pl-12 text-base focus:outline-none md:text-sm [&::-webkit-search-cancel-button]:hidden',
                    voice.supported ? 'pr-1' : 'pr-3',
                  )}
                />
                {voice.supported && <VoiceButton voice={voice} className="mr-1" />}
              </label>
            )}
            <ul
              ref={listRef}
              id={listId}
              role="listbox"
              tabIndex={-1}
              aria-labelledby={props['aria-label'] ? ownLabelId : `${id}-label`}
              aria-multiselectable={props.multiple || undefined}
              aria-activedescendant={shown[active] ? `${id}-opt-${active}` : undefined}
              className="min-h-0 overflow-y-auto overscroll-contain focus:outline-none"
            >
              {onlyClose && (
                <li role="presentation" className="text-muted px-3 pt-1 pb-1.5 text-xs font-semibold">
                  Nothing called “{query.trim()}”. Did you mean:
                </li>
              )}
              {shown.length === 0 ? (
                <li className="text-muted px-3 py-4 text-center text-sm">
                  Nothing called “{query.trim()}”
                </li>
              ) : (
                shown.map((o, i) => {
                  const on = chosen.includes(o.value);
                  const off = isOff(o);
                  return (
                    <li
                      key={o.value}
                      id={`${id}-opt-${i}`}
                      role="option"
                      aria-selected={on}
                      aria-disabled={off || undefined}
                      onPointerMove={() => !off && setActive(i)}
                      onClick={() => pick(o)}
                      className={cn(
                        'text-ink flex min-h-11 cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-[15px]',
                        on ? 'bg-primary-soft font-bold' : 'font-medium',
                        !on && i === active && 'bg-subtle',
                        on && i === active && keyNav && 'ring-primary/30 ring-2 ring-inset',
                        off && 'cursor-not-allowed opacity-45',
                      )}
                    >
                      {o.icon && (
                        <span
                          aria-hidden
                          className="flex size-6 shrink-0 items-center justify-center [&_svg]:size-[18px]"
                        >
                          {o.icon}
                        </span>
                      )}
                      <span className="min-w-0 flex-1 truncate">{o.label}</span>
                      {on && (
                        <Check
                          className="text-primary size-[18px] shrink-0"
                          strokeWidth={2.5}
                          aria-hidden
                        />
                      )}
                    </li>
                  );
                })
              )}
            </ul>
          </div>,
          portalTarget,
        )}
    </>
  );
}

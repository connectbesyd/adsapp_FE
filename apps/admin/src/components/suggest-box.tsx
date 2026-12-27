'use client';

import { typosIn } from '@adsapp/shared';
import { cn, panelClass, portalTargetFor, SearchInput, useAnchoredPanel } from '@adsapp/ui';
import { type ComponentProps, Fragment, type KeyboardEvent, type ReactNode, useCallback, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

export interface Suggestion {
  key: string;
  label: string;
  sub?: string | null;
  icon?: ReactNode;
  /** At the right end: "12 shops". */
  aside?: ReactNode;
  /** A small grey heading over the first row of each group ("Did you mean"). */
  group?: string;
}

type Input = Omit<ComponentProps<typeof SearchInput>, 'value' | 'onChange' | 'onClear' | 'ref'>;

/**
 * A search box with suggestions under it while someone types (owner, 27 Dec 2026: every admin
 * search box). Arrow keys and Enter, or a tap, take one; Escape closes the list. What the rows are
 * and what taking one does is up to the page. Drawn in a portal, like the kit's other lists.
 */
export function SuggestBox<T extends Suggestion>({
  value,
  onChange,
  items,
  onPick,
  loading = false,
  empty,
  onEnter,
  onLeave,
  onFocus,
  className,
  ...input
}: Input & {
  value: string;
  onChange: (text: string) => void;
  items: T[];
  onPick: (item: T) => void;
  loading?: boolean;
  /** Shown when there is nothing to suggest; without it the list stays closed then. */
  empty?: string;
  /** Enter with no row marked. */
  onEnter?: () => void;
  /** The box lost focus. */
  onLeave?: () => void;
}) {
  const listId = useId();
  const box = useRef<HTMLDivElement>(null);
  /** Where the list is drawn: in the sheet around the box, else the page. */
  const [host, setHost] = useState<HTMLElement | null>(null);
  const setBox = useCallback((el: HTMLDivElement | null) => {
    box.current = el;
    setHost(portalTargetFor(el));
  }, []);
  const field = useRef<HTMLInputElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [wanted, setWanted] = useState(false);
  const [marked, setMarked] = useState<string | null>(null);
  const close = useCallback(() => {
    setWanted(false);
    setMarked(null);
  }, []);

  const open = wanted && (items.length > 0 || loading || !!empty);
  const { pos } = useAnchoredPanel({ open, triggerRef: box, panelRef: panel, onOutside: close });
  const at = items.findIndex((i) => i.key === marked);
  const optionId = (i: number) => `${listId}-${i}`;

  function mark(i: number) {
    setMarked(items[i]!.key);
    document.getElementById(optionId(i))?.scrollIntoView({ block: 'nearest' });
  }

  function pick(item: T) {
    close();
    onPick(item);
  }

  function onKeyDown(e: KeyboardEvent) {
    if (e.nativeEvent.isComposing) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) setWanted(true);
      else if (items.length > 0) {
        const step = e.key === 'ArrowDown' ? 1 : -1;
        mark(at < 0 ? (step === 1 ? 0 : items.length - 1) : (at + step + items.length) % items.length);
      }
    } else if (e.key === 'Enter') {
      // Inside a form (Give a package) Enter would send it.
      e.preventDefault();
      if (open && at >= 0) pick(items[at]!);
      else {
        close();
        onEnter?.();
      }
    } else if (e.key === 'Escape' && open) {
      // Also keeps the browser from emptying the box, and a sheet around it open.
      e.preventDefault();
      e.stopPropagation();
      close();
    }
  }

  return (
    <div ref={setBox} className={cn('w-full', className)}>
      <SearchInput
        autoComplete="off"
        {...input}
        ref={field}
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={open && at >= 0 ? optionId(at) : undefined}
        value={value}
        onChange={(e) => {
          setWanted(true);
          setMarked(null);
          onChange(e.target.value);
        }}
        onClear={() => {
          onChange('');
          field.current?.focus();
        }}
        onFocus={(e) => {
          setWanted(true);
          onFocus?.(e);
        }}
        onClick={() => setWanted(true)}
        onBlur={() => {
          close();
          onLeave?.();
        }}
        onKeyDown={onKeyDown}
      />
      {pos &&
        host &&
        createPortal(
          <div ref={panel} style={{ top: pos.top, left: pos.left, width: pos.width, maxHeight: pos.maxH }} className={cn(panelClass, 'p-2')}>
            <p role="status" className="sr-only">
              {loading ? 'Searching' : items.length === 0 ? '' : `${items.length} ${items.length === 1 ? 'suggestion' : 'suggestions'}`}
            </p>
            <ul id={listId} role="listbox" aria-label="Suggestions" className="min-h-0 overflow-y-auto overscroll-contain">
              {items.map((item, i) => (
                <Fragment key={item.key}>
                  {item.group && item.group !== items[i - 1]?.group && (
                    <li role="presentation" className="text-muted px-3 pt-2 pb-1 text-xs font-semibold">
                      {item.group}
                    </li>
                  )}
                  <li
                    id={optionId(i)}
                    role="option"
                    aria-selected={i === at}
                    // Keeps the focus in the box, so its blur doesn't close the list before the click.
                    onPointerDown={(e) => e.preventDefault()}
                    onMouseDown={(e) => e.preventDefault()}
                    onPointerMove={() => i !== at && setMarked(item.key)}
                    onClick={() => pick(item)}
                    className={cn('flex min-h-11 cursor-pointer items-center gap-3 rounded-xl px-3 py-2', i === at && 'bg-subtle')}
                  >
                    {item.icon}
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-[15px] leading-5 font-medium">{item.label}</span>
                      {item.sub && <span className="text-muted truncate text-xs leading-4">{item.sub}</span>}
                    </span>
                    {item.aside && <span className="text-muted shrink-0 text-xs tabular-nums">{item.aside}</span>}
                  </li>
                </Fragment>
              ))}
              {items.length === 0 && (
                <li role="presentation" className="text-muted flex min-h-11 items-center px-3 text-sm">
                  {loading ? 'Searching…' : empty}
                </li>
              )}
            </ul>
          </div>,
          host,
        )}
    </div>
  );
}

const MAX_ROWS = 6;

/**
 * The first rows of a page's own list, as suggestions: no second request. `fresh` = the list is
 * already the one for `text`; until then only rows that fit the new text are offered.
 */
export function suggestRows<T>(rows: T[], text: string, fresh: boolean, nameOf: (row: T) => string): T[] {
  if (!text.trim()) return [];
  return (fresh ? rows : rows.filter((r) => typosIn(text, nameOf(r)) === 0)).slice(0, MAX_ROWS);
}

/** Over a list that has no exact match for the search, so the API sent the closest names. */
export function ClosestNote({ q }: { q: string | null }) {
  if (!q) return null;
  return (
    <p role="status" className="text-muted px-1 text-sm">
      No exact match for <strong className="text-ink font-semibold">“{q}”</strong>. Showing the closest names.
    </p>
  );
}

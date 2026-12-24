'use client';

import { type RefObject, useCallback, useEffect, useState } from 'react';

const GAP = 8;

export interface PanelPos {
  top: number;
  left: number;
  width: number;
  maxH: number;
}

/**
 * Places a drop-down panel (drawn in a portal with fixed position) under its field, or above it
 * when there is clearly more room there; follows the field on scroll / resize and closes on a
 * tap outside. Same rules as SearchSelect's list.
 */
export function useAnchoredPanel({
  open,
  triggerRef,
  panelRef,
  onOutside,
  minWidth = 272,
  maxWidth,
  maxHeight = 360,
  /** Height the panel needs before it would rather open upward. */
  needs = 240,
}: {
  open: boolean;
  triggerRef: RefObject<HTMLElement | null>;
  panelRef: RefObject<HTMLElement | null>;
  onOutside: () => void;
  minWidth?: number;
  maxWidth?: number;
  maxHeight?: number;
  needs?: number;
}) {
  const [pos, setPos] = useState<PanelPos | null>(null);

  const place = useCallback(() => {
    const t = triggerRef.current;
    if (!t) return;
    const r = t.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    let width = Math.min(Math.max(r.width, minWidth), vw - 24);
    if (maxWidth) width = Math.min(width, maxWidth);
    const left = Math.min(Math.max(12, r.left), vw - width - 12);
    const below = vh - r.bottom - GAP - 12;
    const above = r.top - GAP - 12;
    if (below < needs && above > below) {
      const maxH = Math.min(maxHeight, above);
      setPos({ top: r.top - GAP - maxH, left, width, maxH });
    } else {
      setPos({ top: r.bottom + GAP, left, width, maxH: Math.min(maxHeight, below) });
    }
  }, [triggerRef, minWidth, maxWidth, maxHeight, needs]);

  useEffect(() => {
    if (!open) return;
    place();
    const onMove = (e: Event) => {
      if (e.target instanceof Node && panelRef.current?.contains(e.target)) return;
      place();
    };
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (triggerRef.current?.contains(t) || panelRef.current?.contains(t)) return;
      onOutside();
    };
    window.addEventListener('resize', onMove);
    document.addEventListener('scroll', onMove, { capture: true, passive: true });
    document.addEventListener('pointerdown', onDown);
    return () => {
      window.removeEventListener('resize', onMove);
      document.removeEventListener('scroll', onMove, { capture: true });
      document.removeEventListener('pointerdown', onDown);
    };
  }, [open, place, onOutside, panelRef, triggerRef]);

  return { pos: open ? pos : null, place };
}

/** Where a panel goes: inside an open <dialog> (so it stays on top of it), else the body. */
export function portalTargetFor(el: HTMLElement | null): HTMLElement | null {
  if (typeof document === 'undefined') return null;
  return (el?.closest('dialog') as HTMLElement | null) ?? document.body;
}

/** The panel's look, shared by every drop-down of the form kit. */
export const panelClass =
  'border-line bg-surface shadow-pop fixed z-[60] flex flex-col overflow-hidden rounded-2xl border';

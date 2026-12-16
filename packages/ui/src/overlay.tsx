'use client';

import { X } from 'lucide-react';
import { type ReactNode, useEffect, useId, useRef } from 'react';
import { IconButton } from './button';
import { cn } from './cn';

export interface SheetProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  /** dialog = centred on every screen; sheet = bottom sheet on phones, dialog on laptops. */
  variant?: 'sheet' | 'dialog';
  size?: 'sm' | 'md' | 'lg';
  /** Block closing (e.g. while a request is running). */
  dismissible?: boolean;
}

const widths = { sm: 'sm:max-w-sm', md: 'sm:max-w-md', lg: 'sm:max-w-2xl' } as const;

/**
 * Native <dialog>: focus trap, Esc and inert background come from the
 * browser. Bottom sheet on phones, centred dialog from `sm`.
 */
export function Sheet({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  variant = 'sheet',
  size = 'md',
  dismissible = true,
}: SheetProps) {
  const ref = useRef<HTMLDialogElement>(null);
  // Screen readers announce the dialog by its title (and description), not just "dialog".
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onCancel={(e) => {
        e.preventDefault();
        if (dismissible) onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current && dismissible) onClose();
      }}
      className={cn(
        'm-0 max-h-[92dvh] w-full max-w-none overflow-hidden bg-surface p-0 text-ink backdrop:animate-fade-in',
        variant === 'sheet'
          ? 'mt-auto animate-sheet-up rounded-t-[20px] shadow-sheet sm:m-auto sm:rounded-[16px]'
          : 'm-auto w-[calc(100%-2rem)] animate-fade-in rounded-[16px]',
        widths[size],
      )}
    >
      {open && (
        <div className="flex max-h-[92dvh] flex-col">
          <header className="flex items-start justify-between gap-4 px-5 pt-5 pb-3">
            <div className="flex flex-col gap-1">
              <h2 id={titleId} className="text-xl font-semibold">{title}</h2>
              {description && <p id={descriptionId} className="text-sm text-muted">{description}</p>}
            </div>
            {dismissible && (
              <IconButton label="Close" tone="plain" size="sm" onClick={onClose} className="-mr-2">
                <X className="size-5" />
              </IconButton>
            )}
          </header>
          {/* overscroll-contain: scrolling the sheet to its end doesn't scroll the page behind it.
              Without a footer the body keeps clear of the phone's home bar. */}
          <div
            className={cn(
              'flex-1 overflow-y-auto overscroll-contain px-5',
              footer ? 'pb-5' : 'pb-[max(1.25rem,env(safe-area-inset-bottom))]',
            )}
          >
            {children}
          </div>
          {footer && (
            <footer className="flex gap-3 border-t border-line px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
              {footer}
            </footer>
          )}
        </div>
      )}
    </dialog>
  );
}

/** "Are you sure?" with an optional reason field rendered by the caller. */
export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  body,
  confirmLabel,
  cancelLabel = 'Cancel',
  tone = 'primary',
  loading,
  children,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  body?: ReactNode;
  confirmLabel: string;
  /** The dismiss button. Change it when the action itself is "Cancel …" (e.g. "Keep order"). */
  cancelLabel?: string;
  tone?: 'primary' | 'danger';
  loading?: boolean;
  children?: ReactNode;
}) {
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={title}
      description={body}
      variant="dialog"
      size="sm"
      dismissible={!loading}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="h-11 flex-1 rounded-control border border-line font-semibold hover:bg-subtle disabled:opacity-60"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            aria-busy={loading || undefined}
            className={cn(
              'h-11 flex-1 rounded-control font-semibold text-white disabled:opacity-60',
              tone === 'danger' ? 'bg-danger-strong hover:bg-danger-hover' : 'bg-primary hover:bg-primary-hover',
            )}
          >
            {loading ? 'Please wait…' : confirmLabel}
          </button>
        </>
      }
    >
      {children}
    </Sheet>
  );
}

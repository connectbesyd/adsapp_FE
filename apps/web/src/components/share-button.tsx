'use client';

import { Button, cn, IconButton, Sheet } from '@adsapp/ui';
import { Copy, Send } from 'lucide-react';
import { MessageCircle } from '@/components/solid-icons';
import { type ReactNode, useState } from 'react';
import { toast } from 'sonner';
import { env } from '@/lib/env';
import { isNativeApp, nativeShare } from '@/lib/native';

/**
 * Share (U-19): the phone's share sheet where there is one; otherwise
 * WhatsApp and Copy link. Works without login. Shares are not counted:
 * this only hands the link to another app, and sends no event.
 */
export function ShareButton({
  title,
  text,
  path,
  variant = 'icon',
  overlayClassName,
  className,
}: {
  title: string;
  text: string;
  /** Path in this app, e.g. /s/<slug>/offers/<id>. */
  path: string;
  /** overlay: white icon in a dark round button with a label under it (over a video). */
  variant?: 'icon' | 'button' | 'overlay';
  /** Extra classes for the overlay button's circle (e.g. a lighter look beside the video on laptops). */
  overlayClassName?: string;
  /** Extra classes for the 'button' and 'icon' variants (e.g. full width in a grid). */
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const url = `${env.siteUrl}${path}`;

  async function share() {
    if (isNativeApp()) {
      // The OS share sheet; on failure, fall back to WhatsApp and Copy link.
      try {
        await nativeShare({ title, text, url });
        return;
      } catch {
        // Fall through.
      }
    } else if (typeof navigator !== 'undefined' && 'share' in navigator) {
      try {
        await navigator.share({ title, text, url });
        return;
      } catch (e) {
        if ((e as Error).name === 'AbortError') return;
      }
    }
    setOpen(true);
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      toast.success('Link copied');
      setOpen(false);
    } catch {
      toast.error("Couldn't copy. Select the link and copy it.");
    }
  }

  return (
    <>
      {variant === 'overlay' ? (
        <OverlayAction label="Share" onClick={() => void share()} className={overlayClassName}>
          <Send className="size-6" />
        </OverlayAction>
      ) : variant === 'icon' ? (
        <IconButton label="Share" onClick={() => void share()} className={className}>
          <Send className="size-5" />
        </IconButton>
      ) : (
        <Button
          variant="outline"
          className={className}
          leftIcon={<Send className="size-4" />}
          onClick={() => void share()}
        >
          Share
        </Button>
      )}
      <Sheet open={open} onClose={() => setOpen(false)} title="Share" size="sm">
        <div className="flex flex-col gap-3">
          <p className="rounded-control bg-canvas text-muted truncate px-3 py-2.5 text-sm">{url}</p>
          <a
            href={`https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-control inline-flex h-11 items-center justify-center gap-2 bg-[#1f8f4e] font-semibold text-white hover:bg-[#187a42]"
          >
            <MessageCircle className="size-4" aria-hidden /> WhatsApp
          </a>
          <Button
            variant="outline"
            leftIcon={<Copy className="size-4" />}
            onClick={() => void copy()}
          >
            Copy link
          </Button>
        </div>
      </Sheet>
    </>
  );
}

/** A round action button with its label under it, for controls over a video (Shorts style). */
export function OverlayAction({
  label,
  onClick,
  children,
  className,
  pressed,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
  className?: string;
  pressed?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={pressed}
      className="flex flex-col items-center gap-1 text-xs font-semibold"
    >
      <span
        className={cn(
          'flex size-12 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-sm transition-transform active:scale-90',
          className,
        )}
      >
        {children}
      </span>
      <span>{label}</span>
    </button>
  );
}

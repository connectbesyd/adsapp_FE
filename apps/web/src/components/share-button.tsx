'use client';

import { Button, IconButton, Sheet } from '@adsapp/ui';
import { Copy, MessageCircle, Send } from 'lucide-react';
import { useState } from 'react';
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
}: {
  title: string;
  text: string;
  /** Path in this app, e.g. /s/<slug>/offers/<id>. */
  path: string;
  variant?: 'icon' | 'button';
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
      {variant === 'icon' ? (
        <IconButton label="Share" onClick={() => void share()}>
          <Send className="size-5" />
        </IconButton>
      ) : (
        <Button variant="outline" leftIcon={<Send className="size-4" />} onClick={() => void share()}>
          Share
        </Button>
      )}
      <Sheet open={open} onClose={() => setOpen(false)} title="Share" size="sm">
        <div className="flex flex-col gap-3">
          <p className="truncate rounded-control bg-canvas px-3 py-2.5 text-sm text-muted">{url}</p>
          <a
            href={`https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-control bg-[#1f8f4e] font-semibold text-white hover:bg-[#187a42]"
          >
            <MessageCircle className="size-4" aria-hidden /> WhatsApp
          </a>
          <Button variant="outline" leftIcon={<Copy className="size-4" />} onClick={() => void copy()}>
            Copy link
          </Button>
        </div>
      </Sheet>
    </>
  );
}

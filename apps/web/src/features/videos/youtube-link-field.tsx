'use client';

import { type VideoPreview } from '@adsapp/shared';
import { Button, Field, Input } from '@adsapp/ui';
import { ClipboardPaste, Link2 } from 'lucide-react';
import { useRef } from 'react';
import { toast } from 'sonner';

/**
 * "YouTube link" (owner's design, 21 Dec 2026): a link box with a Paste button inside it. The
 * link is checked as soon as it is pasted (or typed and left), so there is no separate Check
 * button; the server decides (POST …/preview: public, embeddable, not already on Adsapp) and its
 * answer shows as the field's error. A good link shows the video's thumbnail and title under it.
 * Used by the shop's "Add a video" sheet and the creator's "Post a video" page.
 */
export function YoutubeLinkField({
  value,
  onChange,
  onCheck,
  checking,
  checked,
  error,
  label = 'YouTube link',
  hint = 'We check the link as soon as you paste it. Works with Shorts, videos and youtu.be links.',
}: {
  value: string;
  /** The text changed: the caller forgets the last check. */
  onChange: (url: string) => void;
  /** Check this link now (the caller runs the preview call). */
  onCheck: (url: string) => void;
  checking: boolean;
  checked: VideoPreview | null;
  error?: string;
  label?: string;
  hint?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const take = (text: string) => {
    const url = text.trim();
    onChange(url);
    if (url) onCheck(url);
  };

  async function paste() {
    try {
      const text = await navigator.clipboard.readText();
      if (!text.trim()) {
        toast.info('Nothing to paste. Copy the link in YouTube first: Share → Copy link.');
        return;
      }
      take(text);
    } catch {
      // Some browsers don't let pages read the clipboard: paste by hand.
      input.current?.focus();
      toast.info('Press and hold in the box, then tap Paste.');
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <Field label={label} required error={error} hint={hint}>
        {(f) => (
          <Input
            {...f}
            ref={input}
            type="url"
            inputMode="url"
            autoComplete="off"
            placeholder="youtube.com/shorts/…"
            icon={<Link2 />}
            status={checking ? 'checking' : checked ? 'done' : undefined}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onPaste={(e) => {
              const text = e.clipboardData.getData('text');
              if (!text) return;
              e.preventDefault();
              take(text);
            }}
            onBlur={() => {
              if (value.trim() && !checked && !checking && !error) onCheck(value.trim());
            }}
            trailing={
              !checking && !checked ? (
                <Button
                  size="sm"
                  variant="soft"
                  leftIcon={<ClipboardPaste className="size-4" />}
                  onClick={() => void paste()}
                  className="-mr-1.5"
                >
                  Paste
                </Button>
              ) : undefined
            }
          />
        )}
      </Field>
      {checked && (
        <div className="bg-subtle flex gap-3 rounded-[12px] p-3">
          {checked.thumbnailUrl && (
            // eslint-disable-next-line @next/next/no-img-element -- YouTube thumbnail
            <img src={checked.thumbnailUrl} alt="" className="aspect-[9/16] w-14 shrink-0 rounded-[8px] object-cover" />
          )}
          <div className="flex min-w-0 flex-col justify-center">
            <p className="line-clamp-2 text-sm font-semibold">{checked.title}</p>
            <p className="text-muted text-sm">{checked.channelHandle ?? checked.channelName}</p>
          </div>
        </div>
      )}
    </div>
  );
}

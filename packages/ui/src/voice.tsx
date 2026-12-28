'use client';

import { Mic } from 'lucide-react';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { cn } from './cn';

/*
 * Voice search with the browser's speech recognition: the feed's mic (17 Dec 2026), on every
 * search box since 22 Dec 2026 so they all look like the feed's.
 */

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

/**
 * False where the site's own Permissions-Policy header blocks the microphone (the admin app):
 * a mic there would do nothing. Browsers that can't tell (no `featurePolicy`) count as allowed.
 */
function micAllowed(): boolean {
  const d = document as unknown as {
    featurePolicy?: { allowsFeature?: (name: string) => boolean };
  };
  return d.featurePolicy?.allowsFeature?.('microphone') ?? true;
}

/**
 * `supported` is false on the server, in browsers without speech recognition, on sites that
 * block the microphone and when not `enabled`.
 */
export function useVoiceSearch(enabled: boolean, onText: (text: string) => void) {
  const available = useSyncExternalStore(
    noSubscribe,
    () => !!speechCtor() && micAllowed(),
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

/** The feed's mic at the right of a search box: a thin divider, then a round blue mic. */
export function VoiceButton({
  voice,
  divider = true,
  className,
}: {
  voice: { listening: boolean; toggle: () => void };
  divider?: boolean;
  className?: string;
}) {
  return (
    <span className={cn('flex shrink-0 items-center', className)}>
      {divider && <span className="bg-line h-5 w-px" aria-hidden />}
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
  );
}

/**
 * Puts spoken text into an input as if typed, so its onChange (or register()) sees it.
 * React tracks the value itself, so it goes through the native setter and an input event.
 */
export function typeInto(el: HTMLInputElement | null, text: string) {
  if (!el) return;
  const max = el.maxLength > 0 ? el.maxLength : undefined;
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
  setter?.call(el, max ? text.slice(0, max) : text);
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.focus();
}

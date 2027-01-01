'use client';

import { type VideoCard } from '@adsapp/shared';
import { Play, Volume2, VolumeX } from 'lucide-react';
import { BadgeCheck, Flag, MapPin, Store } from '@/components/solid-icons';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { OverlayAction, ShareButton } from '@/components/share-button';
import { distance, haversine } from '@/lib/format';

const YT_ORIGIN = 'https://www.youtube-nocookie.com';

/** Send a command to a YouTube embed (enablejsapi=1). */
function yt(frame: HTMLIFrameElement | null, func: string, args: unknown[] = []) {
  frame?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args }), YT_ORIGIN);
}

/**
 * One screen of the Shorts viewer. Only the active one mounts the
 * youtube-nocookie player (muted autoplay, looping, no YouTube controls);
 * taps play and pause it through the embed's postMessage API.
 */
export function Slide({
  index,
  video,
  origin,
  active,
  near,
  auto,
  muted,
  onToggleMute,
  onReport,
}: {
  index: number;
  video: VideoCard;
  origin: { lat: number; lng: number } | null;
  active: boolean;
  /** The active slide or one next to it: load its thumbnail now. */
  near: boolean;
  auto: boolean;
  muted: boolean;
  onToggleMute: () => void;
  onReport: () => void;
}) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [started, setStarted] = useState(false);
  const [paused, setPaused] = useState(false);
  const [progress, setProgress] = useState(0);
  /** The player has started: until then the thumbnail shows instead of YouTube's black loading screen. */
  const [ready, setReady] = useState(false);
  const playing = active && (auto || started);
  const mutedRef = useRef(muted);

  // Leaving the slide resets it; coming back starts again.
  const [wasActive, setWasActive] = useState(active);
  if (wasActive !== active) {
    setWasActive(active);
    if (!active) {
      setStarted(false);
      setPaused(false);
      setProgress(0);
      setReady(false);
    }
  }

  // Sound on/off follows the viewer's choice.
  useEffect(() => {
    mutedRef.current = muted;
    if (playing) yt(frame.current, muted ? 'mute' : 'unMute');
  }, [muted, playing]);

  // Events from the player: ready → apply sound; progress for the bar.
  useEffect(() => {
    if (!playing) return;
    const onMessage = (e: MessageEvent) => {
      if (
        e.origin !== YT_ORIGIN ||
        e.source !== frame.current?.contentWindow ||
        typeof e.data !== 'string'
      )
        return;
      let msg: { event?: string; info?: { currentTime?: number; duration?: number } };
      try {
        msg = JSON.parse(e.data) as typeof msg;
      } catch {
        return;
      }
      if (msg.event === 'onReady' || msg.event === 'initialDelivery') {
        yt(frame.current, mutedRef.current ? 'mute' : 'unMute');
        yt(frame.current, 'playVideo');
      }
      const info = msg.info as
        { currentTime?: number; duration?: number; playerState?: number } | undefined;
      if (info?.playerState === 1 || (info?.currentTime ?? 0) > 0) setReady(true);
      const t = msg.info?.currentTime;
      const d = msg.info?.duration;
      if (typeof t === 'number' && typeof d === 'number' && d > 0) setProgress(Math.min(1, t / d));
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [playing]);

  // If the player never reports back (blocked messages), show it anyway after a moment.
  useEffect(() => {
    if (!playing) return;
    const t = setTimeout(() => setReady(true), 3000);
    return () => clearTimeout(t);
  }, [playing]);

  function onLoad() {
    // Ask the player to send its events here, and set the sound once it can hear us.
    frame.current?.contentWindow?.postMessage(
      JSON.stringify({ event: 'listening', id: video.id, channel: 'widget' }),
      YT_ORIGIN,
    );
    yt(frame.current, mutedRef.current ? 'mute' : 'unMute');
  }

  function tap() {
    if (!playing) return setStarted(true);
    const next = !paused;
    setPaused(next);
    yt(frame.current, next ? 'pauseVideo' : 'playVideo');
  }

  const id = encodeURIComponent(video.youtubeId);
  const src =
    `${YT_ORIGIN}/embed/${id}?autoplay=1&mute=1&playsinline=1&loop=1&playlist=${id}` +
    `&controls=0&rel=0&modestbranding=1&iv_load_policy=3&disablekb=1&fs=0&enablejsapi=1` +
    (typeof window !== 'undefined' ? `&origin=${encodeURIComponent(window.location.origin)}` : '');
  const away = distance(origin ? haversine(origin, video.location) : video.distanceM);

  return (
    <section
      data-index={index}
      aria-label={video.caption || video.title}
      className="flex h-full snap-start snap-always items-center justify-center md:py-2"
    >
      <div className="relative size-full md:aspect-[9/16] md:h-auto md:w-(--short-w)">
        <div className="absolute inset-0 overflow-hidden bg-black md:rounded-[16px]">
          {video.thumbnailUrl && (near || active) && (
            // eslint-disable-next-line @next/next/no-img-element -- YouTube thumbnail
            <img
              src={video.thumbnailUrl}
              alt=""
              className="absolute inset-0 size-full object-cover"
            />
          )}
          {playing && (
            <iframe
              ref={frame}
              src={src}
              title={video.title}
              onLoad={onLoad}
              allow="autoplay; encrypted-media; picture-in-picture"
              className={`pointer-events-none absolute inset-0 size-full transition-opacity duration-300 ${ready ? 'opacity-100' : 'opacity-0'}`}
            />
          )}
          {/* Tap anywhere on the video: play, pause. The player itself takes no taps (no YouTube buttons). */}
          <button
            type="button"
            onClick={tap}
            aria-label={!playing ? `Play ${video.title}` : paused ? 'Play' : 'Pause'}
            className="absolute inset-0 z-10 flex items-center justify-center"
          >
            {(!playing || paused) && (
              <span className="flex size-16 items-center justify-center rounded-full bg-black/55 text-white">
                <Play className="size-7 translate-x-0.5 fill-current" aria-hidden />
              </span>
            )}
          </button>

          <div className="follows-bottom-bar pointer-events-none absolute inset-x-0 bottom-0 z-20 flex flex-col gap-1.5 bg-gradient-to-t from-black/75 via-black/35 to-transparent p-4 pt-16 pr-20 text-white transition-[padding] duration-200 ease-out motion-reduce:transition-none max-md:pb-[calc(1rem+var(--bottom-bar))] md:pr-4">
            <p className="flex items-center gap-1.5 text-sm font-semibold">
              {video.creator ? (
                <Link
                  href={`/creators/${video.creator.id}`}
                  className="pointer-events-auto inline-flex items-center gap-1 hover:underline"
                >
                  {video.creator.name}
                  <BadgeCheck className="size-4 text-sky-300" aria-label="Adsapp creator" />
                </Link>
              ) : (
                <span>{video.channelName}</span>
              )}
            </p>
            <p className="line-clamp-2 text-sm leading-snug">{video.caption || video.title}</p>
            <p className="flex items-center gap-1 text-xs text-white/80">
              <MapPin className="size-3.5 shrink-0" aria-hidden />
              <span className="truncate">
                {video.placeName} · {away}
              </span>
            </p>
            {video.shop && (
              <Link
                href={`/s/${video.shop.slug}`}
                className="pointer-events-auto inline-flex max-w-full items-center gap-1.5 self-start rounded-full bg-white/20 px-3 py-1.5 text-xs font-semibold backdrop-blur-sm hover:bg-white/30"
              >
                <Store className="size-3.5 shrink-0" aria-hidden />
                <span className="truncate">
                  {video.paidPartnership
                    ? `Paid partnership · ${video.shop.name}`
                    : video.shop.name}
                </span>
              </Link>
            )}
          </div>

          <div className="follows-bottom-bar absolute inset-x-0 bottom-0 z-30 h-0.5 bg-white/25 transition-[bottom] duration-200 ease-out motion-reduce:transition-none max-md:bottom-[var(--bottom-bar)]" aria-hidden>
            <div
              className="h-full bg-white transition-[width] duration-300 ease-linear"
              style={{ width: `${progress * 100}%` }}
            />
          </div>
        </div>

        {/* Actions: over the video on phones, beside it on laptops. */}
        <div className="follows-bottom-bar md:text-ink absolute right-2 bottom-[calc(6rem+var(--bottom-bar))] z-30 flex flex-col items-center gap-4 text-white transition-[bottom] duration-200 ease-out motion-reduce:transition-none md:right-auto md:bottom-2 md:left-[calc(100%+12px)]">
          <OverlayAction
            label={muted ? 'Sound' : 'Mute'}
            pressed={!muted}
            onClick={onToggleMute}
            className="md:bg-surface md:text-ink md:backdrop-blur-none"
          >
            {muted ? <VolumeX className="size-6" /> : <Volume2 className="size-6" />}
          </OverlayAction>
          <ShareButton
            variant="overlay"
            overlayClassName="md:bg-surface md:text-ink md:backdrop-blur-none"
            title={video.title}
            text={`${video.caption || video.title} · on Adsapp`}
            path={`/videos/${video.id}`}
          />
          <OverlayAction
            label="Report"
            onClick={onReport}
            className="md:bg-surface md:text-ink md:backdrop-blur-none"
          >
            <Flag className="size-6" />
          </OverlayAction>
        </div>
      </div>
    </section>
  );
}

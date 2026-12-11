'use client';

import { Button, Notice } from '@adsapp/ui';
import { Camera, CameraOff } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

/**
 * Camera QR scanner (S-13). Reads the coupon's QR token and hands it to the
 * caller once; the server decides whether it's valid.
 */
export function QrScanner({ onScan, paused }: { onScan: (text: string) => void; paused: boolean }) {
  const video = useRef<HTMLVideoElement>(null);
  const [on, setOn] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const handler = useRef(onScan);
  useEffect(() => {
    handler.current = onScan;
  }, [onScan]);

  useEffect(() => {
    if (!on || paused) return;
    let stop: (() => void) | undefined;
    let cancelled = false;
    void (async () => {
      try {
        const { BrowserQRCodeReader } = await import('@zxing/browser');
        const reader = new BrowserQRCodeReader(undefined, { delayBetweenScanAttempts: 250 });
        const controls = await reader.decodeFromConstraints(
          { video: { facingMode: 'environment' } },
          video.current!,
          (result) => {
            if (result && !cancelled) {
              cancelled = true;
              controls.stop();
              handler.current(result.getText());
            }
          },
        );
        stop = () => controls.stop();
        if (cancelled) controls.stop();
      } catch (e) {
        setError((e as Error).name === 'NotAllowedError' ? 'Camera access is blocked. Allow it in the browser, or type the code.' : "The camera couldn't start. Type the code instead.");
        setOn(false);
      }
    })();
    return () => {
      cancelled = true;
      stop?.();
    };
  }, [on, paused]);

  return (
    <div className="flex flex-col gap-3">
      <div className="relative aspect-square w-full max-w-sm self-center overflow-hidden rounded-card bg-black">
        <video ref={video} className="size-full object-cover" muted playsInline aria-label="Camera view" />
        {!on && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-white">
            <Camera className="size-10 opacity-80" aria-hidden />
            <Button variant="primary" onClick={() => setOn(true)}>
              Scan QR with camera
            </Button>
          </div>
        )}
        {on && <div className="pointer-events-none absolute inset-[18%] rounded-card border-4 border-white/80" aria-hidden />}
      </div>
      {on && (
        <Button variant="ghost" size="sm" leftIcon={<CameraOff className="size-4" />} onClick={() => setOn(false)} className="self-center">
          Turn camera off
        </Button>
      )}
      {error && <Notice tone="warning">{error}</Notice>}
    </div>
  );
}

'use client';

import { Button } from '@adsapp/ui';
import { Camera, CameraOff, ScanLine } from 'lucide-react';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { nativeScanQr, useIsNativeApp } from '@/lib/native';

type CameraError = 'blocked' | 'failed';

interface ScannerProps {
  onScan: (text: string) => void;
  /** Switches the page to the "Type code" tab. */
  onTypeCode: () => void;
  paused: boolean;
}

const PANEL =
  'rounded-card relative flex min-h-80 w-full flex-col overflow-hidden bg-[#111827] text-white sm:min-h-[22rem]';

/**
 * Camera QR scanner (S-13), in a dark panel (owner's design, 21 Dec 2026). Reads the
 * coupon's QR token and hands it to the caller once; the server decides whether it's valid.
 * Camera blocked or broken: a centred message with "Try again" and "Type code instead".
 * In the app it opens the phone's own scanner; in a browser it streams the camera into a video.
 */
export function QrScanner(props: ScannerProps) {
  return useIsNativeApp() ? <NativeQrScanner {...props} /> : <WebQrScanner {...props} />;
}

function NativeQrScanner({ onScan, onTypeCode, paused }: ScannerProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function scan() {
    setError(null);
    setBusy(true);
    try {
      const text = await nativeScanQr();
      if (text) onScan(text);
    } catch (e) {
      setError((e as Error).message || 'Try again, or type the code.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={PANEL}>
      {error ? (
        <Message
          icon={<CameraOff className="size-6" aria-hidden />}
          title="The scanner couldn't start"
          body={error}
        >
          <Button loading={busy} disabled={paused} onClick={() => void scan()}>
            Try again
          </Button>
          <TypeCodeButton onClick={onTypeCode} />
        </Message>
      ) : (
        <Message
          icon={<ScanLine className="size-6" aria-hidden />}
          title="Scan the customer's QR"
          body="Point the camera at the coupon QR on the customer's phone."
        >
          <Button
            leftIcon={<Camera className="size-4" />}
            loading={busy}
            disabled={paused}
            onClick={() => void scan()}
          >
            Start camera
          </Button>
        </Message>
      )}
    </div>
  );
}

function WebQrScanner({ onScan, onTypeCode, paused }: ScannerProps) {
  const video = useRef<HTMLVideoElement>(null);
  const [on, setOn] = useState(false);
  const [error, setError] = useState<CameraError | null>(null);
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
        setError((e as Error).name === 'NotAllowedError' ? 'blocked' : 'failed');
        setOn(false);
      }
    })();
    return () => {
      cancelled = true;
      stop?.();
    };
  }, [on, paused]);

  function start() {
    setError(null);
    setOn(true);
  }

  return (
    <div className={PANEL}>
      <video
        ref={video}
        className={on ? 'absolute inset-0 size-full object-cover' : 'hidden'}
        muted
        playsInline
        aria-label="Camera view"
      />
      {on ? (
        <>
          <div
            className="rounded-card pointer-events-none absolute top-1/2 left-1/2 aspect-square w-[min(60%,240px)] -translate-x-1/2 -translate-y-1/2 border-4 border-white/80"
            aria-hidden
          />
          <Button
            variant="outline"
            size="sm"
            leftIcon={<CameraOff className="size-4" />}
            onClick={() => setOn(false)}
            className="absolute bottom-4 left-1/2 -translate-x-1/2 border-white/40 bg-black/50 text-white hover:bg-black/70"
          >
            Turn camera off
          </Button>
        </>
      ) : error ? (
        <Message
          icon={<CameraOff className="size-6" aria-hidden />}
          title={error === 'blocked' ? 'Camera is blocked' : "The camera couldn't start"}
          body={
            error === 'blocked'
              ? "Allow the camera from the lock icon in your browser's address bar, then try again."
              : 'Another app may be using it. Try again, or type the code.'
          }
        >
          <Button onClick={start}>Try again</Button>
          <TypeCodeButton onClick={onTypeCode} />
        </Message>
      ) : (
        <Message
          icon={<ScanLine className="size-6" aria-hidden />}
          title="Scan the customer's QR"
          body="Point the camera at the coupon QR on the customer's phone."
        >
          <Button leftIcon={<Camera className="size-4" />} onClick={start}>
            Start camera
          </Button>
        </Message>
      )}
    </div>
  );
}

function TypeCodeButton({ onClick }: { onClick: () => void }) {
  return (
    <Button
      variant="outline"
      onClick={onClick}
      className="border-white/40 bg-transparent text-white hover:bg-white/10"
    >
      Type code instead
    </Button>
  );
}

/** The panel's centred icon, title, text and buttons; wraps cleanly on a narrow phone. */
function Message({
  icon,
  title,
  body,
  children,
}: {
  icon: ReactNode;
  title: string;
  body: string;
  children: ReactNode;
}) {
  return (
    <div
      role="status"
      className="m-auto flex w-full max-w-sm flex-col items-center px-5 py-8 text-center"
    >
      <span className="flex size-16 items-center justify-center rounded-full bg-white/10">
        {icon}
      </span>
      <p className="mt-4 text-lg leading-snug font-semibold text-balance">{title}</p>
      <p className="mt-1.5 text-sm leading-relaxed text-pretty text-white/75">{body}</p>
      <div className="mt-5 flex flex-wrap justify-center gap-3">{children}</div>
    </div>
  );
}

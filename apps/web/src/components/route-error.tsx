'use client';

import { Button, Card, EmptyState } from '@adsapp/ui';
import Link from 'next/link';
import { useEffect } from 'react';
import { reportPageCrash } from '@/lib/report-page-crash';

/**
 * Shared body of the `error.tsx` boundaries (UX P1-10): says so plainly,
 * offers a retry and a way home, and keeps the app's shell around it.
 */
export function RouteError({
  error,
  retry,
  homeHref = '/',
  homeLabel = 'Go home',
  className = 'mx-auto flex min-h-[60dvh] w-full max-w-lg flex-col justify-center px-4 py-10',
}: {
  error: unknown;
  retry: () => void;
  homeHref?: string;
  homeLabel?: string;
  className?: string;
}) {
  useEffect(() => {
    console.error(error);
    reportPageCrash(error);
  }, [error]);
  const digest = error instanceof Error && 'digest' in error ? String((error as Error & { digest?: string }).digest ?? '') : '';
  return (
    <div className={className}>
      <Card>
        <EmptyState
          title="Something went wrong"
          body={`Please try again. If it keeps happening, contact support${digest ? ` and mention code ${digest}` : ''}.`}
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button onClick={() => retry()}>Try again</Button>
              <Link href={homeHref} className="inline-flex h-11 items-center rounded-control px-4 font-semibold text-primary-ink hover:bg-subtle">
                {homeLabel}
              </Link>
            </div>
          }
        />
      </Card>
    </div>
  );
}

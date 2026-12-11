'use client';

import { RouteError } from '@/components/route-error';

/** Unexpected errors in any page outside the app's shells. */
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <main id="main">
      <RouteError error={error} retry={retry} />
    </main>
  );
}

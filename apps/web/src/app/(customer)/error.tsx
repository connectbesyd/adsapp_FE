'use client';

import { RouteError } from '@/components/route-error';

/** A customer page crashed: the error shows inside the app's header and nav (UX P1-10). */
export default function CustomerError({ error, retry }: { error: unknown; retry: () => void }) {
  return <RouteError error={error} retry={retry} className="flex flex-col py-6" />;
}

'use client';

import { RouteError } from '@/components/route-error';

/** A panel page crashed: the error shows inside the admin shell (UX P1-10). */
export default function PanelError({ error, retry }: { error: unknown; retry: () => void }) {
  return <RouteError error={error} retry={retry} homeLabel="Back to the overview" className="flex flex-col py-6" />;
}

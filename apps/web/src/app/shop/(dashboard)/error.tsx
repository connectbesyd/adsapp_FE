'use client';

import { RouteError } from '@/components/route-error';

/** A dashboard page crashed: the error shows inside the dashboard shell (UX P1-10). */
export default function DashboardError({ error, retry }: { error: unknown; retry: () => void }) {
  return <RouteError error={error} retry={retry} homeHref="/shop" homeLabel="Back to the dashboard" className="flex flex-col py-6" />;
}

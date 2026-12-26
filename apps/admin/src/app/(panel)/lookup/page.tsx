'use client';

import { LookupView } from '@/features/people/people-views';
import { lookupStore, useLookupText } from '@/lib/lookup-store';
import { useLookup } from '@/lib/queries';

/** Look-up (A-13). */
export default function LookupPage() {
  const q = useLookupText();
  const r = useLookup(q);
  return <LookupView q={q} onSearch={lookupStore.set} result={r.data ?? null} state={!q ? 'idle' : r.isPending ? 'loading' : r.isError ? 'error' : 'ready'} />;
}

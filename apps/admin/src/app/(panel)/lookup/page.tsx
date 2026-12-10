'use client';

import { useState } from 'react';
import { LookupView } from '@/features/people/people-views';
import { useLookup } from '@/lib/queries';

/** Look-up (A-13). */
export default function LookupPage() {
  const [q, setQ] = useState('');
  const r = useLookup(q);
  return <LookupView q={q} onSearch={setQ} result={r.data ?? null} state={!q ? 'idle' : r.isPending ? 'loading' : r.isError ? 'error' : 'ready'} />;
}

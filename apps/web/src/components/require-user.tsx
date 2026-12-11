'use client';

import { Button, Card, EmptyState, Spinner } from '@adsapp/ui';
import { LogIn } from 'lucide-react';
import Link from 'next/link';
import { type ReactNode } from 'react';
import { useLoginGate } from '@/features/auth/login-gate';
import { useUserSession } from '@/lib/session';

/**
 * Screens that only make sense logged in (wallet, orders, profile…). This is
 * a UX gate; the API refuses these routes without a token anyway.
 */
export function RequireUser({ children, what }: { children: ReactNode; what: string }) {
  const session = useUserSession();
  const { openLogin } = useLoginGate();
  if (session.status === 'unknown') {
    return (
      <div className="flex justify-center py-24">
        <Spinner />
      </div>
    );
  }
  if (session.status === 'anonymous') {
    return (
      <Card>
        <EmptyState
          icon={<LogIn className="size-6" />}
          title={`Log in to see ${what}`}
          body="Browsing never needs a login. Your coupons, orders and follows do."
          action={
            <div className="flex flex-col items-center gap-2">
              <Button onClick={() => openLogin()}>Log in</Button>
              <Link href="/business" className="flex min-h-11 items-center px-2 text-sm font-semibold text-primary-ink hover:underline">
                Own a shop? List it free
              </Link>
            </div>
          }
        />
      </Card>
    );
  }
  return <>{children}</>;
}

/** Loading / error / ready from a query, for views that take a `state` prop. */
export function stateOf(q: { isPending: boolean; isError: boolean }): 'loading' | 'error' | 'ready' {
  return q.isPending ? 'loading' : q.isError ? 'error' : 'ready';
}

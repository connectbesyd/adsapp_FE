import { Card, EmptyState, ErrorState, Skeleton } from '@adsapp/ui';
import { type ReactNode } from 'react';
import { RowsSkeleton } from './data-table';
import { Lock } from './icons';
import { PageHeader } from './page-header';

interface Head {
  title: ReactNode;
  back?: { href: string; label: string };
}

/** A page on its way: its title and grey shapes where the content will be, instead of a spinner. */
export function PageLoading({ title, back, kind = 'cards' }: Head & { kind?: 'cards' | 'rows' | 'detail' }) {
  return (
    <div className="flex flex-col gap-4" aria-busy>
      <PageHeader title={title} back={back} />
      <ContentLoading kind={kind} />
    </div>
  );
}

export function ContentLoading({ kind = 'cards' }: { kind?: 'cards' | 'rows' | 'detail' }) {
  if (kind === 'rows') return <RowsSkeleton />;
  if (kind === 'detail') {
    return (
      <div role="status" className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
        <span className="sr-only">Loading</span>
        <Skeleton className="h-96" />
        <Skeleton className="h-64" />
      </div>
    );
  }
  return (
    <div role="status" className="flex flex-col gap-4">
      <span className="sr-only">Loading</span>
      <Skeleton className="h-44" />
      <Skeleton className="h-44" />
      <Skeleton className="h-44" />
    </div>
  );
}

/** A page this role can't use, opened by its address: the menu doesn't show it. */
export function NotForRole({ title, body }: { title: ReactNode; body: ReactNode }) {
  return (
    <div className="flex flex-col gap-4">
      <PageHeader title={title} />
      <Card>
        <EmptyState icon={<Lock className="size-6" />} title="Not for your role" body={body} />
      </Card>
    </div>
  );
}

/** A page whose data didn't load: its title, what went wrong and a retry. */
export function PageFailed({ title, back, body, onRetry }: Head & { body?: ReactNode; onRetry: () => void }) {
  return (
    <div className="flex flex-col gap-4">
      <PageHeader title={title} back={back} />
      <Card>
        <ErrorState body={body} onRetry={onRetry} />
      </Card>
    </div>
  );
}

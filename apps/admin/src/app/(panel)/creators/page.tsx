'use client';

import { Card, EmptyState, Segmented } from '@adsapp/ui';
import Link from 'next/link';
import { useState } from 'react';
import { Lock } from '@/components/icons';
import { PageHeader } from '@/components/page-header';
import { CreatorApplications } from '@/features/creators/creator-applications';
import { CreatorsList } from '@/features/creators/creators-list';
import { useAdminRole } from '@/lib/session';

/** The creator programme (CR-15, CR-16): applications to review, then approved creators. */
export default function Page() {
  const role = useAdminRole();
  const [view, setView] = useState<'applications' | 'creators'>('applications');
  if (!role) return null;
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Creators"
        subtitle={
          <>
            Review YouTube creators who applied, and manage approved ones. The programme switches are in{' '}
            <Link href="/settings/creators" className="text-primary-ink font-semibold hover:underline">
              Settings
            </Link>
            .
          </>
        }
        below={
          role !== 'support' && (
            <Segmented
              label="Show"
              tone="dark"
              className="sm:self-start"
              value={view}
              onChange={setView}
              options={[
                { value: 'applications', label: 'Applications' },
                { value: 'creators', label: 'Creators' },
              ]}
            />
          )
        }
      />
      {role === 'support' ? (
        <Card>
          <EmptyState
            icon={<Lock className="size-6" />}
            title="Managers and above review creators"
          />
        </Card>
      ) : (
        <>{view === 'applications' ? <CreatorApplications /> : <CreatorsList />}</>
      )}
    </div>
  );
}

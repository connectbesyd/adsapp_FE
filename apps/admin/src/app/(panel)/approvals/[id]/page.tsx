'use client';

import { useParams } from 'next/navigation';
import { PageFailed, PageLoading } from '@/components/page-state';
import { ApprovalView } from '@/features/money/approvals-view';
import { useDecide } from '@/lib/decide';
import { useApproval } from '@/lib/queries';
import { useAdminRole } from '@/lib/session';

const back = { href: '/approvals', label: 'Back to approvals' };

/** One request (A-15): alerts open it. */
export default function ApprovalPage() {
  const { id } = useParams<{ id: string }>();
  const q = useApproval(id);
  const role = useAdminRole()!;
  const decide = useDecide();
  if (q.isPending) return <PageLoading title="Request" back={back} kind="detail" />;
  if (q.isError) return <PageFailed title="Request" back={back} onRetry={() => void q.refetch()} />;
  return <ApprovalView approval={q.data} role={role} onDecide={decide} />;
}

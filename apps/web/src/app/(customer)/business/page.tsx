import { type PlanList } from '@adsapp/shared';
import { type Metadata } from 'next';
import { BusinessView } from '@/features/business/business-view';
import { serverApi } from '@/lib/api';

export const metadata: Metadata = { title: 'List your business' };

/** "List your business" (S-01) with the live plans from GET /plans (admin-editable, A-09). */
export default async function BusinessPage() {
  const plans = await serverApi.get<PlanList>('/plans', { auth: false, init: { next: { revalidate: 300 } } }).catch(() => null);
  return <BusinessView plans={plans} />;
}

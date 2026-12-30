import { Card, EmptyState } from '@adsapp/ui';
import Link from 'next/link';
import { CalendarDays } from '@/components/solid-icons';

/**
 * Instead of the event form in the phone apps (an old link): an event post is paid for, and the
 * apps can't sell it (`useCanBuy`). It must not say where it can be bought.
 */
export function NoPostingInApp() {
  return (
    <Card>
      <EmptyState
        icon={<CalendarDays className="size-6" aria-hidden />}
        title="Posting events isn't available in the app"
        action={
          <Link href="/events/mine" className="text-primary-ink font-semibold hover:underline">
            My events
          </Link>
        }
      />
    </Card>
  );
}

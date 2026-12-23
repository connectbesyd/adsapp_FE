'use client';

import { type MyCreator } from '@adsapp/shared';
import { Badge, Button, Card, ConfirmDialog, EmptyState, KeyValue, Notice } from '@adsapp/ui';
import { Ban, Hourglass, TrendingUp } from 'lucide-react';
import { BadgeCheck, Clapperboard, Coins, MapPin } from '@/components/solid-icons';
import { useState } from 'react';
import { date } from '@/lib/format';

/** What the programme gives, above the apply form (CR-01). */
export function CreatorIntro({ minSubscribers }: { minSubscribers?: number }) {
  const points = [
    { icon: Clapperboard, text: 'Post your YouTube Shorts on Adsapp for people nearby.' },
    {
      icon: Coins,
      text: 'Get a creator code: new users who join with it get coins and you earn points.',
    },
    {
      icon: TrendingUp,
      text: 'More points put your reels higher in the feed, and rank you in your district.',
    },
    {
      icon: MapPin,
      text: 'Shops nearby can ask you for reels (you agree the deal with them directly).',
    },
  ];
  return (
    <Card className="flex flex-col gap-3 p-4 sm:p-5">
      <ul className="flex flex-col gap-2.5">
        {points.map(({ icon: Icon, text }) => (
          <li key={text} className="flex items-start gap-3 text-sm">
            <Icon className="text-primary mt-0.5 size-5 shrink-0" aria-hidden />
            {text}
          </li>
        ))}
      </ul>
      <p className="text-muted text-sm">
        {minSubscribers != null
          ? `You need a YouTube channel with at least ${minSubscribers.toLocaleString('en-IN')} subscribers. `
          : 'You need a YouTube channel with enough subscribers. '}
        The Adsapp team checks each application by hand, usually within a few days.
      </p>
    </Card>
  );
}

/** Pending: what was sent, and the option to withdraw it. */
export function CreatorPending({
  me,
  onWithdraw,
}: {
  me: MyCreator;
  onWithdraw: () => Promise<void>;
}) {
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const a = me.application!;
  return (
    <Card className="flex flex-col gap-4 p-4 sm:p-5">
      <div className="flex items-center gap-3">
        <Hourglass className="text-warning size-6" aria-hidden />
        <div>
          <p className="font-semibold">Application sent</p>
          <p className="text-muted text-sm">
            We'll tell you in your notifications when the team decides.
          </p>
        </div>
        <Badge tone="warning" className="ml-auto">
          Waiting
        </Badge>
      </div>
      <ApplicationFacts me={me} />
      <div>
        <Button variant="outline" onClick={() => setConfirm(true)}>
          Withdraw application
        </Button>
      </div>
      <ConfirmDialog
        open={confirm}
        onClose={() => setConfirm(false)}
        title="Withdraw your application?"
        body={`You can apply again later with ${a.channelHandle}.`}
        confirmLabel="Withdraw"
        tone="danger"
        loading={busy}
        onConfirm={() => {
          setBusy(true);
          void onWithdraw()
            .then(() => setConfirm(false))
            .finally(() => setBusy(false));
        }}
      />
    </Card>
  );
}

function ApplicationFacts({ me }: { me: MyCreator }) {
  const a = me.application!;
  return (
    <dl className="grid gap-2 sm:grid-cols-2">
      <KeyValue label="Channel">{a.channelHandle}</KeyValue>
      <KeyValue label="Subscribers">{a.subscribers.toLocaleString('en-IN')}</KeyValue>
      <KeyValue label="Home">
        {a.home ? `${a.home.name}, ${a.home.district} (${a.home.pincode})` : '—'}
      </KeyValue>
      <KeyValue label="Categories">{a.categories.map((c) => c.name).join(', ')}</KeyValue>
      <KeyValue label="Sent">{date(a.createdAt)}</KeyValue>
    </dl>
  );
}

/** Rejected and still waiting to re-apply; revoked; blocked. Rejected with no wait shows the form instead. */
export function CreatorClosedState({ me }: { me: MyCreator }) {
  if (me.state === 'blocked')
    return (
      <Card>
        <EmptyState
          icon={<Ban className="size-6" aria-hidden />}
          title="You can't join the creator programme"
          body="Adsapp stopped this account from the programme. Contact support if you think this is a mistake."
        />
      </Card>
    );
  if (me.state === 'revoked')
    return (
      <Card>
        <EmptyState
          icon={<Ban className="size-6" aria-hidden />}
          title="Your creator approval was ended"
          body="Your code stopped and your reels left the feed. Contact support to know more."
        />
      </Card>
    );
  return (
    <Notice tone="warning" title="Your application wasn't approved">
      {me.application?.rejectReason ? <>Reason: {me.application.rejectReason}. </> : null}
      {me.reapplyAt ? `You can apply again on ${date(me.reapplyAt)}.` : null}
    </Notice>
  );
}

/** Shown above the form after a rejection whose wait is over. */
export function LastRejection({ me }: { me: MyCreator }) {
  if (me.state !== 'rejected' || !me.application?.rejectReason) return null;
  return (
    <Notice tone="info">Last time: {me.application.rejectReason}. You can apply again now.</Notice>
  );
}

export function CreatorsClosed() {
  return (
    <Card>
      <EmptyState
        icon={<BadgeCheck className="size-6" aria-hidden />}
        title="The creator programme opens soon"
        body="Local YouTube creators will be able to apply here. Check back later."
      />
    </Card>
  );
}

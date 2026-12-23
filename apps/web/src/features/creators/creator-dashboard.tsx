'use client';

import {
  CREATOR_LIMITS,
  type CreatorDashboard,
  type UpdateCreatorProfileInput,
  updateCreatorProfileSchema,
} from '@adsapp/shared';
import {
  Badge,
  Button,
  Card,
  Field,
  Input,
  Notice,
  Segmented,
  Sheet,
  Skeleton,
  Textarea,
} from '@adsapp/ui';
import { Copy, ExternalLink, Pencil, Share2, Trophy } from 'lucide-react';
import { Clapperboard, MapPin, Store, Users } from '@/components/solid-icons';
import Link from 'next/link';
import { type ReactNode, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { toast } from 'sonner';
import { FormError } from '@/components/form-error';
import { applyServerError } from '@/lib/forms';
import { date } from '@/lib/format';
import { CategoryPicker } from './creator-apply-form';
import { CreatorEarnings } from './creator-earnings';

const SERIES = '#3862FD';
/** Shops in the chart, stacked on users. */
const SHOPS_SERIES = '#E5197A';
const GRID = 'var(--color-line)';
const MUTED = 'var(--color-muted)';
const TOOLTIP_STYLE = {
  background: 'var(--color-surface)',
  border: '1px solid var(--color-line)',
  borderRadius: 8,
  color: 'var(--color-ink)',
};
const shortDate = (d: string) =>
  new Date(`${d}T00:00:00+05:30`).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    timeZone: 'Asia/Kolkata',
  });
const n = (v: number) => v.toLocaleString('en-IN');

export type Days = 7 | 30 | 90;

/** The Creator dashboard (CR-03): code and link, points, district rank, sign-ups, chart, reels. */
export function CreatorDashboardView({
  data,
  days,
  onDays,
  onSaveProfile,
}: {
  data: CreatorDashboard;
  days: Days;
  onDays: (d: Days) => void;
  onSaveProfile: (body: UpdateCreatorProfileInput) => Promise<void>;
}) {
  const [editing, setEditing] = useState(false);
  const { profile, code } = data;
  return (
    <div className="flex flex-col gap-4">
      <Card className="flex flex-wrap items-start justify-between gap-3 p-4 sm:p-5">
        <div className="flex min-w-0 flex-col gap-1">
          <p className="flex items-center gap-2 text-base font-semibold">
            {profile.name} <Badge tone="primary">Creator</Badge>
          </p>
          <a
            href={profile.channelUrl}
            target="_blank"
            rel="noreferrer"
            className="text-primary-ink inline-flex items-center gap-1 text-sm font-semibold hover:underline"
          >
            {profile.channelHandle} <ExternalLink className="size-3.5" aria-hidden />
          </a>
          <p className="text-muted text-sm">
            {profile.home ? `${profile.home.name}, ${profile.home.district}` : 'No home pincode'} ·{' '}
            {profile.categories.map((c) => c.name).join(', ')} · Since {date(profile.approvedAt)}
          </p>
          <p className="text-sm">{profile.bio}</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          leftIcon={<Pencil className="size-4" />}
          onClick={() => setEditing(true)}
        >
          Edit
        </Button>
      </Card>

      {code ? (
        <Card className="flex flex-col gap-3 p-4 sm:p-5">
          <p className="text-muted text-sm font-semibold">Your creator code</p>
          <p className="font-mono text-3xl font-bold tracking-wider">{code.code}</p>
          {!code.active && (
            <Notice tone="warning">
              Your code is switched off. New sign-ups can't use it. Contact support to know why.
            </Notice>
          )}
          {code.usersOpen ? (
            <>
              <p className="text-muted text-sm break-all">{code.link}</p>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  leftIcon={<Copy className="size-4" />}
                  onClick={() =>
                    void navigator.clipboard
                      .writeText(code.link)
                      .then(() => toast.success('Link copied'))
                  }
                >
                  Copy link
                </Button>
                {typeof navigator !== 'undefined' && 'share' in navigator && (
                  <Button
                    variant="outline"
                    size="sm"
                    leftIcon={<Share2 className="size-4" />}
                    onClick={() =>
                      void navigator
                        .share({
                          title: 'Join Adsapp',
                          text: `Join Adsapp with my code ${code.code}`,
                          url: code.link,
                        })
                        .catch(() => undefined)
                    }
                  >
                    Share
                  </Button>
                )}
              </div>
              <p className="text-muted text-sm">
                New users who join with your code and verify their phone get coins, and you get a
                point. Shops can type your code when they list their business; they count below too.
              </p>
            </>
          ) : (
            <>
              <div>
                <Button
                  variant="outline"
                  size="sm"
                  leftIcon={<Copy className="size-4" />}
                  onClick={() =>
                    void navigator.clipboard
                      .writeText(code.code)
                      .then(() => toast.success('Code copied'))
                  }
                >
                  Copy code
                </Button>
              </div>
              <Notice tone="info">
                Shops can type your code now when they list their business; they count below. New
                users can join with it once Adsapp opens creator codes.
              </Notice>
            </>
          )}
        </Card>
      ) : (
        <Notice tone="info">Your creator code will show here once it's ready.</Notice>
      )}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Points" value={n(data.points)} />
        <Stat
          label="Rank"
          value={data.rank ? `#${data.rank.position}` : '—'}
          sub={data.rank ? `of ${n(data.rank.of)} in ${data.rank.district}` : 'Set a home pincode'}
          icon={<Trophy className="text-warning size-4" aria-hidden />}
        />
        <Stat
          label="Users joined"
          value={n(data.signups.total)}
          sub={[
            `${n(data.signups.today)} today · ${n(data.signups.last30Days)} in 30 days`,
            data.signups.waiting ? `${n(data.signups.waiting)} waiting for a phone` : null,
          ]}
          icon={<Users className="size-4" style={{ color: SERIES }} aria-hidden />}
        />
        <Stat
          label="Shops joined"
          value={n(data.shops.total)}
          sub={[
            `${n(data.shops.today)} today · ${n(data.shops.last30Days)} in 30 days`,
            `${n(data.shops.live)} live now`,
          ]}
          icon={<Store className="size-4" style={{ color: SHOPS_SERIES }} aria-hidden />}
        />
      </div>

      <CreatorEarnings earnings={data.earnings} />

      <Card className="flex flex-col gap-3 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">Joined with your code, per day</h2>
          <Segmented
            size="sm"
            label="Period"
            value={days}
            onChange={onDays}
            options={[
              { value: 7, label: '7 days' },
              { value: 30, label: '30 days' },
              { value: 90, label: '90 days' },
            ]}
          />
        </div>
        <div
          className="h-44"
          role="img"
          aria-label={`Joined with your code in the last ${days} days: ${data.series.reduce((a, p) => a + p.count, 0)} users, ${data.series.reduce((a, p) => a + p.shops, 0)} shops`}
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.series} margin={{ top: 6, right: 8, bottom: 0, left: 0 }}>
              <CartesianGrid vertical={false} stroke={GRID} />
              <XAxis
                dataKey="date"
                tickFormatter={shortDate}
                tick={{ fill: MUTED, fontSize: 12 }}
                tickLine={false}
                axisLine={{ stroke: GRID }}
                minTickGap={28}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fill: MUTED, fontSize: 12 }}
                tickLine={false}
                axisLine={false}
                width={32}
              />
              <Tooltip
                cursor={{ fill: 'var(--color-subtle)' }}
                contentStyle={TOOLTIP_STYLE}
                labelFormatter={(d) => shortDate(String(d))}
                formatter={(v, name) => [String(v), name === 'shops' ? 'Shops' : 'Users']}
              />
              <Bar dataKey="count" stackId="joined" fill={SERIES} isAnimationActive={false} />
              <Bar
                dataKey="shops"
                stackId="joined"
                fill={SHOPS_SERIES}
                radius={[3, 3, 0, 0]}
                isAnimationActive={false}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="text-muted flex gap-4 text-xs" aria-hidden>
          <span className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm" style={{ background: SERIES }} /> Users
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm" style={{ background: SHOPS_SERIES }} /> Shops
          </span>
        </div>
      </Card>

      <Card className="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
        <div className="flex items-center gap-3">
          <Clapperboard className="text-primary size-6" aria-hidden />
          <div>
            <p className="font-semibold">{n(data.liveReels)} live reels</p>
            <p className="text-muted text-sm">Post Shorts from {profile.channelHandle} only.</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Link
            href="/videos/mine"
            className="rounded-control border-line hover:bg-subtle inline-flex h-11 items-center border px-4 font-semibold"
          >
            My videos
          </Link>
          <Link
            href="/videos/new"
            className="rounded-control bg-primary inline-flex h-11 items-center px-4 font-semibold text-white"
          >
            Post a reel
          </Link>
        </div>
      </Card>

      <Sheet
        open={editing}
        onClose={() => setEditing(false)}
        title="Edit creator profile"
        description="Your channel changes only through support."
        size="sm"
      >
        {editing && (
          <ProfileForm
            data={data}
            onSave={async (body) => {
              await onSaveProfile(body);
              setEditing(false);
              toast.success('Saved');
            }}
          />
        )}
      </Sheet>
    </div>
  );
}

export function CreatorDashboardSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <Skeleton className="h-32" />
      <Skeleton className="h-40" />
      <Skeleton className="h-24" />
    </div>
  );
}

function Stat({
  label,
  value,
  sub,
  icon,
}: {
  label: string;
  value: string;
  /** One line, or several (empty ones skipped). */
  sub?: string | (string | null)[];
  icon?: ReactNode;
}) {
  const lines = (Array.isArray(sub) ? sub : [sub]).filter(Boolean);
  return (
    <Card className="flex flex-col gap-0.5 p-4">
      <p className="text-muted flex items-center gap-1.5 text-sm font-semibold">
        {icon}
        {label}
      </p>
      <p className="text-2xl font-semibold tabular-nums">{value}</p>
      {lines.map((l) => (
        <p key={l} className="text-muted text-xs">
          {l}
        </p>
      ))}
    </Card>
  );
}

interface ProfileValues {
  homePincode: string;
  bio: string;
  categoryIds: string;
}

function ProfileForm({
  data,
  onSave,
}: {
  data: CreatorDashboard;
  onSave: (b: UpdateCreatorProfileInput) => Promise<void>;
}) {
  const [categoryIds, setCategoryIds] = useState(data.profile.categories.map((c) => c.id));
  const form = useForm<ProfileValues>({ mode: 'onBlur', reValidateMode: 'onBlur',
    defaultValues: {
      homePincode: data.profile.home?.pincode ?? '',
      bio: data.profile.bio,
      categoryIds: '',
    },
  });
  const { register, handleSubmit, formState, setError, clearErrors } = form;
  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        // `categoryIds` isn't registered: a stale error on it would block handleSubmit.
        clearErrors();
        void handleSubmit(async (v) => {
          const body = { homePincode: v.homePincode.trim(), bio: v.bio, categoryIds };
          const r = updateCreatorProfileSchema.safeParse(body);
          if (!r.success) {
            for (const i of r.error.issues) {
              const f = String(i.path[0] ?? '') as keyof ProfileValues;
              if (f in v)
                setError(f, {
                  message:
                    f === 'homePincode'
                      ? 'Enter your 6-digit pincode'
                      : f === 'categoryIds'
                        ? 'Pick at least one category'
                        : i.message,
                });
            }
            return;
          }
          try {
            await onSave(body);
          } catch (err) {
            applyServerError(form, err);
          }
        })(e);
      }}
    >
      <FormError errors={formState.errors} />
      <Field label="Home pincode" required error={formState.errors.homePincode?.message}>
        {(p) => <Input icon={<MapPin />} {...p} {...register('homePincode')} inputMode="numeric" maxLength={6} />}
      </Field>
      <CategoryPicker
        value={categoryIds}
        onChange={setCategoryIds}
        error={formState.errors.categoryIds?.message}
      />
      <Field label="About your channel" required error={formState.errors.bio?.message}>
        {(p) => (
          <Textarea {...p} {...register('bio')} rows={4} maxLength={CREATOR_LIMITS.BIO_MAX} />
        )}
      </Field>
      <Button type="submit" loading={formState.isSubmitting}>
        Save
      </Button>
    </form>
  );
}

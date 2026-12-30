'use client';

import type { StaffList, StaffMember } from '@adsapp/shared';
import { Badge, Button, Card, IconButton, cn } from '@adsapp/ui';
import { Check, Copy, KeyRound, Plus, Trash2, TicketCheck } from 'lucide-react';
import { BarChart3, Bike, CalendarClock, CreditCard, Lock, MessageCircle, Store, Tag, Ticket, Users } from '@/components/solid-icons';
import { PackagesLink } from '@/components/web-only';
import type { ReactNode } from 'react';
import { toast } from 'sonner';
import { date } from '@/lib/format';
import { useCanBuy } from '@/lib/native';

/** Avatar colours, in turn down the team list. */
const AVATAR_TONES = ['bg-primary-soft text-primary-ink', 'bg-warning-soft text-warning', 'bg-success-soft text-success'];
const initial = (s: StaffMember) => (s.name?.trim()[0] ?? 'S').toUpperCase();

async function copy(text: string) {
  // navigator.clipboard is missing on plain-http pages, so this can throw.
  try {
    await navigator.clipboard.writeText(text);
    toast.success('Copied');
  } catch {
    toast.error("Couldn't copy. Select the text and copy it.");
  }
}

/** "Staff logins on your plan · 2 of 3 logins used", with a circle per login and per free slot. */
export function StaffPlanHero({ list, planName, onAdd }: { list: StaffList; planName: string | null; onAdd: () => void }) {
  const { max, active } = list.limit;
  const free = Math.max(0, max - active);
  const canBuy = useCanBuy();
  const line =
    max === 0
      ? `${planName ? `${planName} has` : 'Your plan has'} no staff logins.${canBuy ? ' Pick a package with staff to add helpers.' : ''}`
      : free > 0
        ? `${free} free login${free === 1 ? '' : 's'} left${planName ? ` on ${planName}` : ''}. Add a helper so coupons get redeemed even when you're out.`
        : `All ${max} logins are in use. ${canBuy ? 'Remove one, or pick a bigger package for more.' : 'Remove one to add another.'}`;
  return (
    <section
      aria-label="Staff logins on your plan"
      className="rounded-card flex flex-col gap-5 bg-gradient-to-br from-[#2349E0] to-[#5B7CFF] p-5 text-white sm:flex-row sm:items-center sm:p-6"
    >
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="text-xs font-bold tracking-wide text-white/85 uppercase">Staff logins on your plan</p>
        <p className="text-2xl font-extrabold">
          {active} of {max} login{max === 1 ? '' : 's'} used
        </p>
        <p className="text-sm text-white/90">{line}</p>
        {max === 0 && (
          <PackagesLink className="text-primary rounded-control mt-2 inline-flex h-11 items-center self-start bg-white px-4 font-bold">
            See packages
          </PackagesLink>
        )}
      </div>
      {(list.staff.length > 0 || free > 0) && (
        <ul className="flex flex-wrap gap-3">
          {list.staff.map((s) => (
            <li key={s.id} className={cn('flex w-14 flex-col items-center gap-1.5', s.status === 'disabled' && 'opacity-60')}>
              <span aria-hidden className="text-primary flex size-14 items-center justify-center rounded-full bg-white text-xl font-extrabold">
                {initial(s)}
              </span>
              <span className="w-full truncate text-center text-xs font-semibold">{s.name ?? 'Staff'}</span>
            </li>
          ))}
          {Array.from({ length: Math.min(free, 5) }, (_, i) => (
            <li key={`free-${i}`} className="flex w-14 flex-col items-center gap-1.5">
              <button
                type="button"
                onClick={onAdd}
                aria-label="Add staff"
                className="flex size-14 items-center justify-center rounded-full border-2 border-dashed border-white/70 hover:bg-white/10"
              >
                <Plus className="size-6" aria-hidden />
              </button>
              <span className="text-xs font-semibold">Free</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Rule({ icon, tint, children, can }: { icon: ReactNode; tint: string; children: ReactNode; can: boolean }) {
  return (
    <li className="flex items-center gap-3 py-2">
      <span aria-hidden className={cn('flex size-8 shrink-0 items-center justify-center rounded-[10px] bg-surface [&_svg]:size-4', tint)}>
        {icon}
      </span>
      <span className="min-w-0 flex-1 text-sm font-semibold">{children}</span>
      {can ? <Check className="text-success size-4 shrink-0" aria-label="Allowed" /> : <Lock className="text-muted size-4 shrink-0" aria-label="Owner only" />}
    </li>
  );
}

/** What staff can and can't do (STAFF_PERMISSIONS; the API enforces it). */
export function StaffPermissions({ appointments }: { appointments: boolean }) {
  return (
    <Card className="flex flex-col gap-4 p-4 sm:p-6">
      <div className="flex flex-col gap-0.5">
        <h2 className="text-ink text-[17px] font-extrabold">What your staff can do</h2>
        <p className="text-muted text-sm">Same rules for everyone you add. Your money and shop settings stay with you.</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="bg-success-soft rounded-[14px] px-4 py-3">
          <p className="text-success text-sm font-bold">They can</p>
          <ul>
            <Rule can icon={<Tag />} tint="text-warning">Add and edit items</Rule>
            <Rule can icon={<Ticket />} tint="text-accent-strong">Run offers and coupons</Rule>
            <Rule can icon={<Bike />} tint="text-danger">Handle orders</Rule>
            <Rule can icon={<TicketCheck />} tint="text-success">Redeem coupons at the counter</Rule>
            {appointments && <Rule can icon={<CalendarClock />} tint="text-primary-ink">Run the token board</Rule>}
          </ul>
        </div>
        <div className="bg-subtle rounded-[14px] px-4 py-3">
          <p className="text-muted text-sm font-bold">Only you can</p>
          <ul>
            <Rule can={false} icon={<Store />} tint="text-accent-strong">Change the shop profile</Rule>
            <Rule can={false} icon={<CreditCard />} tint="text-primary-ink">Change your plan</Rule>
            <Rule can={false} icon={<Users />} tint="text-ink">Add or remove staff</Rule>
            <Rule can={false} icon={<BarChart3 />} tint="text-success">See insights</Rule>
          </ul>
        </div>
      </div>
    </Card>
  );
}

/** Sends the login ID and the login page by the phone's share sheet, or WhatsApp. Never the password. */
async function shareLogin(s: StaffMember) {
  const url = `${window.location.origin}/shop/login`;
  const text = `Your Adsapp shop login\nLogin ID: ${s.loginId}\nLog in as staff here. Ask me for your temporary password.`;
  if (navigator.share) {
    try {
      await navigator.share({ title: 'Adsapp shop login', text, url });
      return;
    } catch (e) {
      if ((e as Error).name === 'AbortError') return;
    }
  }
  window.open(`https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`, '_blank', 'noopener');
}

export function StaffRow({ s, index, resetting, onReset, onRemove }: { s: StaffMember; index: number; resetting: boolean; onReset: () => void; onRemove: () => void }) {
  const status =
    s.status === 'disabled' ? (
      <Badge tone="neutral">Paused by plan</Badge>
    ) : s.hasLoggedIn ? (
      <Badge tone="success"><span aria-hidden className="bg-success size-1.5 rounded-full" />Logged in</Badge>
    ) : (
      <Badge tone="warning"><span aria-hidden className="bg-warning size-1.5 rounded-full" />Not logged in yet</Badge>
    );
  return (
    <li className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <span aria-hidden className={cn('flex size-11 shrink-0 items-center justify-center rounded-full text-base font-extrabold', AVATAR_TONES[index % AVATAR_TONES.length])}>
          {initial(s)}
        </span>
        <div className="flex min-w-0 flex-col gap-0.5">
          <p className="flex flex-wrap items-center gap-2 font-bold">
            {s.name ?? 'Staff'} {status}
          </p>
          <p className="text-muted flex items-center gap-1 font-mono text-sm">
            <span className="truncate">{s.loginId}</span>
            <IconButton label="Copy login ID" tone="plain" size="sm" onClick={() => void copy(s.loginId)}>
              <Copy className="size-4" />
            </IconButton>
          </p>
          <p className="text-muted text-xs">Added {date(s.addedAt)}</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2 sm:justify-end">
        {!s.hasLoggedIn && s.status === 'active' && (
          <Button size="sm" className="bg-success-soft text-success hover:bg-success-soft-hover" leftIcon={<MessageCircle className="size-4" />} onClick={() => void shareLogin(s)}>
            Share login
          </Button>
        )}
        <Button variant="outline" size="sm" leftIcon={<KeyRound className="size-4" />} loading={resetting} onClick={onReset}>
          Reset password
        </Button>
        <Button variant="danger-soft" size="sm" leftIcon={<Trash2 className="size-4" />} onClick={onRemove} aria-label={`Remove ${s.name ?? 'staff'}`}>
          Remove
        </Button>
      </div>
    </li>
  );
}

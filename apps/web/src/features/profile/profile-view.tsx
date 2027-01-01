'use client';

import { type Profile, type SavedLocation, type SavedLocationInput } from '@adsapp/shared';
import { Badge, Button, Card, cn, Field, Input, Progress, Sheet, Switch, ThemeSetting } from '@adsapp/ui';
import { standardSchemaResolver } from '@hookform/resolvers/standard-schema';
import { Check, ChevronDown, Circle, LogOut, Trash2 } from 'lucide-react';
import { BadgeCheck, Bookmark, CalendarClock, CalendarDays, Clapperboard, Coins, Compass, Heart, LifeBuoy, MapPin, Package, Store, TicketPercent, User } from '@/components/solid-icons';
import Link from 'next/link';
import { type ReactNode, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { FormError } from '@/components/form-error';
import { HEADER_ADD, PageHeader, SectionBand } from '@/components/page-header';
import {
  CodeStep,
  ContactStep,
  type ContactValues,
  type OtpChannel,
} from '@/features/auth/otp-steps';
import { LocationForm } from '@/features/profile/locations-view';
import { applyServerError } from '@/lib/forms';
import { phone } from '@/lib/format';
import { FULL_WIDTH_ON_PHONE } from '@/components/feed-post';

/** Profile (U-18, U-20): name, contacts (changed by OTP), offer alerts, appearance, links. */
export function ProfileView({
  profile,
  locations,
  onSaveName,
  onToggleOffers,
  onSaveLocation,
  onSendContactCode,
  onVerifyContact,
  onLogout,
}: {
  profile: Profile;
  /** Saved addresses; undefined while loading. */
  locations?: SavedLocation[];
  onSaveName: (name: string) => Promise<void>;
  onToggleOffers: (on: boolean) => Promise<void>;
  /** Saves a new address (id null) or changes one. */
  onSaveLocation: (v: SavedLocationInput, id: string | null) => Promise<void>;
  /** Resolves with the seconds before a resend is allowed. */
  onSendContactCode: (channel: OtpChannel, target: string) => Promise<number>;
  onVerifyContact: (channel: OtpChannel, target: string, code: string) => Promise<void>;
  onLogout: () => void;
}) {
  const [changing, setChanging] = useState<OtpChannel | null>(null);
  const [savingToggle, setSavingToggle] = useState(false);
  const [addressOpen, setAddressOpen] = useState(false);

  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <PageHeader
        title="Profile"
        actions={
          // Phones: the row in "Your activity" is more than a screen down (30 Dec 2026). Wider
          // screens have that list in view, on the left.
          <Link
            href="/events/mine"
            className={cn(
              HEADER_ADD,
              'bg-primary-soft text-primary-ink hover:bg-primary-soft-hover sm:hidden',
            )}
          >
            <CalendarDays className="size-4" aria-hidden />
            My events
          </Link>
        }
      />
      {/* Phones: settings, then the menu, then log out. Wider: the menu is a left sidebar. */}
      <div className="grid items-start gap-2 sm:grid-cols-[210px_minmax(0,1fr)] sm:grid-rows-[auto_1fr] sm:gap-x-6 sm:gap-y-6 md:grid-cols-[280px_minmax(0,1fr)] lg:grid-cols-[340px_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-2 sm:col-start-2 sm:row-start-1 sm:gap-6 md:max-w-[655px]">
          <Completion
            profile={profile}
            locations={locations}
            onChange={setChanging}
            onAddAddress={() => setAddressOpen(true)}
          />
          <SectionBand className="pt-2 sm:hidden">Your details</SectionBand>
          <Card className={cn('flex flex-col gap-5 p-4 sm:p-[18px]', FULL_WIDTH_ON_PHONE)}>
            <NameForm name={profile.name ?? ''} onSave={onSaveName} />
            <ContactRow
              label="Mobile number"
              value={profile.phone ? phone(profile.phone) : 'Not added'}
              action={profile.phone ? 'Change' : 'Add'}
              onAction={() => setChanging('whatsapp')}
            />
            <ContactRow
              label="Email"
              value={profile.email ?? 'Not added'}
              action={profile.email ? 'Change' : 'Add'}
              onAction={() => setChanging('email')}
            />
          </Card>

          <AddressCard
            locations={locations}
            open={addressOpen}
            onToggle={setAddressOpen}
            onSave={onSaveLocation}
          />

          <SectionBand className="pt-2 sm:hidden">Settings</SectionBand>
          <Card className={cn('p-4 sm:p-[18px]', FULL_WIDTH_ON_PHONE)}>
            <Switch
              label="New offers from shops I follow"
              description="In the bell, and as a browser notification if you allow it."
              checked={profile.notifyOffers}
              disabled={savingToggle}
              onChange={(on) => {
                setSavingToggle(true);
                void onToggleOffers(on).finally(() => setSavingToggle(false));
              }}
            />
          </Card>

          <Card
            className={cn(
              'flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-[18px]',
              FULL_WIDTH_ON_PHONE,
            )}
          >
            <div className="flex flex-col">
              <span className="font-medium">Appearance</span>
              <span className="text-muted text-sm">System follows your phone or computer.</span>
            </div>
            <ThemeSetting className="self-start sm:self-auto" />
          </Card>
        </div>
        <div className="flex min-w-0 flex-col gap-2 sm:sticky sm:top-4 sm:col-start-1 sm:row-span-2 sm:row-start-1 sm:max-h-[calc(100dvh-2rem)] sm:gap-2.5 sm:self-start sm:overflow-y-auto md:top-[106px] md:max-h-[calc(100dvh-106px)]">
          <SectionBand className="pt-2 sm:hidden">Your activity</SectionBand>
          <MenuGroup>
            {profile.role === 'owner' ? (
              <LinkRow href="/shop" icon={<Store />}>
                My shop dashboard
              </LinkRow>
            ) : (
              <LinkRow href="/business" icon={<Store />} badge="Free">
                List your business
              </LinkRow>
            )}
          </MenuGroup>

          {/* Phones' bottom bar has no Orders, Wallet or Shops: they live here. */}
          <MenuGroup>
            <LinkRow href="/orders" icon={<Package />}>
              My orders
            </LinkRow>
            <LinkRow href="/appointments" icon={<CalendarClock />}>
              My appointments
            </LinkRow>
            <LinkRow href="/wallet" icon={<TicketPercent />}>
              Coupon wallet
            </LinkRow>
            <LinkRow href="/events/mine" icon={<CalendarDays />}>
              My events
            </LinkRow>
            <LinkRow href="/videos/mine" icon={<Clapperboard />}>
              My videos
            </LinkRow>
          </MenuGroup>

          <MenuGroup>
            <LinkRow href="/shops" icon={<Compass />}>
              Explore shops
            </LinkRow>
            <LinkRow href="/profile/following" icon={<Heart />}>
              Shops I follow
            </LinkRow>
            <LinkRow href="/profile/saved" icon={<Bookmark />}>
              Saved offers and shops
            </LinkRow>
            <LinkRow href="/profile/locations" icon={<MapPin />}>
              Saved locations
            </LinkRow>
          </MenuGroup>

          <MenuGroup>
            <LinkRow href="/creator" icon={<BadgeCheck />}>
              Creator programme
            </LinkRow>
            {profile.role === 'user' && (
              <LinkRow href="/profile/coins" icon={<Coins />}>
                Coins and creator code
              </LinkRow>
            )}
          </MenuGroup>

          <MenuGroup>
            <LinkRow href="/help" icon={<LifeBuoy />}>
              Help and support
            </LinkRow>
          </MenuGroup>

          <div className="text-muted flex shrink-0 flex-wrap items-center justify-center gap-x-1 text-sm">
            <Link href="/privacy" className={SMALL_LINK}>
              Privacy policy
            </Link>
            <span aria-hidden>•</span>
            <Link href="/terms" className={SMALL_LINK}>
              Terms of use
            </Link>
          </div>
        </div>
        <div className="flex min-w-0 flex-col items-stretch gap-2 sm:col-start-2 sm:row-start-2 sm:items-start">
          <Button variant="outline" leftIcon={<LogOut className="size-4" />} onClick={onLogout}>
            Log out
          </Button>
          {/* A quiet row at the very end: deleting shouldn't be the second-loudest thing here (UX P2-6). */}
          <Link
            href="/profile/delete"
            className="rounded-control text-muted hover:bg-subtle hover:text-danger inline-flex min-h-11 items-center justify-center gap-2 px-4 text-sm"
          >
            <Trash2 className="size-4" aria-hidden /> Delete account
          </Link>
        </div>
      </div>

      <Sheet
        open={changing !== null}
        onClose={() => setChanging(null)}
        title={changing === 'whatsapp' ? 'Change mobile number' : 'Change email'}
        description="We'll send a code to the new one."
        size="sm"
      >
        {changing && (
          <ChangeContact
            channel={changing}
            onSend={onSendContactCode}
            onVerify={async (target, code) => {
              await onVerifyContact(changing, target, code);
              setChanging(null);
            }}
          />
        )}
      </Sheet>
    </div>
  );
}

/** Same rule as `updateProfileSchema.name` (a PATCH, so optional there); the API checks again. */
const nameForm = z.object({ name: z.string().trim().min(1, 'Enter your name').max(80) });

function NameForm({ name, onSave }: { name: string; onSave: (name: string) => Promise<void> }) {
  const form = useForm<{ name: string }>({
    mode: 'onBlur',
    reValidateMode: 'onBlur',
    resolver: standardSchemaResolver(nameForm),
    defaultValues: { name },
  });
  const { register, handleSubmit, formState } = form;
  return (
    <form
      noValidate
      onSubmit={handleSubmit(async (v) => {
        try {
          await onSave(v.name);
          form.reset(v);
        } catch (e) {
          applyServerError(form, e);
        }
      })}
      className="flex flex-col gap-2"
    >
      <div className="flex items-end gap-2">
        <Field label="Your name" required error={formState.errors.name?.message} className="flex-1">
          {(p) => <Input icon={<User />} {...p} autoComplete="name" maxLength={80} {...register('name')} />}
        </Field>
        {formState.isDirty && (
          <Button type="submit" loading={formState.isSubmitting}>
            Save
          </Button>
        )}
      </div>
      <FormError errors={formState.errors} />
    </form>
  );
}

function ChangeContact({
  channel,
  onSend,
  onVerify,
}: {
  channel: OtpChannel;
  onSend: (channel: OtpChannel, target: string) => Promise<number>;
  onVerify: (target: string, code: string) => Promise<void>;
}) {
  const [target, setTarget] = useState<ContactValues | null>(null);
  const [resendAt, setResendAt] = useState(0);
  if (!target) {
    return (
      <ContactStep
        defaultChannel={channel}
        requireConsent={false}
        onSubmit={async (v) => {
          const wait = await onSend(v.channel, v.target);
          setResendAt(Date.now() + wait * 1000);
          setTarget(v);
        }}
      />
    );
  }
  return (
    <CodeStep
      channel={target.channel}
      target={target.target}
      resendAt={resendAt}
      onChangeTarget={() => setTarget(null)}
      onResend={async () =>
        setResendAt(Date.now() + (await onSend(target.channel, target.target)) * 1000)
      }
      onSubmit={(code) => onVerify(target.target, code)}
      submitLabel="Save"
    />
  );
}

function ContactRow({
  label,
  value,
  action,
  onAction,
}: {
  label: string;
  value: string;
  action: string;
  onAction: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex flex-col">
        <span className="text-muted text-sm">{label}</span>
        <span className="font-medium">{value}</span>
      </div>
      <Button variant="soft" size="sm" onClick={onAction}>
        {action}
      </Button>
    </div>
  );
}

const SMALL_LINK =
  'hover:text-ink inline-flex min-h-11 items-center rounded-[8px] px-2 -outline-offset-2 transition-colors';

/**
 * Rows that belong together, on one rounded card (owner's Google Maps picture, 30 Dec 2026).
 * `shrink-0`: the column has a greatest height, and a card that hides its overflow would be
 * squeezed to fit, cutting off its last rows, instead of letting the column scroll.
 */
function MenuGroup({ children }: { children: ReactNode }) {
  return (
    <Card
      className={cn(
        'divide-page flex shrink-0 flex-col divide-y-2 overflow-hidden sm:rounded-[22px]',
        FULL_WIDTH_ON_PHONE,
      )}
    >
      {children}
    </Card>
  );
}

function LinkRow({
  href,
  icon,
  badge,
  children,
}: {
  href: string;
  icon: ReactNode;
  /** A short word at the end of the row: "Free". */
  badge?: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      className="hover:bg-subtle flex min-h-12 items-center gap-3.5 px-4 py-2 text-[15px] font-medium -outline-offset-2 transition-colors sm:first:rounded-t-[22px] sm:last:rounded-b-[22px] md:px-[18px]"
    >
      <span className="shrink-0 [&>svg]:size-5" aria-hidden>
        {icon}
      </span>
      <span className="min-w-0 flex-1">{children}</span>
      {badge && <Badge tone="primary">{badge}</Badge>}
    </Link>
  );
}

/** How much of the profile is filled in: name, verified mobile, email and a saved address. */
function Completion({
  profile,
  locations,
  onChange,
  onAddAddress,
}: {
  profile: Profile;
  locations?: SavedLocation[];
  onChange: (c: OtpChannel) => void;
  onAddAddress: () => void;
}) {
  const hasAddress = (locations ?? []).some((l) => !!l.line);
  const steps: { label: string; done: boolean; action?: ReactNode }[] = [
    { label: 'Your name', done: !!profile.name?.trim() },
    {
      label: 'Verified mobile number',
      done: !!profile.phone && profile.phoneVerified,
      action: (
        <Button size="sm" variant="outline" onClick={() => onChange('whatsapp')}>
          {profile.phone ? 'Verify' : 'Add'}
        </Button>
      ),
    },
    {
      label: 'Email',
      done: !!profile.email,
      action: (
        <Button size="sm" variant="outline" onClick={() => onChange('email')}>
          Add
        </Button>
      ),
    },
    {
      label: 'Delivery address',
      done: hasAddress,
      action:
        locations === undefined ? null : (
          <a
            href="#address"
            onClick={onAddAddress}
            className="rounded-control border-line hover:bg-subtle inline-flex h-9 items-center border px-3 text-sm font-medium"
          >
            Add address
          </a>
        ),
    },
  ];
  const done = steps.filter((x) => x.done).length;
  const pct = Math.round((done / steps.length) * 100);
  // Hidden once everything is filled in, and while addresses load (no flash of 75%).
  if (locations === undefined || done === steps.length) return null;
  return (
    <Card className={cn('flex flex-col gap-3 p-4 sm:p-[18px]', FULL_WIDTH_ON_PHONE)}>
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="font-semibold">Complete your profile</h2>
        <span className="text-primary-ink text-sm font-semibold">{pct}%</span>
      </div>
      <Progress value={pct} label="Profile completion" />
      <ul className="grid gap-x-6 gap-y-1 sm:grid-cols-2">
        {steps.map((x) => (
          <li key={x.label} className="flex min-h-11 items-center gap-2 text-sm">
            {x.done ? (
              <Check className="text-success size-4 shrink-0" aria-hidden />
            ) : (
              <Circle className="text-muted size-4 shrink-0" aria-hidden />
            )}
            <span className={x.done ? 'text-muted' : 'font-medium'}>{x.label}</span>
            {!x.done && <span className="ml-auto">{x.action}</span>}
          </li>
        ))}
      </ul>
    </Card>
  );
}

/** The delivery address, edited in place (same form and API as Saved locations). */
function AddressCard({
  locations,
  open,
  onToggle,
  onSave,
}: {
  locations?: SavedLocation[];
  open: boolean;
  onToggle: (open: boolean) => void;
  onSave: (v: SavedLocationInput, id: string | null) => Promise<void>;
}) {
  const address = locations?.find((l) => l.isDefault && l.line) ?? locations?.find((l) => l.line);
  // A pin without an address line is finished here rather than saved twice.
  const pinOnly = address ? null : (locations?.[0] ?? null);
  const summary = address
    ? [address.line, address.landmark, address.area, address.pincode].filter(Boolean).join(', ')
    : 'Not added';

  return (
    <Card
      id="address"
      className={cn('flex scroll-mt-28 flex-col overflow-hidden', FULL_WIDTH_ON_PHONE)}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls="address-form"
        onClick={() => onToggle(!open)}
        className="hover:bg-subtle flex w-full items-start gap-3 p-4 text-left sm:p-[18px]"
      >
        <MapPin className="text-muted mt-0.5 size-5 shrink-0" aria-hidden />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="font-medium">Delivery address</span>
          <span className="text-muted text-sm break-words">
            {address && <span className="text-ink font-semibold">{address.label} · </span>}
            {summary}
          </span>
        </span>
        <ChevronDown
          className={cn(
            'text-muted mt-0.5 size-5 shrink-0 transition-transform',
            open && 'rotate-180',
          )}
          aria-hidden
        />
      </button>
      {open && locations !== undefined && (
        <div id="address-form" className="border-line border-t p-4 sm:p-[18px]">
          <LocationForm
            initial={address ?? pinOnly}
            submitLabel="Save address"
            onSubmit={async (v) => {
              await onSave(v, (address ?? pinOnly)?.id ?? null);
              onToggle(false);
            }}
          />
        </div>
      )}
    </Card>
  );
}

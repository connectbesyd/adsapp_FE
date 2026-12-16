'use client';

import { type Profile } from '@adsapp/shared';
import { Button, Card, Field, Input, Sheet, Switch, ThemeSetting } from '@adsapp/ui';
import { standardSchemaResolver } from '@hookform/resolvers/standard-schema';
import {
  BadgeCheck,
  Bookmark,
  CalendarClock,
  CalendarDays,
  ChevronRight,
  Clapperboard,
  Coins,
  Compass,
  FileText,
  Heart,
  LifeBuoy,
  LogOut,
  MapPin,
  Package,
  Shield,
  Store,
  TicketPercent,
  Trash2,
} from 'lucide-react';
import Link from 'next/link';
import { type ReactNode, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { FormError } from '@/components/form-error';
import { PageHeader } from '@/components/page-header';
import {
  CodeStep,
  ContactStep,
  type ContactValues,
  type OtpChannel,
} from '@/features/auth/otp-steps';
import { applyServerError } from '@/lib/forms';
import { phone } from '@/lib/format';

/** Profile (U-18, U-20): name, contacts (changed by OTP), offer alerts, appearance, links. */
export function ProfileView({
  profile,
  onSaveName,
  onToggleOffers,
  onSendContactCode,
  onVerifyContact,
  onLogout,
}: {
  profile: Profile;
  onSaveName: (name: string) => Promise<void>;
  onToggleOffers: (on: boolean) => Promise<void>;
  /** Resolves with the seconds before a resend is allowed. */
  onSendContactCode: (channel: OtpChannel, target: string) => Promise<number>;
  onVerifyContact: (channel: OtpChannel, target: string, code: string) => Promise<void>;
  onLogout: () => void;
}) {
  const [changing, setChanging] = useState<OtpChannel | null>(null);
  const [savingToggle, setSavingToggle] = useState(false);

  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <PageHeader title="Profile" />
      <Card className="flex flex-col gap-5 p-4 sm:p-[18px]">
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

      <Card className="p-4 sm:p-[18px]">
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

      <Card className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-[18px]">
        <div className="flex flex-col">
          <span className="font-medium">Appearance</span>
          <span className="text-muted text-sm">System follows your phone or computer.</span>
        </div>
        <ThemeSetting className="self-start sm:self-auto" />
      </Card>

      <Card className="divide-line flex flex-col divide-y overflow-hidden">
        {profile.role === 'owner' ? (
          <LinkRow href="/shop" icon={<Store className="size-5" />}>
            My shop dashboard
          </LinkRow>
        ) : (
          <LinkRow href="/business" icon={<Store className="size-5" />}>
            List your business — free
          </LinkRow>
        )}
        {/* Phones' bottom bar has no Orders, Wallet or Shops: they live here. */}
        <LinkRow href="/orders" icon={<Package className="size-5" />}>
          My orders
        </LinkRow>
        <LinkRow href="/wallet" icon={<TicketPercent className="size-5" />}>
          Coupon wallet
        </LinkRow>
        <LinkRow href="/shops" icon={<Compass className="size-5" />}>
          Explore shops
        </LinkRow>
        <LinkRow href="/appointments" icon={<CalendarClock className="size-5" />}>
          My appointments
        </LinkRow>
        <LinkRow href="/events/mine" icon={<CalendarDays className="size-5" />}>
          My events
        </LinkRow>
        <LinkRow href="/videos/mine" icon={<Clapperboard className="size-5" />}>
          My videos
        </LinkRow>
        <LinkRow href="/creator" icon={<BadgeCheck className="size-5" />}>
          Creator programme — apply with your YouTube channel
        </LinkRow>
        {profile.role === 'user' && (
          <LinkRow href="/profile/coins" icon={<Coins className="size-5" />}>
            Coins and creator code
          </LinkRow>
        )}
      </Card>

      <Card className="divide-line flex flex-col divide-y overflow-hidden">
        <LinkRow href="/profile/locations" icon={<MapPin className="size-5" />}>
          Saved locations
        </LinkRow>
        <LinkRow href="/profile/saved" icon={<Bookmark className="size-5" />}>
          Saved offers and shops
        </LinkRow>
        <LinkRow href="/profile/following" icon={<Heart className="size-5" />}>
          Shops I follow
        </LinkRow>
        <LinkRow href="/help" icon={<LifeBuoy className="size-5" />}>
          Help and support
        </LinkRow>
        <LinkRow href="/privacy" icon={<Shield className="size-5" />}>
          Privacy policy
        </LinkRow>
        <LinkRow href="/terms" icon={<FileText className="size-5" />}>
          Terms of use
        </LinkRow>
      </Card>

      <div className="flex flex-col items-stretch gap-2 sm:items-start">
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
        <Field label="Your name" error={formState.errors.name?.message} className="flex-1">
          {(p) => <Input {...p} autoComplete="name" maxLength={80} {...register('name')} />}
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

function LinkRow({ href, icon, children }: { href: string; icon: ReactNode; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="hover:bg-subtle flex min-h-14 items-center gap-3 px-4 sm:px-[18px]"
    >
      <span className="text-muted" aria-hidden>
        {icon}
      </span>
      <span className="flex-1 font-medium">{children}</span>
      <ChevronRight className="text-muted size-5" aria-hidden />
    </Link>
  );
}

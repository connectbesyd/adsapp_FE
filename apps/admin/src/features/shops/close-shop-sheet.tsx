'use client';

import { errorMessage } from '@adsapp/api';
import { type AdminRole, type AdminShopDetail, deleteConfirmMatches, type ShopCloseBlocker, type ShopClosePreview, shopCloseSchema } from '@adsapp/shared';
import { Button, ErrorState, Field, Input, Notice, Sheet, Spinner, Textarea } from '@adsapp/ui';
import { standardSchemaResolver } from '@hookform/resolvers/standard-schema';
import { Lock } from 'lucide-react';
import Link from 'next/link';
import { type ReactNode, useState } from 'react';
import { useForm } from 'react-hook-form';
import { FormError } from '@/components/form-error';
import { adminApi } from '@/lib/api';
import { applyServerError } from '@/lib/forms';
import { date, plural } from '@/lib/format';
import { useAct, useShopClosePreview } from '@/lib/queries';

/** Everything the closing changes: the shop and its lists, its owner, its orders in the look-up. */
const TOUCHED = ['shop', 'shops', 'new-shops', 'overview', 'subscriptions', 'user', 'users', 'moderation', 'banners', 'lookup'];

/**
 * "Close shop" with its sheet (28 Dec 2026): for good, on the owner's request, managers and above.
 * The API says what stands in the way and what will happen; it checks the typed words again.
 */
export function CloseShopButton({ shop, role }: { shop: AdminShopDetail; role: AdminRole }) {
  const [open, setOpen] = useState(false);
  if (role === 'support') return null;
  return (
    <>
      <Button size="sm" variant="danger-soft" leftIcon={<Lock className="size-4" />} onClick={() => setOpen(true)}>
        Close shop
      </Button>
      <Sheet open={open} onClose={() => setOpen(false)} title={`Close ${shop.name} for good?`} description="For an owner who asked to stop using Adsapp. To hide a shop for a while, pause it instead.">
        <CloseShop shopId={shop.id} role={role} onDone={() => setOpen(false)} />
      </Sheet>
    </>
  );
}

function CloseShop({ shopId, role, onDone }: { shopId: string; role: AdminRole; onDone: () => void }) {
  const act = useAct();
  const q = useShopClosePreview(shopId, true);
  if (q.isPending) return <Spinner className="mx-auto my-10" />;
  if (q.isError) return <ErrorState body={errorMessage(q.error)} onRetry={() => void q.refetch()} />;
  if (q.data.blockers.length > 0) return <Blockers preview={q.data} role={role} onCheck={() => void q.refetch()} checking={q.isFetching} />;
  return (
    <CloseShopForm
      preview={q.data}
      onClose={async (v) => {
        try {
          await act(() => adminApi.post(`/admin/shops/${shopId}/close`, v), TOUCHED, 'Shop closed');
          onDone();
        } catch (e) {
          // A new order can come in while the sheet is open: show what stands in the way now.
          void q.refetch();
          throw e;
        }
      }}
    />
  );
}

const LINK = 'text-primary-ink font-semibold hover:underline';

function blockerText(code: ShopCloseBlocker, count: number, preview: ShopClosePreview, role: AdminRole): ReactNode {
  switch (code) {
    case 'orders_on_the_way':
      return `${plural(count, 'order is', 'orders are')} being prepared or on the way. The shop has to finish or cancel ${count === 1 ? 'it' : 'them'} first.`;
    case 'refund_waiting':
      return (
        <>
          {plural(count, 'refund')} of this shop {count === 1 ? 'waits' : 'wait'} for the super admin.{' '}
          <Link href="/approvals" className={LINK}>
            {role === 'super_admin' ? 'Decide it under Approvals' : 'See Approvals'}
          </Link>
        </>
      );
    case 'package_renews':
      return (
        <>
          The {preview.package?.name ?? 'paid'} package will be charged again{preview.package?.until ? ` on ${date(preview.package.until)}` : ''}. Only the super admin can end it: ask them to close the shop, or{' '}
          <Link href="/subscriptions" className={LINK}>
            request the cancellation
          </Link>
          .
        </>
      );
  }
}

export function Blockers({ preview, role, onCheck, checking }: { preview: ShopClosePreview; role: AdminRole; onCheck: () => void; checking?: boolean }) {
  return (
    <div className="flex flex-col gap-4">
      <Notice tone="warning" title="It can’t be closed yet">
        <ul className="flex list-disc flex-col gap-2 pl-4">
          {preview.blockers.map((b) => (
            <li key={b.code}>{blockerText(b.code, b.count, preview, role)}</li>
          ))}
        </ul>
      </Notice>
      <Button variant="outline" onClick={onCheck} loading={checking}>
        Check again
      </Button>
    </div>
  );
}

/** What happens to customers, staff and money, with the numbers of this shop. */
function effects(p: ShopClosePreview): string[] {
  return [
    'Customers can’t find or open the shop any more.',
    p.orders > 0 && `${plural(p.orders, 'new order is', 'new orders are')} cancelled and the customers are told.`,
    p.bookings > 0 && `${plural(p.bookings, 'upcoming booking is', 'upcoming bookings are')} cancelled and the customers are told.`,
    p.coupons > 0 && `${plural(p.coupons, 'claimed coupon stops', 'claimed coupons stop')} working. Those customers get no message.`,
    p.offers > 0 && `${plural(p.offers, 'offer ends', 'offers end')}.`,
    p.staff > 0 && `${plural(p.staff, 'staff login is', 'staff logins are')} removed.`,
    p.package && `The ${p.package.name} package ends today${p.package.until ? ` instead of ${date(p.package.until)}` : ''}. No money goes back: refund the payment first if the owner should get some.`,
    'The owner is told, and can then delete their account.',
  ].filter((t): t is string => !!t);
}

export function CloseShopForm({ preview, onClose }: { preview: ShopClosePreview; onClose: (v: { reason: string; confirm: string }) => Promise<void> }) {
  const expected = preview.confirmText;
  const form = useForm<{ reason: string; confirm: string }>({
    mode: 'onBlur',
    reValidateMode: 'onBlur',
    resolver: standardSchemaResolver(shopCloseSchema.refine((v) => deleteConfirmMatches(v.confirm, expected), { path: ['confirm'], message: `Type “${expected}”` })),
    defaultValues: { reason: '', confirm: '' },
  });
  const { register, formState } = form;
  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(e) =>
        void form.handleSubmit(async (v) => {
          try {
            await onClose(v);
          } catch (err) {
            applyServerError(form, err);
          }
        })(e)
      }
    >
      <Notice tone="danger" title="This can’t be undone">
        <ul className="flex list-disc flex-col gap-1.5 pl-4">
          {effects(preview).map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </Notice>
      <Field label="Reason" required hint="The owner reads it." error={formState.errors.reason?.message && 'Write a reason (at least 3 characters).'}>
        {(p) => <Textarea {...p} rows={2} maxLength={300} {...register('reason')} />}
      </Field>
      <Field
        label={
          <>
            Type <span className="font-mono font-semibold select-all">{expected}</span> to confirm
          </>
        }
        required
        error={formState.errors.confirm?.message}
      >
        {(p) => <Input icon={<Lock />} {...p} autoComplete="off" autoCapitalize="none" spellCheck={false} maxLength={200} placeholder={expected} {...register('confirm')} />}
      </Field>
      <FormError errors={formState.errors} />
      <Button type="submit" size="lg" variant="danger" loading={formState.isSubmitting}>
        Close this shop for good
      </Button>
    </form>
  );
}

'use client';

import { grantSubscriptionSchema, type GrantSubscriptionInput } from '@adsapp/shared';
import { Avatar, Button, Field, Input, Select, Sheet, Textarea } from '@adsapp/ui';
import { standardSchemaResolver } from '@hookform/resolvers/standard-schema';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { FormError } from '@/components/form-error';
import { words } from '@/components/status';
import { SuggestBox, suggestRows } from '@/components/suggest-box';
import { adminApi } from '@/lib/api';
import { applyServerError } from '@/lib/forms';
import { usePlans, useShops } from '@/lib/queries';
import { useDebounced } from '@/lib/use-debounced';
import { CalendarDays, Package } from 'lucide-react';

/**
 * Super admin: give a package without Razorpay (A-06), e.g. while KYC is
 * pending. Any package except Free; no auto-renewal; logged.
 */
export function GrantSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [search, setSearch] = useState('');
  const typed = search.trim();
  const q = useDebounced(typed, 300);
  const shops = useShops({ q }, open && q !== '');
  const searching = q !== typed || shops.isPending || shops.isPlaceholderData;
  const found = shops.data?.pages.flatMap((pg) => pg.shops) ?? [];
  const plans = usePlans();
  const packages = (plans.data?.packages ?? []).filter((p) => p.code !== 'free');
  const qc = useQueryClient();
  const form = useForm<GrantSubscriptionInput>({
    mode: 'onBlur',
    reValidateMode: 'onBlur',
    resolver: standardSchemaResolver(grantSubscriptionSchema),
    defaultValues: { shopId: '', package: 'basic', days: 30, reason: '' },
  });
  const { register, handleSubmit, formState } = form;

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Give a package"
      description="No payment and no auto-renewal. It shows on the shop's billing page."
    >
      <form
        noValidate
        className="flex flex-col gap-4"
        onSubmit={handleSubmit(async (v) => {
          try {
            await adminApi.post('/admin/subscriptions/grant', v);
            toast.success('Granted');
            // The shop's plan changes too: its directory row, detail page and the overview.
            for (const k of ['subscriptions', 'shops', 'shop', 'overview'])
              void qc.invalidateQueries({ queryKey: [k] });
            form.reset();
            setSearch('');
            onClose();
          } catch (e) {
            applyServerError(form, e);
          }
        })}
      >
        <Field
          label="Shop"
          required
          hint="Type its name, slug, or the owner's phone or email, then pick it from the list."
          error={formState.errors.shopId && 'Pick a shop from the list.'}
        >
          {(p) => (
            <SuggestBox
              {...p}
              placeholder="Find the shop"
              maxLength={100}
              value={search}
              onChange={(text) => {
                setSearch(text);
                // Other text is not the picked shop any more.
                form.setValue('shopId', '');
              }}
              loading={typed !== '' && searching}
              empty={typed && !searching ? `No shop like “${typed}”.` : undefined}
              items={suggestRows(found, typed, !searching, (s) => s.name).map((s) => ({
                key: s.id,
                label: s.name,
                sub: [words(s.planCode), words(s.status), s.place?.district].filter(Boolean).join(' · '),
                icon: <Avatar name={s.name} src={s.signboardPhoto?.sizes.sm} size="sm" className="rounded-[10px]" />,
                group: shops.data?.pages[0]?.closest && !searching ? 'Did you mean' : undefined,
              }))}
              onPick={(s) => {
                setSearch(s.label);
                form.setValue('shopId', s.key, { shouldValidate: true });
              }}
            />
          )}
        </Field>
        <Field label="Package" required error={formState.errors.package?.message}>
          {(p) => (
            <Select icon={<Package />} {...p} {...register('package')}>
              {packages.map((pk) => (
                <option key={pk.code} value={pk.code}>
                  {pk.name}
                  {pk.isActive ? '' : ' (off sale)'}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Days (1–366)" required error={formState.errors.days?.message}>
          {(p) => (
            <Input
              icon={<CalendarDays />}
              {...p}
              type="number"
              min={1}
              max={366}
              {...register('days', { valueAsNumber: true })}
            />
          )}
        </Field>
        <Field label="Reason" required error={formState.errors.reason?.message}>
          {(p) => <Textarea {...p} rows={2} maxLength={300} {...register('reason')} />}
        </Field>
        <FormError errors={formState.errors} />
        <Button type="submit" size="lg" loading={formState.isSubmitting}>
          Give it
        </Button>
      </form>
    </Sheet>
  );
}

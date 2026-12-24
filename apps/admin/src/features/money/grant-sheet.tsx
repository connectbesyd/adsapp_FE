'use client';

import { grantSubscriptionSchema, type GrantSubscriptionInput } from '@adsapp/shared';
import { Button, Field, Input, SearchInput, Select, Sheet, Textarea } from '@adsapp/ui';
import { standardSchemaResolver } from '@hookform/resolvers/standard-schema';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { FormError } from '@/components/form-error';
import { adminApi } from '@/lib/api';
import { applyServerError } from '@/lib/forms';
import { usePlans, useShops } from '@/lib/queries';
import { useDebounced } from '@/lib/use-debounced';
import { CalendarDays, Package, Store } from 'lucide-react';

/**
 * Super admin: give a package without Razorpay (A-06), e.g. while KYC is
 * pending. Any package except Free; no auto-renewal; logged.
 */
export function GrantSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [search, setSearch] = useState('');
  const shops = useShops({ q: useDebounced(search, 300) });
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
            onClose();
          } catch (e) {
            applyServerError(form, e);
          }
        })}
      >
        <Field label="Find the shop" hint="Name, slug, owner phone or email">
          {(p) => <SearchInput {...p} value={search} onChange={(e) => setSearch(e.target.value)} />}
        </Field>
        <Field label="Shop" required error={formState.errors.shopId?.message}>
          {(p) => (
            <Select icon={<Store />} {...p} {...register('shopId')}>
              <option value="">Pick a shop</option>
              {shops.data?.pages
                .flatMap((pg) => pg.shops)
                .map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} · {s.planCode} · {s.status}
                  </option>
                ))}
            </Select>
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

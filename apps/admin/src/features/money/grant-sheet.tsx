'use client';

import { grantSubscriptionSchema, type GrantSubscriptionInput } from '@adsapp/shared';
import { Button, Field, Input, Select, Sheet, Textarea } from '@adsapp/ui';
import { standardSchemaResolver } from '@hookform/resolvers/standard-schema';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { FormError } from '@/components/form-error';
import { adminApi } from '@/lib/api';
import { applyServerError } from '@/lib/forms';
import { useShops } from '@/lib/queries';
import { useDebounced } from '@/lib/use-debounced';

/**
 * Super admin: give a plan or the Delivery add-on without Razorpay (A-06),
 * e.g. while KYC is pending. No auto-renewal; logged.
 */
export function GrantSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [search, setSearch] = useState('');
  const shops = useShops({ q: useDebounced(search, 300) });
  const qc = useQueryClient();
  const form = useForm<GrantSubscriptionInput>({
    resolver: standardSchemaResolver(grantSubscriptionSchema),
    defaultValues: { shopId: '', kind: 'plan', plan: 'basic', days: 30, reason: '' },
  });
  const { register, handleSubmit, formState, watch } = form;
  const kind = watch('kind');

  return (
    <Sheet open={open} onClose={onClose} title="Give a plan or add-on" description="No payment and no auto-renewal. It shows on the shop's billing page.">
      <form
        noValidate
        className="flex flex-col gap-4"
        onSubmit={handleSubmit(async (v) => {
          try {
            await adminApi.post('/admin/subscriptions/grant', kind === 'plan' ? v : { ...v, plan: undefined });
            toast.success('Granted');
            void qc.invalidateQueries({ queryKey: ['subscriptions'] });
            form.reset();
            onClose();
          } catch (e) {
            applyServerError(form, e);
          }
        })}
      >
        <Field label="Find the shop" hint="Name, slug, owner phone or email">
          {(p) => <Input {...p} value={search} onChange={(e) => setSearch(e.target.value)} />}
        </Field>
        <Field label="Shop" error={formState.errors.shopId?.message}>
          {(p) => (
            <Select {...p} {...register('shopId')}>
              <option value="">Pick a shop</option>
              {shops.data?.pages.flatMap((pg) => pg.shops).map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} · {s.planCode} · {s.status}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="What">
            {(p) => (
              <Select {...p} {...register('kind')}>
                <option value="plan">Plan</option>
                <option value="delivery_addon">Delivery add-on</option>
              </Select>
            )}
          </Field>
          {kind === 'plan' && (
            <Field label="Plan" error={formState.errors.plan?.message}>
              {(p) => (
                <Select {...p} {...register('plan')}>
                  <option value="basic">Basic</option>
                  <option value="premium">Premium</option>
                </Select>
              )}
            </Field>
          )}
        </div>
        <Field label="Days (1–366)" error={formState.errors.days?.message}>
          {(p) => <Input {...p} type="number" min={1} max={366} {...register('days', { valueAsNumber: true })} />}
        </Field>
        <Field label="Reason" error={formState.errors.reason?.message}>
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

'use client';

import { type AdminWhatsappPack, adminWhatsappPackListSchema, type CreateWhatsappPackInput, type UpdateWhatsappPackInput } from '@adsapp/shared';
import { Badge, Button, Card, CardHeader, Checkbox, ErrorState, Field, Input, Skeleton } from '@adsapp/ui';
import { isApiError } from '@adsapp/api';
import { useQuery } from '@tanstack/react-query';
import { ArrowUpDown, Hash, IndianRupee, MessageCircle, Package, Plus } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { FormError } from '@/components/form-error';
import { adminApi } from '@/lib/api';
import { applyServerError } from '@/lib/forms';
import { rupees } from '@/lib/format';
import { useAct } from '@/lib/queries';
import { useAdminSession } from '@/lib/session';

interface PackValues {
  code: string;
  name: string;
  credits: string;
  /** Rupees, excl. GST. */
  price: string;
  isActive: boolean;
  sortOrder: string;
}

const toBody = (v: PackValues) => ({
  name: v.name,
  credits: Number(v.credits),
  price: Math.round(Number(v.price) * 100),
  isActive: v.isActive,
  sortOrder: Number(v.sortOrder),
});

/**
 * WhatsApp credit packs (S-25, A-09): super admin and admin see them; only
 * the super admin edits. A price of ₹0 means not on sale. Changing a pack
 * never changes credits bought earlier.
 */
export function WhatsappPacks({ editable, visible }: { editable: boolean; visible: boolean }) {
  const on = useAdminSession().status === 'authenticated';
  const q = useQuery({
    queryKey: ['wa-packs'],
    enabled: on && visible,
    queryFn: () => adminApi.get<{ packs: AdminWhatsappPack[] }>('/admin/whatsapp/packs', { schema: adminWhatsappPackListSchema }),
  });
  const act = useAct();
  const [adding, setAdding] = useState(false);
  if (!visible) return null;

  return (
    <Card className="flex flex-col gap-4 p-5">
      <CardHeader
        title="WhatsApp credit packs"
        action={
          editable && !adding ? (
            <Button size="sm" variant="soft" leftIcon={<Plus className="size-4" />} onClick={() => setAdding(true)}>
              New pack
            </Button>
          ) : undefined
        }
      />
      <p className="text-muted text-sm">Owners buy these for order alerts (1 alert = 1 credit). Prices are excl. GST; ₹0 = not on sale. Changing a pack never changes credits bought earlier.</p>
      {q.isPending ? (
        <Skeleton className="h-24" />
      ) : q.isError ? (
        <ErrorState onRetry={() => void q.refetch()} />
      ) : (
        <div className="flex flex-col gap-3">
          {q.data.packs.map((p) => (
            <PackRow key={p.id} pack={p} editable={editable} onSave={(patch) => act(() => adminApi.patch(`/admin/whatsapp/packs/${p.code}`, patch), ['wa-packs'], 'Pack saved').then(() => undefined)} />
          ))}
          {q.data.packs.length === 0 && !adding && <p className="text-muted text-sm">No packs yet.</p>}
          {adding && (
            <PackRow
              pack={null}
              editable
              onCancel={() => setAdding(false)}
              onSave={async (body) => {
                await act(() => adminApi.post('/admin/whatsapp/packs', body), ['wa-packs'], 'Pack added');
                setAdding(false);
              }}
            />
          )}
        </div>
      )}
    </Card>
  );
}

function PackRow({
  pack,
  editable,
  onSave,
  onCancel,
}: {
  pack: AdminWhatsappPack | null;
  editable: boolean;
  onSave: (body: UpdateWhatsappPackInput & Partial<CreateWhatsappPackInput>) => Promise<void>;
  onCancel?: () => void;
}) {
  const form = useForm<PackValues>({ mode: 'onBlur', reValidateMode: 'onBlur',
    defaultValues: {
      code: pack?.code ?? '',
      name: pack?.name ?? '',
      credits: String(pack?.credits ?? ''),
      price: pack ? String(pack.price / 100) : '0',
      isActive: pack?.isActive ?? true,
      sortOrder: String(pack?.sortOrder ?? 0),
    },
  });
  const { register, formState } = form;
  return (
    <form
      noValidate
      className="border-line rounded-card flex flex-col gap-3 border p-3"
      onSubmit={form.handleSubmit(async (v) => {
        try {
          await onSave(pack ? toBody(v) : { code: v.code.trim(), ...toBody(v) });
          if (pack) form.reset(v);
        } catch (e) {
          if (isApiError(e, 'WHATSAPP_PACK_EXISTS')) form.setError('code', { message: 'A pack with this code already exists.' }, { shouldFocus: true });
          else applyServerError(form, e);
        }
      })}
    >
      <fieldset disabled={!editable} className="min-w-0 grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
        <Field label="Code" required error={formState.errors.code?.message} hint={pack ? undefined : 'a-z, 0-9, _'}>
          {(f) => <Input icon={<Hash />} {...f} readOnly={!!pack} maxLength={40} {...register('code')} />}
        </Field>
        <Field label="Name" required error={formState.errors.name?.message} className="lg:col-span-2">
          {(f) => <Input icon={<Package />} {...f} maxLength={60} {...register('name')} />}
        </Field>
        <Field label="Credits" required error={formState.errors.credits?.message}>
          {(f) => <Input icon={<MessageCircle />} {...f} type="number" inputMode="numeric" min={1} {...register('credits')} />}
        </Field>
        <Field label="Price ₹ (excl. GST)" required error={formState.errors.price?.message}>
          {(f) => <Input icon={<IndianRupee />} {...f} type="number" inputMode="decimal" min={0} step="0.01" {...register('price')} />}
        </Field>
        <Field label="Order" optional error={formState.errors.sortOrder?.message}>
          {(f) => <Input icon={<ArrowUpDown />} {...f} type="number" inputMode="numeric" min={0} max={100} {...register('sortOrder')} />}
        </Field>
      </fieldset>
      <div className="flex flex-wrap items-center gap-3">
        <Checkbox label="On sale" disabled={!editable} {...register('isActive')} />
        {pack && (
          <span className="text-muted text-sm">
            {pack.buyable ? <Badge tone="success">Buyable · {rupees(pack.priceWithGst)} incl. GST</Badge> : <Badge>Not buyable</Badge>}
          </span>
        )}
        {editable && (
          <div className="ml-auto flex gap-2">
            {onCancel && (
              <Button variant="ghost" size="sm" onClick={onCancel}>
                Cancel
              </Button>
            )}
            <Button type="submit" size="sm" loading={formState.isSubmitting} disabled={!!pack && !formState.isDirty}>
              {pack ? 'Save' : 'Add pack'}
            </Button>
          </div>
        )}
      </div>
      <FormError errors={formState.errors} />
    </form>
  );
}

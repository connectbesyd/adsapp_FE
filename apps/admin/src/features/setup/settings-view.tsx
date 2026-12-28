'use client';

import { type AdminRole, type PlatformSettings } from '@adsapp/shared';
import { Button, Card, Field, Input, OptionList, StickyActionBar, Switch, useUnsavedChangesWarning } from '@adsapp/ui';
import { Hash, IndianRupee } from 'lucide-react';
import { Controller, useForm } from 'react-hook-form';
import { FormError } from '@/components/form-error';
import { PageHeader } from '@/components/page-header';
import { applyServerError } from '@/lib/forms';
import { type SettingField, type SettingGroup } from './setting-groups';

function toForm(f: SettingField, value: number | boolean): string | boolean {
  if (f.kind === 'switch') return Boolean(value);
  return String(f.kind === 'rupees' ? Number(value) / 100 : value);
}
function fromForm(f: SettingField, value: string | boolean): number | boolean {
  if (f.kind === 'switch') return Boolean(value);
  return f.kind === 'rupees' ? Math.round(Number(value) * 100) : Number(value);
}

/**
 * One group of platform settings (A-09), a page of its own under Settings in the menu. Saves only
 * what changed. Only the super admin edits; everyone else views. The server checks every value again.
 */
export function SettingsView({
  group,
  settings,
  role,
  onSave,
}: {
  group: SettingGroup;
  settings: PlatformSettings;
  role: AdminRole;
  onSave: (s: Partial<PlatformSettings>) => Promise<void>;
}) {
  const editable = role === 'super_admin';
  // A setting the API doesn't send yet (it is deployed after the panel) is left out, or its empty box would block saving the rest.
  const fields = group.fields.filter((f) => settings[f.key] !== undefined);
  const form = useForm<Record<string, string | boolean>>({
    mode: 'onBlur',
    reValidateMode: 'onBlur',
    defaultValues: Object.fromEntries(fields.map((f) => [f.key, toForm(f, settings[f.key])])),
  });
  const { errors, isDirty, isSubmitting } = form.formState;
  useUnsavedChangesWarning(isDirty);
  const switches = fields.filter((f) => f.kind === 'switch');
  return (
    <div className="flex flex-col gap-4">
      <PageHeader title={group.title} subtitle={editable ? group.about : `${group.about} Only the super admin can change this.`} />
      <form
        noValidate
        className="flex flex-col gap-4"
        onSubmit={form.handleSubmit(async (v) => {
          const patch: Record<string, unknown> = {};
          for (const f of fields) {
            if (v[f.key] === undefined) continue;
            const next = fromForm(f, v[f.key]!);
            if (next !== settings[f.key]) patch[f.key] = next;
          }
          if (Object.keys(patch).length === 0) return form.reset(v);
          try {
            await onSave(patch as Partial<PlatformSettings>);
            form.reset(v);
          } catch (e) {
            applyServerError(form, e);
          }
        })}
      >
        <fieldset disabled={!editable} className="min-w-0">
          <Card className="flex flex-col gap-4 p-4 sm:p-5">
            {switches.length > 0 && (
              <OptionList>
                {switches.map((f) => (
                  <Controller
                    key={f.key}
                    control={form.control}
                    name={f.key}
                    render={({ field }) => <Switch label={f.label} disabled={!editable} checked={!!field.value} onChange={field.onChange} />}
                  />
                ))}
              </OptionList>
            )}
            <div className="grid items-end gap-4 sm:grid-cols-2 xl:grid-cols-3 [&>*]:min-w-0">
              {fields
                .filter((f) => f.kind !== 'switch')
                .map((f) => (
                  <Field key={f.key} label={f.label} required error={errors[f.key]?.message as string | undefined}>
                    {(p) => (
                      <Input
                        icon={f.kind === 'rupees' ? <IndianRupee /> : <Hash />}
                        {...p}
                        type="number"
                        min={0}
                        step={f.step ?? (f.kind === 'rupees' ? 0.01 : 1)}
                        {...form.register(f.key)}
                      />
                    )}
                  </Field>
                ))}
            </div>
          </Card>
        </fieldset>
        <FormError errors={errors} />
        {editable && (
          <StickyActionBar className="items-center">
            <p className="text-muted flex-1 text-sm max-sm:hidden">{isDirty ? 'You have changes that are not saved.' : 'Everything is saved.'}</p>
            <Button type="submit" className="max-sm:flex-1" loading={isSubmitting} disabled={!isDirty}>
              Save settings
            </Button>
          </StickyActionBar>
        )}
      </form>
    </div>
  );
}

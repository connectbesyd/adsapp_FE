'use client';

import {
  bookAppointmentSchema,
  type PatientDetailsInput,
  type PatientGender,
  type VisitType,
} from '@adsapp/shared';
import {
  Button,
  cn,
  Field,
  FieldLabel,
  Input,
  PrefixInput,
  Segmented,
  Sheet,
  Textarea,
} from '@adsapp/ui';
import { Cake } from 'lucide-react';
import { User } from '@/components/solid-icons';
import { useId } from 'react';
import { type Path, useForm, useWatch } from 'react-hook-form';
import { FormError } from '@/components/form-error';
import { applyServerError } from '@/lib/forms';
import { GENDER_LABEL, VISIT_LABEL } from './patient';

/** What the booking sends besides the session: who comes, and the patient's details at clinics. */
export interface BookValues {
  name: string;
  phone: string;
  patient?: PatientDetailsInput;
}

interface FormValues {
  name: string;
  phone: string;
  patient: {
    forSelf: boolean;
    age: string;
    gender: PatientGender | '';
    visitType: VisitType | '';
    reason: string;
  };
}

/**
 * The details sheet of Book a token (owner's design, 21 Dec 2026): a bottom sheet on phones,
 * a dialog on laptops. Shops that ask for patient details (clinics) get "Patient details":
 * who it's for, name, age, gender, phone, first visit or follow-up and the reason; other
 * shops get "Your details" with name and phone only. Checked with the shared schema first;
 * the server decides (age required at clinics) and its errors land on the fields.
 */
export function BookSheet({
  open,
  onClose,
  clinic,
  context,
  defaults,
  dismissible,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  /** The shop asks for patient details. */
  clinic: boolean;
  /** "Dr Kiran · Tue, 22 Dec · 9 AM – 11 PM". */
  context: string;
  defaults: { name: string; phone: string };
  dismissible: boolean;
  /** Throws the server's error when the booking fails. */
  onSubmit: (v: BookValues) => Promise<void>;
}) {
  const formId = useId();
  const empty: FormValues = {
    ...defaults,
    patient: { forSelf: true, age: '', gender: '', visitType: 'first', reason: '' },
  };
  // The profile can arrive after the first render (a guest logs in from this sheet): fill
  // what the customer hasn't typed, and keep the sheet open.
  const form = useForm<FormValues>({
    mode: 'onBlur',
    reValidateMode: 'onBlur',
    defaultValues: empty,
    values: empty,
    resetOptions: { keepDirtyValues: true },
  });
  const { register, handleSubmit, formState, setError, setValue, getValues, control } = form;
  const patient = useWatch({ control, name: 'patient' });

  function values(v: FormValues): BookValues {
    const p = v.patient;
    return {
      name: v.name,
      phone: v.phone,
      ...(clinic && {
        patient: {
          forSelf: p.forSelf,
          age: p.age.trim() === '' ? Number.NaN : Number(p.age),
          gender: p.gender || undefined,
          visitType: p.visitType || undefined,
          reason: p.reason,
        },
      }),
    };
  }

  /** The shared schema's check; the caller adds the shop, queue and session. */
  function check(v: BookValues): boolean {
    const r = bookAppointmentSchema.pick({ name: true, phone: true, patient: true }).safeParse(v);
    if (r.success) return true;
    for (const i of r.error.issues) {
      const path = i.path.join('.');
      const message = path === 'patient.age' ? "Enter the patient's age (0–120)." : i.message;
      if (['name', 'phone'].includes(path) || path.startsWith('patient.')) {
        setError(path as Path<FormValues>, { message });
      }
    }
    return false;
  }

  const submit = handleSubmit(async (v) => {
    const out = values(v);
    if (!check(out)) return;
    try {
      await onSubmit(out);
    } catch (e) {
      applyServerError(form, e, {
        SESSION_FULL: 'That session just filled up. Pick another.',
        OWN_SHOP_APPOINTMENT: "You can't book at your own shop.",
      });
    }
  });

  function forWhom(self: boolean) {
    const name = getValues('name');
    setValue('patient.forSelf', self);
    // Someone else: start from an empty name; back to myself: the profile's name again.
    if (!self && name === defaults.name) setValue('name', '');
    if (self && name.trim() === '') setValue('name', defaults.name);
  }

  const who = clinic ? 'clinic' : 'shop';
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={clinic ? 'Patient details' : 'Your details'}
      description={context}
      dismissible={dismissible}
      footer={
        <div className="flex w-full flex-col items-center gap-2">
          <Button type="submit" form={formId} size="lg" block loading={formState.isSubmitting}>
            Get my token
          </Button>
          <p className="text-muted text-xs">Only the {who} sees these details.</p>
        </div>
      }
    >
      <form id={formId} noValidate onSubmit={submit} className="flex flex-col gap-4">
        {clinic && (
          <div className="flex flex-col gap-2">
            <FieldLabel>Who is this token for?</FieldLabel>
            <Segmented
              label="Who is this token for?"
              value={patient.forSelf ? 'self' : 'other'}
              onChange={(v) => forWhom(v === 'self')}
              className="grid w-full grid-cols-2 [&>label]:h-11"
              options={[
                { value: 'self', label: 'Myself' },
                { value: 'other', label: 'Someone else' },
              ]}
            />
          </div>
        )}
        <Field
          label={clinic ? (patient.forSelf ? 'Your name' : "Patient's name") : 'Who is coming'}
          required
          error={formState.errors.name?.message}
        >
          {(p) => (
            <Input
              {...p}
              icon={<User />}
              autoComplete={patient.forSelf ? 'name' : 'off'}
              placeholder="Full name"
              maxLength={60}
              {...register('name')}
            />
          )}
        </Field>
        {clinic && (
          // Two equal halves on laptops; on phones three gender buttons need the full width.
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Age" required error={formState.errors.patient?.age?.message}>
              {(p) => (
                <Input
                  icon={<Cake />}
                  {...p}
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={120}
                  placeholder="Years"
                  {...register('patient.age')}
                />
              )}
            </Field>
            <Choices
              label="Gender"
              optional
              value={patient.gender}
              // Optional: tapping the chosen one again clears it.
              onChange={(g) => setValue('patient.gender', g === patient.gender ? '' : g)}
              options={(['male', 'female', 'other'] as const).map((g) => ({
                value: g,
                label: GENDER_LABEL[g],
              }))}
            />
          </div>
        )}
        <Field
          label="Phone"
          required
          hint={
            clinic
              ? 'The clinic calls this number when your token is near.'
              : 'The shop may call this number.'
          }
          error={formState.errors.phone?.message}
        >
          {(p) => (
            <PrefixInput
              {...p}
              prefix="+91"
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              maxLength={14}
              {...register('phone')}
            />
          )}
        </Field>
        {clinic && (
          <>
            <Choices
              label="Visit type"
              value={patient.visitType}
              onChange={(t) => setValue('patient.visitType', t)}
              options={(['first', 'follow_up'] as const).map((t) => ({
                value: t,
                label: VISIT_LABEL[t],
              }))}
            />
            <Field
              label="Reason for visit"
              optional
              error={formState.errors.patient?.reason?.message}
            >
              {(p) => (
                <Textarea
                  {...p}
                  rows={2}
                  maxLength={200}
                  placeholder="e.g. Fever for 2 days"
                  {...register('patient.reason')}
                />
              )}
            </Field>
          </>
        )}
        <FormError errors={formState.errors} />
      </form>
    </Sheet>
  );
}

/** A row of equal toggle buttons (gender, visit type). */
function Choices<T extends string>({
  label,
  value,
  onChange,
  options,
  optional,
}: {
  label: string;
  optional?: boolean;
  value: T | '';
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
}) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <FieldLabel optional={optional}>{label}</FieldLabel>
      <div
        role="group"
        aria-label={label}
        className="grid gap-2"
        style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
      >
        {options.map((o) => {
          const on = o.value === value;
          return (
            <button
              key={o.value}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(o.value)}
              className={cn(
                'rounded-field h-13 truncate border px-2 text-sm font-bold transition-[border-color,background-color,box-shadow]',
                on
                  ? 'border-primary bg-primary-soft text-primary-ink ring-primary ring-1'
                  : 'border-field bg-surface text-ink hover:bg-subtle',
              )}
            >
              {o.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

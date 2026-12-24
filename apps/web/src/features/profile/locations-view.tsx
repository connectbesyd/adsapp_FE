'use client';

import {
  MAX_SAVED_LOCATIONS,
  type SavedLocation,
  savedLocationInputSchema,
  type SavedLocationInput,
} from '@adsapp/shared';
import {
  Badge,
  Button,
  Card,
  Checkbox,
  ConfirmDialog,
  EmptyState,
  Field,
  FieldError,
  Input,
  Notice,
  Sheet,
} from '@adsapp/ui';
import { standardSchemaResolver } from '@hookform/resolvers/standard-schema';
import { Crosshair, Landmark, MapIcon, Pencil, Plus, Trash2 } from 'lucide-react';
import { Home, House, MapPin, Tag } from '@/components/solid-icons';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { FormError } from '@/components/form-error';
import { PageHeader } from '@/components/page-header';
import { applyServerError } from '@/lib/forms';
import { currentPosition, useBrowseLocation } from '@/lib/location';
import { usePlaceName } from '@/queries/community';

/** Saved locations (U-02, U-18): browse from them and deliver to them. */
export function LocationsView({
  locations,
  startAdding,
  onSave,
  onDelete,
}: {
  locations: SavedLocation[];
  startAdding?: boolean;
  onSave: (values: SavedLocationInput, id: string | null) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}) {
  const [editing, setEditing] = useState<SavedLocation | 'new' | null>(startAdding ? 'new' : null);
  const [deleting, setDeleting] = useState<SavedLocation | null>(null);
  const [busy, setBusy] = useState(false);
  const full = locations.length >= MAX_SAVED_LOCATIONS;

  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <PageHeader
        title="Saved locations"
        subtitle="Browse near them, and use them as delivery addresses."
        back={{ href: '/profile', label: 'Back to profile' }}
        actions={
          !full && (
            <Button leftIcon={<Plus className="size-4" />} onClick={() => setEditing('new')}>
              Add
            </Button>
          )
        }
      />
      {full && (
        <Notice tone="info">
          You have {MAX_SAVED_LOCATIONS} saved locations, the most allowed. Delete one to add
          another.
        </Notice>
      )}
      {locations.length === 0 ? (
        <Card>
          <EmptyState
            icon={<MapPin className="size-6" />}
            title="No saved locations"
            body="Save Home or Work to browse there quickly and to get deliveries."
            action={<Button onClick={() => setEditing('new')}>Add a location</Button>}
          />
        </Card>
      ) : (
        <Card className="divide-line flex flex-col divide-y">
          {locations.map((l) => (
            <div key={l.id} className="flex items-start gap-3 p-4 sm:p-[18px]">
              <span className="bg-accent-soft text-accent-ink flex size-10 shrink-0 items-center justify-center rounded-full">
                <Home className="size-5" aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2 font-semibold">
                  {l.label} {l.isDefault && <Badge tone="primary">Default</Badge>}
                </p>
                <p className="text-muted text-sm">
                  {[l.line, l.landmark, l.area, l.pincode].filter(Boolean).join(', ') ||
                    'Only a map pin — add the address for deliveries'}
                </p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                leftIcon={<Pencil className="size-4" />}
                onClick={() => setEditing(l)}
              >
                Edit
              </Button>
              <Button
                variant="ghost"
                size="sm"
                aria-label={`Delete ${l.label}`}
                onClick={() => setDeleting(l)}
              >
                <Trash2 className="text-danger size-4" />
              </Button>
            </div>
          ))}
        </Card>
      )}

      <Sheet
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing === 'new' ? 'Add a location' : 'Edit location'}
      >
        {editing && (
          <LocationForm
            initial={editing === 'new' ? null : editing}
            onSubmit={async (v) => {
              await onSave(v, editing === 'new' ? null : editing.id);
              setEditing(null);
            }}
          />
        )}
      </Sheet>
      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        title={`Delete “${deleting?.label}”?`}
        confirmLabel="Delete"
        tone="danger"
        loading={busy}
        onConfirm={() => {
          if (!deleting) return;
          setBusy(true);
          void onDelete(deleting.id).finally(() => {
            setBusy(false);
            setDeleting(null);
          });
        }}
      />
    </div>
  );
}

export function LocationForm({
  initial,
  onSubmit,
  submitLabel = 'Save location',
}: {
  initial: SavedLocation | null;
  onSubmit: (v: SavedLocationInput) => Promise<void>;
  submitLabel?: string;
}) {
  const browse = useBrowseLocation();
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const form = useForm<SavedLocationInput>({
    mode: 'onBlur',
    reValidateMode: 'onBlur',
    resolver: standardSchemaResolver(savedLocationInputSchema),
    defaultValues: initial
      ? { ...initial }
      : {
          label: '',
          lat: undefined as unknown as number,
          lng: undefined as unknown as number,
          line: '',
          landmark: '',
          area: '',
          pincode: '',
          isDefault: false,
        },
  });
  const { register, handleSubmit, formState, setValue, control } = form;
  const [lat, lng] = useWatch({ control, name: ['lat', 'lng'] });
  const pinned = Number.isFinite(lat) && Number.isFinite(lng);
  const pinName = usePlaceName(pinned ? { lat, lng } : null);

  async function pinFromGps() {
    setLocating(true);
    setGpsError(null);
    try {
      const p = await currentPosition();
      setValue('lat', p.lat, { shouldValidate: true });
      setValue('lng', p.lng, { shouldValidate: true });
    } catch (e) {
      setGpsError((e as Error).message);
    } finally {
      setLocating(false);
    }
  }

  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={handleSubmit(async (v) => {
        try {
          await onSubmit(v);
        } catch (e) {
          applyServerError(form, e, {
            LOCATION_LIMIT_REACHED: 'You already have 10 saved locations.',
          });
        }
      })}
    >
      <Field
        label="Name"
        required
        hint="Home, Work, Mom's place…"
        error={formState.errors.label?.message}
      >
        {(p) => <Input icon={<Tag />} {...p} maxLength={30} {...register('label')} />}
      </Field>
      <div className="flex flex-col gap-2">
        <span className="text-ink text-sm font-bold">Map pin</span>
        {pinned ? (
          <p className="rounded-control bg-success-soft text-success flex items-center gap-2 px-3 py-2.5 text-sm">
            <MapPin className="size-4" aria-hidden /> Pin set:{' '}
            {pinName ?? `${lat.toFixed(5)}, ${lng.toFixed(5)}`}
          </p>
        ) : (
          <p className="text-muted text-sm">
            Stand at the place and use your location, or use the area you're browsing.
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <Button
            variant="soft"
            size="sm"
            loading={locating}
            leftIcon={<Crosshair className="size-4" />}
            onClick={() => void pinFromGps()}
          >
            Use my current location
          </Button>
          {browse.location && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setValue('lat', browse.location!.lat, { shouldValidate: true });
                setValue('lng', browse.location!.lng, { shouldValidate: true });
              }}
            >
              Use “{browse.location.label}”
            </Button>
          )}
        </div>
        {(gpsError || formState.errors.lat) && (
          <FieldError>{gpsError ?? 'Set the map pin'}</FieldError>
        )}
      </div>
      <Field label="House, flat, street" optional error={formState.errors.line?.message}>
        {(p) => (
          <Input
            icon={<House />}
            {...p}
            autoComplete="address-line1"
            maxLength={200}
            {...register('line')}
          />
        )}
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Area" optional error={formState.errors.area?.message}>
          {(p) => (
            <Input
              icon={<MapIcon />}
              {...p}
              autoComplete="address-level3"
              maxLength={80}
              {...register('area')}
            />
          )}
        </Field>
        <Field label="PIN code" optional error={formState.errors.pincode?.message}>
          {(p) => (
            <Input
              icon={<MapPin />}
              {...p}
              inputMode="numeric"
              autoComplete="postal-code"
              maxLength={6}
              {...register('pincode')}
            />
          )}
        </Field>
      </div>
      <Field label="Landmark" optional error={formState.errors.landmark?.message}>
        {(p) => <Input icon={<Landmark />} {...p} maxLength={100} {...register('landmark')} />}
      </Field>
      <Checkbox label="Make this my default location" {...register('isDefault')} />
      <FormError errors={formState.errors} />
      <Button type="submit" size="lg" block loading={formState.isSubmitting}>
        {submitLabel}
      </Button>
    </form>
  );
}

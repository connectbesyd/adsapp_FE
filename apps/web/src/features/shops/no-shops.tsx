'use client';

import { type TokenAlertPlace } from '@adsapp/shared';
import { Button, Card } from '@adsapp/ui';
import { Check } from 'lucide-react';
import { locationStore, type Radius } from '@/lib/location';
import { useTokenAlert } from '@/queries/actions';

/**
 * No shop in this distance (owner's design, 27 Dec 2026): look further, or, on Book a token, be
 * told when one starts (U-41). `alertAt` is the place to watch; leave it out for no such button.
 */
export function NoShops({
  title,
  further,
  alertAt,
}: {
  title: string;
  /** The next distance people can browse; undefined at the largest. */
  further: Radius | undefined;
  alertAt?: TokenAlertPlace;
}) {
  const body = further
    ? alertAt
      ? 'Look a little further, or we’ll tell you when one starts.'
      : 'Look a little further.'
    : alertAt
      ? 'We’ll tell you when one starts.'
      : 'Try another place.';
  return (
    <Card className="flex flex-col items-center px-5 py-9 text-center">
      <h2 className="text-lg leading-6 font-extrabold text-balance sm:text-xl sm:leading-7">
        {title}
      </h2>
      <p className="text-muted mt-1.5 text-sm">{body}</p>
      {(further || alertAt) && (
        <div className="mt-5 flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row">
          {further && (
            <Button variant="accent" onClick={() => locationStore.setRadius(further)}>
              Search within {further} km
            </Button>
          )}
          {alertAt && <TellMeButton place={alertAt} />}
        </div>
      )}
    </Card>
  );
}

/** "Tell me when one starts" (U-41); tapping again turns it off. */
function TellMeButton({ place }: { place: TokenAlertPlace }) {
  const alert = useTokenAlert(place);
  return (
    <Button
      variant={alert.on ? 'soft' : 'outline'}
      loading={alert.busy}
      aria-pressed={alert.on}
      leftIcon={alert.on && <Check className="size-4" strokeWidth={2.5} aria-hidden />}
      onClick={alert.toggle}
    >
      {alert.on ? 'We’ll tell you' : 'Tell me when one starts'}
    </Button>
  );
}

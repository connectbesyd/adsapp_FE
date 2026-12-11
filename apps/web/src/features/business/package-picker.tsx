'use client';

import { PLAN_RANK, type PlanList, type PublicPackage } from '@adsapp/shared';
import { Button, Card, Segmented, Sheet, Switch } from '@adsapp/ui';
import { type ReactNode, useState } from 'react';
import { PackageCard, PackageGroups } from './package-cards';

/**
 * Package picker (UX P1-6): a level, then "+ Appointments" and "+ Delivery",
 * then one card for the package that matches, instead of ten cards. "Compare
 * all" opens every package in a sheet.
 */
export function PackagePicker({
  plans,
  current,
  action,
}: {
  plans: PlanList;
  /** The shop's package code (billing screen). */
  current?: string;
  action?: (p: PublicPackage) => ReactNode;
}) {
  const levels = [...plans.plans]
    .sort((a, b) => PLAN_RANK[a.code] - PLAN_RANK[b.code])
    .filter((l) => plans.packages.some((p) => p.planCode === l.code));
  const currentPkg = plans.packages.find((p) => p.code === current);
  const [level, setLevel] = useState(currentPkg?.planCode ?? levels.find((l) => l.code !== 'free')?.code ?? levels[0]?.code);
  const [appointments, setAppointments] = useState(currentPkg?.includesAppointments ?? false);
  const [delivery, setDelivery] = useState(currentPkg?.includesDelivery ?? false);
  const [compare, setCompare] = useState(false);

  const inLevel = plans.packages.filter((p) => p.planCode === level);
  const exists = (a: boolean, d: boolean) => inLevel.some((p) => p.includesAppointments === a && p.includesDelivery === d);
  // The closest package that exists for the choices (a level may not offer every combination).
  const pkg =
    inLevel.find((p) => p.includesAppointments === appointments && p.includesDelivery === delivery) ??
    inLevel.find((p) => p.includesAppointments === appointments) ??
    inLevel.find((p) => p.includesDelivery === delivery) ??
    inLevel[0];
  const a = pkg?.includesAppointments ?? false;
  const d = pkg?.includesDelivery ?? false;

  if (levels.length === 0 || !level) return null;
  return (
    <div className="flex flex-col gap-4">
      <Card className="flex flex-col gap-4 p-4 sm:p-5">
        <Segmented
          label="Package level"
          value={level}
          onChange={setLevel}
          className="w-full [&>label]:flex-1"
          options={levels.map((l) => ({ value: l.code, label: l.name }))}
        />
        <div className="flex flex-col divide-y divide-line">
          <Switch
            label="+ Appointments"
            description={exists(!a, d) || a ? 'Customers book a token' : `Not available with ${levels.find((l) => l.code === level)?.name ?? 'this level'}`}
            checked={a}
            disabled={!exists(!a, d)}
            onChange={setAppointments}
          />
          <Switch
            label="+ Delivery"
            description={exists(a, !d) || d ? 'Home-delivery orders and store items' : `Not available with ${levels.find((l) => l.code === level)?.name ?? 'this level'}`}
            checked={d}
            disabled={!exists(a, !d)}
            onChange={setDelivery}
          />
        </div>
      </Card>
      {pkg && (
        <PackageCard
          pkg={pkg}
          current={pkg.code === current}
          compareTo={currentPkg && currentPkg.code !== pkg.code ? currentPkg : undefined}
          gstPercent={plans.gstPercent}
          action={action?.(pkg)}
        />
      )}
      <Button variant="ghost" className="self-center text-primary-ink" onClick={() => setCompare(true)}>
        Compare all packages
      </Button>
      <Sheet open={compare} onClose={() => setCompare(false)} title="All packages" description={`Per month plus ${plans.gstPercent}% GST.`} size="lg">
        <div className="pb-5">
          <PackageGroups plans={plans} current={current} />
        </div>
      </Sheet>
    </div>
  );
}

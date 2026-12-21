import { type PatientDetails, type PatientGender, type VisitType } from '@adsapp/shared';

/** Patient details (21 Dec 2026): what the booking sheet and the token board call each value. */
export const GENDER_LABEL: Record<PatientGender, string> = {
  male: 'Male',
  female: 'Female',
  other: 'Other',
};

export const VISIT_LABEL: Record<VisitType, string> = {
  first: 'First visit',
  follow_up: 'Follow-up',
};

/** "7 yrs · Female · First visit · Booked by someone else" for the token board. */
export function patientLine(p: PatientDetails): string {
  return [
    `${p.age} ${p.age === 1 ? 'yr' : 'yrs'}`,
    p.gender && GENDER_LABEL[p.gender],
    p.visitType && VISIT_LABEL[p.visitType],
    !p.forSelf && 'Booked by someone else',
  ]
    .filter(Boolean)
    .join(' · ');
}

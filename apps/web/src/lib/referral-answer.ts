/**
 * The answer to "Did someone refer you?" while a shop is being registered: kept in this tab until
 * the shop is created, so a reload doesn't ask again. Tied to the account, so the next person on
 * this device is asked themselves.
 */
const KEY = 'adsapp.shop-referral';

export interface ReferralAnswer {
  userId: string;
  /** null = skipped. */
  code: string | null;
}

export function readReferral(): ReferralAnswer | null {
  try {
    const v = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as ReferralAnswer | null;
    return v && typeof v.userId === 'string' ? { userId: v.userId, code: v.code ?? null } : null;
  } catch {
    return null; // server rendering, private mode, or something unreadable
  }
}

export function saveReferral(answer: ReferralAnswer | null): void {
  try {
    if (answer) sessionStorage.setItem(KEY, JSON.stringify(answer));
    else sessionStorage.removeItem(KEY);
  } catch {
    // No storage: the page still has it in memory.
  }
}

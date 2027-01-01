import { rupees } from '@/lib/format';

/** "on bills above ₹999": how the coupon form's automatic title ends. */
export const onBillsAbove = (minBill: number) => `on bills above ${rupees(minBill)}`;

/**
 * "Minimum bill ₹999" for a coupon (paise), or null when it has none, or when the title next to it
 * already says so.
 */
export function minBillNote(minBill: number | null | undefined, title = ''): string | null {
  if (!minBill || title.trim().toLowerCase().endsWith(onBillsAbove(minBill))) return null;
  return `Minimum bill ${rupees(minBill)}`;
}

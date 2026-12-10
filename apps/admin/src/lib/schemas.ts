import { type ResponseSchema } from '@adsapp/api';

/** A response schema for a bare JSON array of items (contract check only). */
export function arrayOf<T>(item: { safeParse(d: unknown): { success: boolean; error?: { issues: unknown[] } } }): ResponseSchema<T[]> {
  return {
    safeParse(data: unknown) {
      if (!Array.isArray(data)) return { success: false, error: { issues: ['expected an array'] } };
      const issues = data.flatMap((d, i) => {
        const r = item.safeParse(d);
        return r.success ? [] : [{ index: i, issues: r.error?.issues }];
      });
      return issues.length ? { success: false, error: { issues } } : { success: true };
    },
  };
}

/** A response schema for `{ [key]: item[] }`, e.g. `{ offers: OwnerOffer[] }`. */
export function listOf<K extends string, T>(key: K, item: { safeParse(d: unknown): { success: boolean; error?: { issues: unknown[] } } }): ResponseSchema<Record<K, T[]>> {
  const inner = arrayOf<T>(item);
  return {
    safeParse(data: unknown) {
      const v = data && typeof data === 'object' ? (data as Record<string, unknown>)[key] : undefined;
      return inner.safeParse(v);
    },
  };
}

import { useSyncExternalStore } from 'react';

/**
 * What was last looked up, shared by the header's search box and the Look-up page. Kept in
 * memory, never in the address: a phone number or email in a URL would end up in the browser's
 * history and in server logs.
 */
let query = '';
const listeners = new Set<() => void>();

export const lookupStore = {
  set(next: string) {
    if (next === query) return;
    query = next;
    listeners.forEach((l) => l());
  },
};

export function useLookupText(): string {
  return useSyncExternalStore(
    (onChange) => {
      listeners.add(onChange);
      return () => listeners.delete(onChange);
    },
    () => query,
    () => '',
  );
}

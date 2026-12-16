/**
 * The last few search terms, kept on this device for the search box. They are
 * cleared when the customer logs out (useClearCacheOnSessionChange), so the
 * next person on a shared phone doesn't see them.
 */
const KEY = 'adsapp.recentSearches';
const KEEP = 6;
/** The API needs 2–60 characters. */
const MIN = 2;
const MAX = 60;

export function readRecentSearches(): string[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string').slice(0, KEEP) : [];
  } catch {
    return [];
  }
}

export function saveRecentSearch(term: string): void {
  const t = term.trim().slice(0, MAX);
  if (t.length < MIN) return;
  const next = [t, ...readRecentSearches().filter((r) => r.toLowerCase() !== t.toLowerCase())].slice(0, KEEP);
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Private mode or full storage: recent searches are a nicety.
  }
}

export function clearRecentSearches(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Storage blocked: nothing was saved either.
  }
}

import { ACTIVITY_ACTIONS, closestTo } from '@adsapp/shared';
import { type Suggestion } from '@/components/suggest-box';
import { words } from '@/components/status';

/** "shop.package_change" → "shop". */
const kindOf = (action: string) => action.slice(0, action.indexOf('.'));

/** Every logged action by what it is about, each group led by the whole group ("shop."). */
const ALL: Suggestion[] = [...new Set(ACTIVITY_ACTIONS.map(kindOf))].flatMap((kind) => {
  const group = words(kind);
  const own = ACTIVITY_ACTIONS.filter((a) => kindOf(a) === kind).map((a) => ({ key: a as string, label: a as string, group }));
  return own.length > 1 ? [{ key: `${kind}.`, label: `${kind}.`, sub: `Everything under ${group.toLowerCase()}`, group }, ...own] : own;
});

/** The actions with the typed text in them, else those spelled nearly like it. */
export function suggestActions(text: string): Suggestion[] {
  const typed = text.trim().toLowerCase();
  if (!typed) return ALL;
  const hits = ALL.filter((a) => a.key.includes(typed.replace(/\s+/g, '_')));
  if (hits.length > 0) return hits;
  return closestTo(typed, ALL, (a) => a.key)
    .slice(0, 6)
    .map((a) => ({ ...a, group: 'Did you mean' }));
}

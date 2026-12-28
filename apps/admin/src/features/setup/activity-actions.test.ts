import { describe, expect, it } from 'vitest';
import { suggestActions } from './activity-actions';

const keys = (text: string) => suggestActions(text).map((a) => a.key);

describe('suggestActions', () => {
  it('lists every action before anything is typed, the whole group first', () => {
    const all = keys('');
    expect(all).toContain('order.status');
    expect(all.indexOf('shop.')).toBe(all.indexOf('shop.approve') - 1);
  });

  it('finds a word anywhere in the action', () => {
    expect(keys('suspend')).toEqual(['content.suspend', 'moderation.suspend', 'moderation.suspend_content', 'shop.suspend']);
    expect(keys('package change')).toEqual(['shop.package_change']);
  });

  it('corrects the spelling only when nothing has the text', () => {
    expect(keys('shop.suspnd')[0]).toBe('shop.suspend');
    expect(suggestActions('refnd')[0]).toMatchObject({ key: 'payment.refund', group: 'Did you mean' });
    expect(keys('zzzz')).toEqual([]);
  });
});

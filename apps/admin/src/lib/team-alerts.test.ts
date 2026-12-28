import { describe, expect, it } from 'vitest';
import { alertHref } from './team-alerts';

const id = '01a2bb7b-62f3-73b7-981d-fb8b7db72131';

describe('where an alert opens', () => {
  it('opens the request, the ticket or the queue it is about', () => {
    expect(alertHref(`/approvals/${id}`)).toBe(`/approvals/${id}`);
    expect(alertHref(`/tickets/${id}`)).toBe(`/tickets/${id}`);
    expect(alertHref(`/moderation?shop=${id}`)).toBe('/moderation');
    expect(alertHref(`/moderation/events?event=${id}`)).toBe('/moderation/events');
    expect(alertHref(`/moderation/videos?video=${id}`)).toBe('/moderation/videos');
  });

  it('sends a creator code to the creators page', () => {
    expect(alertHref(`/creators/codes/${id}/signups`)).toBe('/creators');
  });

  it('opens nothing for a page the panel does not have, or another site', () => {
    for (const link of [null, '', '/orders/1', '/shop/billing', '//evil.example', 'https://evil.example/tickets', `/tickets/${id}/../../x`]) expect(alertHref(link)).toBeNull();
  });
});

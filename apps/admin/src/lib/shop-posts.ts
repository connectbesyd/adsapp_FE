import { type AdminShopPost, type BannerActionInput, type EventModerationAction, type ModerationResolveInput, type ShopPostAction, type VideoActionInput } from '@adsapp/shared';
import { adminApi } from './api';

const CONTENT = { dismiss: 'dismiss', suspend: 'suspend_content', restore: 'restore_content', remove: 'remove_content' } as const;
const PAUSED = { dismiss: 'dismiss', suspend: 'pause', restore: 'restore', remove: 'remove' } as const;
const HIDDEN = { dismiss: 'dismiss', suspend: 'hide', restore: 'restore', remove: 'remove' } as const;

/** The request behind a post's button: every kind keeps its own moderation route, which tells the owner and the reporters. */
export function postRequest(shopId: string, post: Pick<AdminShopPost, 'id' | 'type'>, action: ShopPostAction, note: string): { path: string; body: object } {
  switch (post.type) {
    case 'offer':
    case 'item':
      return { path: `/admin/moderation/shops/${shopId}/resolve`, body: { action: CONTENT[action], note, content: { type: post.type, id: post.id } } satisfies ModerationResolveInput };
    case 'banner':
      // Nobody can report a banner, so there is nothing to dismiss.
      return { path: `/admin/banners/${post.id}/action`, body: { action: PAUSED[action] as BannerActionInput['action'], reason: note } satisfies BannerActionInput };
    case 'event':
      return { path: `/admin/moderation/events/${post.id}/resolve`, body: { action: PAUSED[action] satisfies EventModerationAction, note } };
    case 'video':
      return { path: `/admin/moderation/videos/${post.id}/action`, body: { action: HIDDEN[action], reason: note } satisfies VideoActionInput };
  }
}

export function actOnPost(shopId: string, post: AdminShopPost, action: ShopPostAction, note: string) {
  const { path, body } = postRequest(shopId, post, action, note);
  return adminApi.post(path, body);
}

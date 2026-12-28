import { type ShopMove } from '@/features/shops/shop-actions';
import { adminApi } from './api';

/** Approve a waiting shop, or pause, suspend or restore one (A-04): the owner is told, with the reason for a pause or suspension. */
export function moveShop(id: string, move: ShopMove, reason: string) {
  return adminApi.post(`/admin/shops/${id}/${move}`, { reason: reason || null });
}

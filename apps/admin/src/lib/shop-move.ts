import { adminApi } from './api';

/** Pause, suspend or restore a shop (A-04): the owner is told the reason. */
export function moveShop(id: string, move: 'pause' | 'suspend' | 'restore', reason: string) {
  return adminApi.post(`/admin/shops/${id}/${move}`, { reason: reason || null });
}

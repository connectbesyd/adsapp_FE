import { z } from 'zod';

/**
 * Activity log (A-16, rule 10): who did what, when, with before and after
 * values. Read-only through the API; entries are written by `logActivity`.
 * What a caller sees depends on their role: super admin and admin see all,
 * a manager sees their own and the roles below them, support sees their own.
 */

/**
 * Every action the API logs (`logActivity` takes only these), offered as
 * suggestions in the panel's activity filter. Rows of actions that were
 * removed since stay in the log and can still be typed.
 */
export const ACTIVITY_ACTIONS = [
  'admin.disable',
  'admin.enable',
  'admin.invite',
  'admin.invite_accepted',
  'admin.invite_resent',
  'admin.login',
  'admin.password_reset',
  'admin.password_reset_sent',
  'admin.super_admin.created',
  'admin.super_admin.password_reset',
  'admin.super_admin.replaced',
  'admin.update',
  'appointment.close',
  'appointment.status',
  'appointment_queue.create',
  'appointment_queue.delete',
  'appointment_queue.update',
  'approval.approve',
  'approval.reject',
  'approval.request',
  'banner.approve',
  'banner.pause',
  'banner.reject',
  'banner.remove',
  'banner.restore',
  'category.create',
  'category.update',
  'content.remove',
  'content.restore',
  'content.suspend',
  'creator.approve',
  'creator.block',
  'creator.code_off',
  'creator.code_on',
  'creator.code_replace',
  'creator.payout',
  'creator.payout_cancel',
  'creator.reject',
  'creator.restore',
  'creator.revoke',
  'creator_code.void_signups',
  'crm.event.resend',
  'event.dismiss',
  'event.pause',
  'event.remove',
  'event.restore',
  'moderation.dismiss',
  'moderation.pause',
  'moderation.remove_content',
  'moderation.restore',
  'moderation.restore_content',
  'moderation.suspend',
  'moderation.suspend_content',
  'moderation.warn',
  'order.status',
  'package.update',
  'payment.refund',
  'plan.update',
  'reel_request.remove',
  'settings.update',
  'shop.approve',
  'shop.close',
  'shop.edit',
  'shop.package_change',
  'shop.pause',
  'shop.plan_change',
  'shop.restore',
  'shop.suspend',
  'subscription.cancel',
  'subscription.extend',
  'subscription.grant',
  'ticket.update',
  'user.block',
  'user.delete',
  'user.phone_change',
  'user.report_option',
  'user.report_option_lost',
  'user.unblock',
  'video.block_poster',
  'video.correct',
  'video.dismiss',
  'video.hide',
  'video.remove',
  'video.restore',
  'video.unblock_poster',
] as const;
export type ActivityAction = (typeof ACTIVITY_ACTIONS)[number];

/** What an action was done to. */
export const ACTIVITY_TARGETS = [
  'appointment',
  'appointment_queue',
  'approval',
  'banner',
  'category',
  'coupon',
  'creator_code',
  'crm_event',
  'event',
  'item',
  'offer',
  'order',
  'package',
  'payment',
  'plan',
  'reel_request',
  'settings',
  'shop',
  'subscription',
  'ticket',
  'user',
  'video',
] as const;
export type ActivityTarget = (typeof ACTIVITY_TARGETS)[number];

export const ACTIVITY_LOG_PAGE_SIZE = { DEFAULT: 50, MAX: 100 } as const;

export const activityLogQuerySchema = z
  .object({
    /** Only actions by this admin. */
    actorId: z.uuid().optional(),
    /** Starts with, e.g. "admin." for every admin action or "shop.pause" for one. */
    action: z.string().trim().min(1).max(80).optional(),
    targetType: z.string().trim().min(1).max(40).optional(),
    targetId: z.string().trim().min(1).max(64).optional(),
    /** From and to are inclusive (ISO date-time). */
    from: z.iso.datetime().optional(),
    to: z.iso.datetime().optional(),
    /** `nextCursor` of the previous page; leave out for the newest entries. */
    cursor: z
      .string()
      .regex(/^\d{1,18}$/, 'Invalid cursor')
      .optional(),
    limit: z.coerce
      .number()
      .int()
      .min(1)
      .max(ACTIVITY_LOG_PAGE_SIZE.MAX)
      .default(ACTIVITY_LOG_PAGE_SIZE.DEFAULT),
  })
  .refine((q) => !q.from || !q.to || q.from <= q.to, {
    message: '"from" must be before "to"',
    path: ['from'],
  });
export type ActivityLogQuery = z.input<typeof activityLogQuerySchema>;

export const activityLogEntrySchema = z.object({
  id: z.string(),
  createdAt: z.iso.datetime(),
  /** e.g. "admin.invite", "admin.login". */
  action: z.string(),
  /** Null for the server script and system jobs. */
  actor: z
    .object({
      id: z.string(),
      name: z.string().nullable(),
      email: z.string().nullable(),
      role: z.string(),
    })
    .nullable(),
  targetType: z.string(),
  targetId: z.string(),
  before: z.unknown(),
  after: z.unknown(),
  ip: z.string().nullable(),
});
export type ActivityLogEntry = z.infer<typeof activityLogEntrySchema>;

export const activityLogPageSchema = z.object({
  entries: z.array(activityLogEntrySchema),
  /** Pass as `cursor` for the next (older) page; null on the last page. */
  nextCursor: z.string().nullable(),
});
export type ActivityLogPage = z.infer<typeof activityLogPageSchema>;

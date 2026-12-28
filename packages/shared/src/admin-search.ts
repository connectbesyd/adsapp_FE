import { z } from 'zod';

/** What the search box above an admin list sends (`q`); the server decides what it means. */
export const adminSearchSchema = z.string().trim().min(1).max(100).optional();

/**
 * Nothing matched the search as typed: these are the closest names, best first,
 * on one page (27 Dec 2026). Never for a search with a number or an @ in it:
 * a "corrected" phone or email would be another person's.
 */
export const closestFlag = z.literal(true).optional();

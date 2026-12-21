/**
 * The phone look of feed posts (offer and event cards; owner, 18 Dec 2026): under `sm` a post
 * reads like a social feed post, edge to edge with square corners, the photo across the whole
 * screen, a thin grey gap between posts, and plain action icons without grey circles. From `sm`
 * up it is the usual rounded card.
 */

/** The post's box. On phones it cancels the page's px-3 and drops its own side padding. */
export const POST_CARD =
  'flex flex-col gap-3 py-3 max-sm:-mx-3 max-sm:rounded-none sm:gap-3.5 sm:p-[18px]';
/** Side padding for the post's text rows on phones (the box itself has none there). */
export const POST_ROW = 'px-4 sm:px-0';
/** The photo across the whole screen on phones (PhotoFrame's className). */
export const POST_PHOTO = 'max-sm:max-w-none max-sm:rounded-none';
/** The action row under the photo: icons nearer the edge than the text, as in a social feed. */
export const POST_ACTIONS = 'flex flex-wrap items-center justify-between gap-2 px-2 sm:px-0';
/**
 * Round grey icon buttons (heart, bookmark, share) as plain icons on phones: no grey circle,
 * and no hover colour either (a tap leaves "hover" stuck on touch screens); a light press
 * colour only while the finger is down. On phones all three icons are 24 px with the same
 * spacing, as in a social feed (21 Dec 2026).
 */
export const PLAIN_ON_PHONE =
  'max-sm:bg-transparent max-sm:hover:bg-transparent max-sm:active:bg-subtle max-sm:px-2 max-sm:[&_svg]:size-6';
/**
 * Home's other sections (search, banner, categories, filters) as wide as the posts on phones:
 * edge to edge with square corners (18 Dec 2026).
 */
export const FULL_WIDTH_ON_PHONE = 'max-sm:-mx-3 max-sm:rounded-none';
/** The list of posts: a thin grey gap on phones. */
export const POST_LIST = 'flex flex-col gap-2 sm:gap-4';

/**
 * The phone look of feed posts (offer and event cards; owner, 18 Dec 2026): under `sm` a post
 * reads like a social feed post, edge to edge with square corners, the photo across the whole
 * screen, and a thin grey gap between posts. From `sm` up it is the usual rounded card. The
 * action icons are plain, without circles, on every screen.
 */

/** The post's box. On phones it cancels the page's px-3 and drops its own side padding. */
export const POST_CARD =
  'flex flex-col gap-3 py-3 max-sm:-mx-3 max-sm:rounded-none sm:gap-3.5 sm:p-[18px]';
/** Side padding for the post's text rows on phones (the box itself has none there). */
export const POST_ROW = 'px-4 sm:px-0';
/** The photo across the whole screen on phones (PhotoFrame's className). */
export const POST_PHOTO = 'max-sm:max-w-none max-sm:rounded-none';
/**
 * The action row under the photo. The buttons have 8 px of empty space around their icons, so
 * the row starts 8 px further out: the heart lines up with the text and the photo's edge.
 */
export const POST_ACTIONS =
  'flex flex-wrap items-center justify-between gap-2 px-2 sm:-ml-2 sm:px-0';
/**
 * The post's heart, bookmark and share as plain 24 px icons: no circle behind them, liked or not
 * (phones 18 Dec 2026, every screen 30 Dec 2026). A light grey shows only under a mouse from `sm`
 * up and while pressed; never as a hover on phones, where a tap leaves "hover" stuck.
 */
export const PLAIN_ACTION =
  'bg-transparent hover:bg-transparent sm:hover:bg-subtle active:bg-subtle px-2 [&_svg]:size-6';
/**
 * Home's other sections (search, banner, categories, filters) as wide as the posts on phones:
 * edge to edge with square corners (18 Dec 2026).
 */
export const FULL_WIDTH_ON_PHONE = 'max-sm:-mx-3 max-sm:rounded-none';
/** The list of posts: a thin grey gap on phones. */
export const POST_LIST = 'flex flex-col gap-2 sm:gap-4';

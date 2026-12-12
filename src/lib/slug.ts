/**
 * Builds a URL-safe slug from a title.
 *
 * Every run of characters that is not a letter, digit or underscore becomes a
 * single "_". For titles made of letters, digits, spaces and hyphens this gives
 * exactly the same result as the previous rule (/[\s-]+/g -> "_"), so existing
 * slug conventions are kept; it additionally drops URL-reserved characters such
 * as , / ? # % & that broke public detail pages. Non-Latin letters are kept.
 */
export function buildUrlSafeSlug(title: string): string {
  return String(title || "")
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}_]+/gu, "_");
}

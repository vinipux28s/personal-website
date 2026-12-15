/**
 * Normalize whitespace in a blog post excerpt and trim cleanly on a word boundary.
 */
export function formatActivityExcerpt(excerpt: string | null | undefined, maxLength = 96): string {
  const normalized = (excerpt ?? '').replace(/\s+/g, ' ').trim();
  if (!normalized || normalized.length <= maxLength) return normalized;
  const slice = normalized.slice(0, maxLength).trimEnd();
  const lastSpace = slice.lastIndexOf(' ');
  const cut = lastSpace > Math.floor(maxLength * 0.55) ? slice.slice(0, lastSpace) : slice;
  return `${cut.replace(/[.,;:!?—–-]+$/, '')}…`;
}

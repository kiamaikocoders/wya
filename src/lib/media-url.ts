/**
 * Public media URL helpers (parity with wya-native).
 *
 * While the Cloudflare zone for wya254.org is Moved (registrar NS not on Cloudflare),
 * cdn.wya254.org NXDOMAINs. Rewrite reads through the managed r2.dev public URL.
 */
export const CDN_PUBLIC_BASE = (
  (import.meta.env.VITE_R2_PUBLIC_BASE_URL as string | undefined)?.trim() ||
  'https://cdn.wya254.org'
).replace(/\/$/, '');

export const R2_DEV_PUBLIC_BASE =
  'https://pub-877c858c39d64af79922f2d0de7096b3.r2.dev';

/** Resolved URL safe for <img>/<video> src (CDN → r2.dev while custom domain propagates). */
export function publicMediaSrc(
  url: string | null | undefined,
): string | undefined {
  const resolved = resolvePublicMediaUrl(url);
  if (resolved) return resolved;
  const trimmed = typeof url === 'string' ? url.trim() : '';
  return trimmed || undefined;
}

export function resolvePublicMediaUrl(
  url: string | null | undefined,
): string | null {
  if (typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith(`${CDN_PUBLIC_BASE}/`)) {
    return `${R2_DEV_PUBLIC_BASE}${trimmed.slice(CDN_PUBLIC_BASE.length)}`;
  }
  if (trimmed === CDN_PUBLIC_BASE) return R2_DEV_PUBLIC_BASE;

  if (trimmed.startsWith('https://cdn.wya254.org/')) {
    return `${R2_DEV_PUBLIC_BASE}${trimmed.slice('https://cdn.wya254.org'.length)}`;
  }
  if (trimmed.startsWith('https://cdn.wya254.com/')) {
    return `${R2_DEV_PUBLIC_BASE}${trimmed.slice('https://cdn.wya254.com'.length)}`;
  }

  return trimmed;
}

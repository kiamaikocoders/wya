/**
 * Public media URL helpers (parity with wya-native).
 *
 * Objects are served from the R2 custom domain. Older rows may still point at
 * cdn.wya254.com or the managed r2.dev hostname.
 */
export const CDN_PUBLIC_BASE = (
  (import.meta.env.VITE_R2_PUBLIC_BASE_URL as string | undefined)?.trim() ||
  'https://cdn.wya254.org'
).replace(/\/$/, '');

const LEGACY_PUBLIC_BASES = [
  'https://cdn.wya254.com',
  'https://pub-877c858c39d64af79922f2d0de7096b3.r2.dev',
];

/** Resolved URL safe for <img>/<video> src. */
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

  for (const legacy of LEGACY_PUBLIC_BASES) {
    if (legacy === CDN_PUBLIC_BASE) continue;
    if (trimmed.startsWith(`${legacy}/`)) {
      return `${CDN_PUBLIC_BASE}${trimmed.slice(legacy.length)}`;
    }
    if (trimmed === legacy) return CDN_PUBLIC_BASE;
  }

  return trimmed;
}

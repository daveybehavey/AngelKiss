import { CANONICAL_SITE_URL, isStorefrontDomain } from "@/lib/site-domains";

/**
 * Public site origin for sitemap/robots/structured data.
 * Prefer `NEXT_PUBLIC_SITE_URL`; fall back to the repo-canonical `.ca` host
 * (never localhost) so crawler-facing generators stay production-shaped.
 */
export function getSiteOrigin(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!raw) {
    return CANONICAL_SITE_URL;
  }
  try {
    const url = new URL(raw);
    if (url.protocol === "https:" || url.protocol === "http:") {
      return isStorefrontDomain(url.hostname) ? CANONICAL_SITE_URL : url.origin;
    }
    return CANONICAL_SITE_URL;
  } catch {
    return CANONICAL_SITE_URL;
  }
}

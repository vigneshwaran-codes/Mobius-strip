export const DEFAULT_SITE_URL = 'https://time-vortex.vercel.app'

/**
 * Validates and normalizes the public site URL from environment configuration.
 * Rejects non-HTTP(S) schemes (e.g. javascript:, data:) and strips trailing slashes.
 */
export function getSiteUrl(rawEnv?: string): string {
  const candidate = rawEnv?.trim()
  if (!candidate) return DEFAULT_SITE_URL

  try {
    const parsed = new URL(candidate)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return DEFAULT_SITE_URL
    }
    return parsed.toString().replace(/\/+$/, '')
  } catch {
    return DEFAULT_SITE_URL
  }
}

export const SITE_URL = getSiteUrl(process.env.NEXT_PUBLIC_SITE_URL)

/**
 * Serializes JSON-LD safely for inline <script> injection by escaping HTML delimiters.
 */
export function safeJsonLd(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
}

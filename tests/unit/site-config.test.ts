import { describe, expect, it } from 'vitest'

import { DEFAULT_SITE_URL, getSiteUrl, safeJsonLd } from '@/lib/site-config'

describe('site-config security & metadata helpers', () => {
  it('accepts valid http/https URLs and strips trailing slashes', () => {
    expect(getSiteUrl('https://mobius-demo.vercel.app///')).toBe('https://mobius-demo.vercel.app')
    expect(getSiteUrl('http://localhost:3000/')).toBe('http://localhost:3000')
  })

  it('rejects unsafe protocols and malformed URLs by falling back to DEFAULT_SITE_URL', () => {
    expect(getSiteUrl(undefined)).toBe(DEFAULT_SITE_URL)
    expect(getSiteUrl('')).toBe(DEFAULT_SITE_URL)
    expect(getSiteUrl('javascript:alert(1)')).toBe(DEFAULT_SITE_URL)
    expect(getSiteUrl('data:text/html,<script>alert(1)</script>')).toBe(DEFAULT_SITE_URL)
    expect(getSiteUrl('not-a-valid-url')).toBe(DEFAULT_SITE_URL)
  })

  it('escapes HTML-significant characters in JSON-LD to prevent script breakout XSS', () => {
    const serialized = safeJsonLd({
      name: 'Test </script><script>alert(1)</script> & More',
    })

    expect(serialized).not.toContain('</script>')
    expect(serialized).not.toContain('<')
    expect(serialized).not.toContain('>')
    expect(serialized).toContain('\\u003c/script\\u003e')
    expect(serialized).toContain('\\u0026')
    expect(JSON.parse(serialized).name).toBe('Test </script><script>alert(1)</script> & More')
  })
})

import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const distDir = join(process.cwd(), 'dist')
const readDist = (relativePath: string) =>
  readFileSync(join(distDir, relativePath), 'utf-8')

describe('generated Astro site', () => {
  it('renders the portfolio shell and ambient canvas hooks', () => {
    const html = readDist('index.html')

    // Document metadata
    expect(html).toMatch(/<html[^>]*lang="en"/)
    expect(html).toMatch(/<title>[^<]+<\/title>/)
    expect(html).toMatch(/<meta name="description" content="[^"]+"/)
    expect(html).toContain(
      '<link rel="canonical" href="https://samcarty.com/">',
    )
    expect(html).toMatch(/<meta property="og:title" content="[^"]+"/)
    expect(html).toMatch(/<meta property="og:description" content="[^"]+"/)
    expect(html).toContain(
      '<meta property="og:image" content="https://samcarty.com/og-image.png">',
    )

    // DOM hooks required by src/scripts/ambient-track.ts
    expect(html).toContain('data-ambient-stage')
    expect(html).toContain('data-ambient-canvas')
    expect(html).toContain('data-orb-mask')
    expect(html).toMatch(/data-station="(?:open|soon)"/)

    // Content collections rendered into page structure
    expect(html).toContain('class="project-card"')
    expect(html).toContain('class="experience-entry"')
    expect(html).toMatch(/<a[^>]*href="mailto:[^"]+"/)

    // External links opening in a new tab include rel="noopener"
    const externalLinks = html.match(/<a\b[^>]*target="_blank"[^>]*>/g) ?? []
    expect(externalLinks.length).toBeGreaterThan(0)
    for (const tag of externalLinks) {
      expect(tag).toMatch(/\brel="[^"]*\bnoopener\b[^"]*"/)
    }
  })

  it('publishes bundled assets and static files', () => {
    const assetsDir = join(distDir, '_astro')
    const assets = readdirSync(assetsDir)

    expect(assets.some((file) => file.endsWith('.js'))).toBe(true)
    expect(assets.some((file) => file.endsWith('.css'))).toBe(true)
    expect(
      assets.some(
        (file) => file.includes('schibsted-grotesk') && file.endsWith('.woff2'),
      ),
    ).toBe(true)

    for (const staticPath of [
      'CNAME',
      '.nojekyll',
      'robots.txt',
      'favicon.ico',
      'favicon.svg',
      'favicon-32px.png',
      'favicon-192px.png',
      'apple-touch-icon.png',
      'og-image.png',
    ]) {
      expect(existsSync(join(distDir, staticPath)), staticPath).toBe(true)
    }

    // Icon links in HTML resolve to published files
    const indexHtml = readDist('index.html')
    const iconHrefs = [
      ...indexHtml.matchAll(
        /<link[^>]*rel="[^"]*icon[^"]*"[^>]*href="\/([^"]+)"/g,
      ),
    ].map((match) => match[1])
    expect(iconHrefs.length).toBeGreaterThan(0)
    for (const href of iconHrefs) {
      expect(existsSync(join(distDir, href)), href).toBe(true)
    }
  })

  it('publishes custom 404 page and /ontime privacy redirect', () => {
    const notFoundHtml = readDist('404.html')
    expect(notFoundHtml).toContain('<meta name="robots" content="noindex">')
    expect(notFoundHtml).toMatch(/<a[^>]*href="\/"/)

    const ontimeRedirectHtml = readDist('ontime/index.html')
    expect(ontimeRedirectHtml).toContain(
      '<meta http-equiv="refresh" content="0;url=https://getontime.uk/privacy">',
    )
    expect(ontimeRedirectHtml).toContain('href="https://getontime.uk/privacy"')
  })
})

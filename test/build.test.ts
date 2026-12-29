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

  it('publishes bundled assets and static subsites', () => {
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
      'ontime/index.html',
      'codenamemachine/index.html',
      'codenamemachine/js/generate.js',
      'codenamemachine/res/ListOfNouns.txt',
      'codenamemachine/res/ListOfVerbs.txt',
    ]) {
      expect(existsSync(join(distDir, staticPath)), staticPath).toBe(true)
    }
  })
})

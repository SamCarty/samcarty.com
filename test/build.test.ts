import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const distDir = join(process.cwd(), 'dist')
const readDist = (relativePath: string) =>
  readFileSync(join(distDir, relativePath), 'utf-8')

describe('generated Astro site', () => {
  it('renders portfolio content from Markdown collections', () => {
    const html = readDist('index.html')

    expect(html).toMatch(/<html[^>]*lang="en"/)
    expect(html).toMatch(/<title>Sam Carty — Software Engineer<\/title>/)
    expect(html).toMatch(
      /<meta name="description" content="[^"]*software engineer/,
    )
    expect(html).toContain('Hi, I’m Sam Carty.')
    expect(html).toContain(
      'I’m a software engineer building helpful apps for everyday life.',
    )

    // Projects rendered from src/content/projects/*.md
    expect(html).toContain('Ontime')
    expect(html).toContain('Park Times')
    expect(html).toContain('Rail Driver Prep')
    expect(html).toContain('Coming soon')
    expect(html).toContain('data-station="open"')
    expect(html).toContain('data-station="soon"')

    // Experience rendered from src/content/experience/*.md
    expect(html).toMatch(
      /<h2[^>]*id="experience-heading"[^>]*>\s*Where I’ve Worked\s*<\/h2>/,
    )
    expect(html).not.toMatch(/id="experience-heading"[^>]*data-station=/)
    expect(html).toContain('2023 to present')
    expect(html).toContain('2021 to 2023')
    expect(html).toContain('Developer at Find Others')
    expect(html).toContain('2020 to 2021')
    expect(html).toContain('Junior Developer at Glow Labs')

    // Contact links
    expect(html).toContain('<a href="mailto:me@samcarty.com">')
    expect(html).toContain(
      '<a href="https://www.linkedin.com/in/sam-carty-234923111/" target="_blank" rel="noopener">',
    )
    expect(html).toContain(
      '<a href="https://github.com/SamCarty" target="_blank" rel="noopener">',
    )

    // External project links open in a new tab
    expect(html).toContain(
      '<a href="https://getontime.uk" target="_blank" rel="noopener">',
    )
    expect(html).toContain(
      '<a class="link-secondary" href="https://apps.apple.com/gb/app/ontime-live-train-times/id6762378038" target="_blank" rel="noopener">',
    )
    expect(html).toContain(
      '<a class="link-secondary" href="https://play.google.com/store/apps/details?id=com.zarg.ontime" target="_blank" rel="noopener">',
    )
    expect(html).toContain(
      '<a href="https://parktimes.co" target="_blank" rel="noopener">',
    )
  })

  it('publishes bundled client script, variable font, and static subsites', () => {
    const assetsDir = join(distDir, '_astro')
    const assets = readdirSync(assetsDir)

    expect(assets.some((file) => file.endsWith('.js'))).toBe(true)
    expect(
      assets.some(
        (file) => file.includes('schibsted-grotesk') && file.endsWith('.woff2'),
      ),
    ).toBe(true)

    expect(readDist('ontime/index.html')).toContain('Ontime Privacy Policy')
    expect(readDist('codenamemachine/index.html')).toContain(
      'THE CODENAME MACHINE',
    )

    for (const staticPath of [
      'CNAME',
      '.nojekyll',
      'robots.txt',
      'favicon.ico',
      'codenamemachine/js/generate.js',
      'codenamemachine/res/ListOfNouns.txt',
      'codenamemachine/res/ListOfVerbs.txt',
    ]) {
      expect(existsSync(join(distDir, staticPath)), staticPath).toBe(true)
    }
  })
})

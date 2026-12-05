// Checks the site produced by `pnpm generate`; run that first.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const output = join(process.cwd(), '.output/public')
const read = (path: string) => readFileSync(join(output, path), 'utf-8')

describe('generated site', () => {
  it('home page is prerendered', () => {
    const html = read('index.html')

    expect(html).toMatch(
      /<title>Sam Carty \| Full-Stack (&|&amp;) Mobile Software Engineer<\/title>/,
    )
    expect(html).toMatch(/<html[^>]*lang="en"/)
    expect(html).toMatch(
      /<meta name="description" content="[^"]*experienced software engineer/,
    )
    // Only the projects section mentions this one
    expect(html).toContain('Find Others')
    expect(html).toContain('me@samcarty.com')
  })

  it('static subsites are published', () => {
    expect(read('ontime/index.html')).toContain('Ontime Privacy Policy')
    expect(read('codenamemachine/index.html')).toContain('THE CODENAME MACHINE')

    for (const path of [
      'codenamemachine/js/generate.js',
      'codenamemachine/res/ListOfNouns.txt',
      'codenamemachine/res/ListOfVerbs.txt',
      'robots.txt',
    ]) {
      expect(existsSync(join(output, path)), path).toBe(true)
    }
  })

  it('client bundle exists', () => {
    const scripts = readdirSync(join(output, '_nuxt')).filter((file) =>
      file.endsWith('.js'),
    )

    expect(scripts.length).toBeGreaterThan(0)
  })
})

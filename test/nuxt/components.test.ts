import { mountSuspended } from '@nuxt/test-utils/runtime'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from '~/app.vue'
import ContactBlock from '~/components/ContactBlock.vue'
import FooterBlock from '~/components/FooterBlock.vue'
import HeroBlock from '~/components/HeroBlock.vue'
import ProjectsBlock from '~/components/ProjectsBlock.vue'

describe('components', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('app renders each section', async () => {
    const wrapper = await mountSuspended(App)

    for (const id of ['hero', 'projects', 'contact', 'footer']) {
      expect(wrapper.find(`#${id}`).exists(), `#${id}`).toBe(true)
    }
  })

  it('hero shows name and links', async () => {
    const wrapper = await mountSuspended(HeroBlock)
    const hrefs = wrapper.findAll('a').map((a) => a.attributes('href'))

    expect(wrapper.find('h1').text()).toContain('Sam Carty')
    expect(hrefs).toEqual(
      expect.arrayContaining([
        'https://getontime.uk',
        'https://parktimes.co',
        'https://coop.co.uk',
        '#projects',
      ]),
    )
  })

  it('projects lists every project in order', async () => {
    const wrapper = await mountSuspended(ProjectsBlock)
    const titles = wrapper
      .findAll('.project-tile__title')
      .map((title) => title.text())
    const wide = wrapper
      .findAll('.projects-block__tile--wide .project-tile__title')
      .map((title) => title.text())

    expect(titles).toEqual([
      'Co-op',
      'Ontime',
      'Park Times',
      'Find Others',
      'Codenames',
      'GamePlan',
      'The COVID Memorial',
    ])
    expect(wide).toEqual(['Co-op'])
  })

  it('project tiles link only when there is a URL', async () => {
    const wrapper = await mountSuspended(ProjectsBlock)
    const href = (name: string) =>
      wrapper
        .findAll('.project-tile')
        .find((tile) => tile.find('.project-tile__title').text() === name)!
        .attributes('href')

    expect(href('Ontime')).toBe('https://getontime.uk')
    expect(href('Find Others')).toBeUndefined()
    expect(href('The COVID Memorial')).toBeUndefined()
  })

  it('contact links to email, LinkedIn and GitHub', async () => {
    const wrapper = await mountSuspended(ContactBlock)

    expect(wrapper.find('a[href="mailto:me@samcarty.com"]').exists()).toBe(true)
    expect(wrapper.find('a[aria-label="LinkedIn"]').attributes('href')).toBe(
      'https://www.linkedin.com/in/sam-carty-234923111/',
    )
    expect(wrapper.find('a[aria-label="GitHub"]').attributes('href')).toBe(
      'https://github.com/SamCarty',
    )
  })

  it('footer shows the current year', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2031-06-15'))

    const wrapper = await mountSuspended(FooterBlock)

    expect(wrapper.text()).toContain('© Sam Carty 2031')
  })
})

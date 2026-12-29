import { defineConfig } from 'astro/config'

export default defineConfig({
  site: 'https://samcarty.com',
  redirects: {
    '/ontime': 'https://getontime.uk/privacy',
  },
})

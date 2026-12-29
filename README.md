# samcarty.com

Personal portfolio website built with [Astro](https://astro.build/) and Markdown Content Collections.

## Content

All portfolio copy is authored as Markdown files validated by Zod schemas in `src/content.config.ts`:

- `src/content/profile/home.md` — site metadata, hero greeting/lead, and contact links
- `src/content/projects/*.md` — featured projects (`open` or `soon` track stops)
- `src/content/experience/*.md` — work experience timeline entries

## Commands

```bash
npm install        # Install dependencies
npm run dev        # Start local Astro dev server
npm run build      # Build static site into ./dist
npm run preview    # Preview the built site locally
npm run check      # Run Astro and TypeScript typechecks
npm run lint       # Run ESLint and Prettier checks
npm run lint:fix   # Auto-fix lint and formatting issues
npm test           # Verify the generated static build
```

## Deployment

GitHub Actions builds the static site and deploys `./dist` to GitHub Pages (`.github/workflows/deploy.yaml`) after CI checks pass (`.github/workflows/ci.yaml`).

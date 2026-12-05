# samcarty.com

Look at the [Nuxt documentation](https://nuxt.com/docs/getting-started/introduction) to learn more.

## Setup

Make sure to install dependencies:

```bash
pnpm install
```

## Development Server

Start the development server on `http://localhost:3000`:

```bash
pnpm dev
```

## Production

Build the application for production:

```bash
pnpm build
```

Locally preview production build:

```bash
pnpm preview
```

Generate the static site HTML files:

```bash
pnpm generate
```

## Testing

Run the component tests:

```bash
pnpm test
```

Check the generated static site (generate it first):

```bash
pnpm generate
pnpm test:build
```

GitHub Actions runs lint and both sets of tests on pull requests
(`.github/workflows/ci.yaml`). The deploy workflow runs the same checks first
and only deploys if they pass. To stop a failing pull request being
merged, mark the `test` check as required in the repository's branch settings.

## Deployment

Deployment is handled through GitHub Actions where the site is statically built and hosted on GitHub pages.

Configuration for this can be found in `.github/workflows/deploy.yaml`.

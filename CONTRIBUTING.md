# Contributing

Thanks for helping improve the Cloudflare Service Admin Template. This guide covers setup, the checks to run before opening a pull request, and where to find things.

## Setup

1. Install Node.js (see `.nvmrc`; Node >= 22.14) and pnpm.
2. Clone the repository and install dependencies:

   ```bash
   git clone https://github.com/AIKitLLC/cloudflare-admin-template.git
   cd cloudflare-admin-template
   pnpm install
   ```

3. Create your local environment file:

   ```bash
   cp .env.example .env
   ```

   See the README "Local Development" section for what to fill in. Never commit real secrets. See "Security" below.

## Before you open a pull request

Run the same checks CI runs:

```bash
scripts/ci-local.sh
```

This runs install, typecheck (both configs), lint, unit tests, integration tests, the Next.js build and the OpenNext Worker bundle - the same steps as the `verify` job in `.github/workflows/ci.yml`. It needs no secrets and no Cloudflare account; integration tests use a local, synthetic D1/R2 runtime. Nothing is deployed.

If you are short on time, at least run:

```bash
pnpm typecheck && pnpm lint && pnpm test:unit
```

## Test layout

- `tests/unit` - Node's built-in test runner (`node --test`). Fast, no network, no Cloudflare.
- `tests/int` - Vitest integration tests against a local, synthetic D1/R2 runtime.
- `tests/e2e` - Playwright browser tests. See [docs/e2e.md](docs/e2e.md) for how to run them.

## Security

- Never commit secrets, credentials, tokens or real data - not in code, tests, logs, fixtures or PR artifacts. Unit tests for log redaction live in `tests/unit/e2e-log-redaction.test.ts`.
- If you find a vulnerability, report it privately (see the security policy in the README) rather than in a public issue or pull request.

## Adding a collection

Wrap new collections with `withRbac` so they join the permission matrix - see [Adding Custom Service Collections](README.md#adding-custom-service-collections) in the README. Startup sync creates the `create`, `read`, `update`, `delete` and `export` permissions automatically.

## Labels

- `good first issue` - small, well-scoped tasks suitable for first-time contributors.
- `help wanted` - tasks the maintainers would like help with.

## Style

- Keep the smallest change that solves the issue.
- Link to existing docs instead of duplicating them.
- Run the checks above before pushing.

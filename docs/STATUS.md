# Status

Last updated: 2026-12-15.

2026-12-15: Removed the draft pull request default from `AGENTS.md` and `.cursor/rules/workflow.mdc` so every pull request ends a session Ready for review or Closed (#125).

2026-12-06: Redacts `Authorization: Bearer <token>` and `Authorization: Basic <token>` credentials completely in `redactText` (#117); replaces invalid `rgb(1000, 1000, 1000)` values in `styles.css` (#96); adds direct unit tests for job redaction (#113).

## This pull request (2026-12-05)

Replaces the in-tree review-doctrine copy with a pointer in `AGENTS.md` to the public ArcadeAttest repository, pinned at commit `1ee3049faa6b3b6dfc5f5cf1cab5ad0d32006964`. Docs only: no workflow, trigger, or permission change. The historical tables below remain snapshots from their original dates and are not refreshed here.

Update this file in the same pull request as the change it describes. A pull request that leaves it stale is not ready for review.

The snapshot below is from `gh issue list`, `gh pr list`, and `git log` on `AIKitLLC/cloudflare-admin-template` on 2026-10-26 [CT](https://en.wikipedia.org/wiki/Central_Time_Zone). `main` is `43fa610`. Date refreshed 2026-12-05 with the styles.css rgb fix for #96; `main` at that point is `9cd52ef`. Acronyms are defined in [Acronyms](#acronyms) at the end of this file.

## What is on `main`

| Commit | Pull request | Change |
| --- | --- | --- |
| `80cea96` | — | Initial template: Payload CMS, Next.js, D1, R2, OpenNext. |
| `2246ef9` | #21 | Firebase native clients authenticate separately from Payload admins (`src/auth`, `GET /api/client/v1/me`). |
| `d29b5ee` | #22 | Owner-managed Firebase trust settings and per-client rate limits (`src/client-security`, `/admin/client-security`, migration `20261013_120000`). |
| `b16e98a` | #23 | MIT license (`LICENSE`, `"license": "MIT"` in `package.json`). |
| `5151642` | #24 | `scripts/ci-local.sh` (`pnpm ci:local`), `.github/workflows/ci.yml` (job `verify`), `.nvmrc` = `22`, `engines.node` = `>=22.14.0`, and the README note on Workers plans. |
| `cf8414d` | #25 | Lint cleanup; `pnpm lint` reports no warnings. |
| `c743610` | #27 | Agent and architecture standards (`AGENTS.md`, `.agents/skills`, `.cursor/rules`, this file, `docs/ARCHITECTURE.md`) and the inline, hash-locked `architecture.yml` job. Supersedes #17. |
| `5ed74c2` | #26 | Removes the starter template's sample route `src/app/my-route`. |
| `336277d` | #28 | Tighter `architecture.yml` permissions and failure reporting. |
| `0180b63` | #29 | Admin stack v1: [RBAC](https://en.wikipedia.org/wiki/Role-based_access_control) and the permission matrix, field-level audit trail, row-level scope, system parameters, background jobs, and the OpenNext Worker build (from #11–#15, #18, #19, now closed). |
| `533abcb` | #30 | Admin hardening 1: first admin from `pnpm admin:create` only ([CLI](https://en.wikipedia.org/wiki/Command-line_interface)), `Secure` / `SameSite=Lax` admin cookies in production, per-[IP](https://en.wikipedia.org/wiki/IP_address) throttling of sign-in, forgot-password, reset-password, and refresh-token (migration `20261017_105600_login_throttle`), required Cloudflare Access for `/admin` and `/api/users/*`, and homepage cleanup. |
| `53fa735` | #31 | Security patch: Next.js 16.4.1, every `sharp` at 0.35.5 or later, `packageManager` `pnpm@10.33.4`. Closes #34. |
| `0c0a719` | #33 | Security patch: Payload 3.91.0, `undici` 7.29.1, migration `20261017_133958_payload_3_91_security`. Closes #35 and #36. |
| `abad182` | #32 | First-run admin setup from the web (`src/auth/first-admin-setup.ts`, hidden collection `setup-state`, migration `20261017_144000_setup_state`). Closes #37. |
| `29262dd` | #39 | This status page refreshed after #29 and #30. Closes #38. |
| `63ee819` | #41 | Deploy-button inputs (`JOBS_INTERNAL_SECRET` active in `.env.example`, descriptions in `package.json`) and the isolated demo rollout guide `docs/demo-deployment.md`. Refs #40. |
| `703d7b1` | #48 | This status page refreshed after #41. |
| `dcf0162` | #50 | First-run setup recovery: an interrupted setup (stale claim, exactly one user) completes on the next web attempt or `pnpm admin:create` (`src/auth/first-admin-setup.ts`, `docs/admin-access.md`). Closes #47. |
| `2468373` | #51 | Core features as in-code modules: one public `index.ts` per `src/` module, admin UI moved out of `src/components`, row-scope hooks via `withRowScope` with a fail-closed `assertRowScopeHooks`, and `tests/unit/module-boundaries.test.ts` enforcing the boundaries. Closes #45. |
| `b12a6ed` | #52 | Dependencies: `pnpm.overrides` pins vulnerable transitive versions reported by `pnpm audit --prod` to patched releases; lockfile regenerated. No application code changes. Closes #46. |
| `a49d6c0` | #55 | Tests and docs: `onInit` row-scope assertion pinned for plugin-added collections; boundary test rejects `@payloadcms/*` and un-prefixed Node built-ins in runtime-limited entries. No runtime change. Closes #54. |
| `2d49bad` | #56 | This status page refreshed after #50, #51, #52, and #55. |
| `39bd78a` | #57 | A failed first-admin setup removes the user it committed; if that fails the claim is kept so the next attempt recovers it. Closes #53. |
| `cc5b117` | #58 | Playwright E2E harness on the built Worker (`scripts/e2e/serve-worker.mjs`, job `e2e`) and the first-admin flow. |
| `112189c` | #59 | E2E: sign-in, lockout and throttling. |
| `d21702c` | #60 | E2E: password recovery. |
| `59f997b` | #61 | 12 to 256 character password on every `users` write. |
| `8f5a6a1` | #62 | E2E: roles, the permission matrix and the owner-only `role` field. |
| `91abbc3` | #63 | E2E: users and Media through the admin screens, and the audit trail. |
| `da4476c` | #75 | E2E: row scope, client security, homepage cleanup and interrupted setup (#64, #65, #73, #66). |
| `43fa610` | #77 | CI: bounded apt stalls in the `e2e` job and one retry. |

## Toolchain and CI

- Node 22 (`.nvmrc`). `package.json` `engines`: Node `>=22.14.0`, pnpm `^9 || ^10 || ^11`. `packageManager` is `pnpm@10.33.4`, and the `ci` workflow installs the same release.
- Pinned stack in `pnpm-lock.yaml`: Payload `3.91.0`, Next.js `16.4.1`, React `19.3.0`, `@opennextjs/cloudflare` `1.20.11`, Wrangler `4.116.0`, TypeScript `6.0.3`, Vitest `5.0.1`, Playwright `1.63.0`. `pnpm.overrides` resolves every `sharp` to `0.35.5` or later, every `undici` 7.x below `7.30.1` to `7.30.1` and every `undici` 6.x below `6.29.1` to `6.29.1`, and pins the transitive `dompurify` to `3.4.17`, `glob` 10.x to `10.5.0`, `esbuild` below `0.25.0` to `0.25.12`, `fast-uri` to `3.1.9`, `body-parser` to `2.4.0`, and `happy-dom` to `21.0.4` (security pins for #46).
- `pnpm ci:local` runs `scripts/ci-local.sh`: frozen install, `typecheck`, `typecheck:firebase`, `lint`, unit tests (`tests/unit`), integration tests (`tests/int`), `next build`, and the OpenNext Worker bundle. `--maxWorkers N` caps test parallelism. It needs no secrets and no Cloudflare account, and it deploys nothing.
- `.github/workflows/ci.yml` runs the same script in job `verify` on every pull request and on pushes to `main`. Runner `ubuntu-24.04`, Node from `.nvmrc`, actions pinned by commit SHA, `contents: read`.
- `.github/workflows/architecture.yml` (added by #27, tightened by #28) runs a report-only architecture analysis on pull requests as an inline, hash-locked job. See `AGENTS.md`.
- Playwright E2E tests (`tests/e2e`, see `docs/e2e.md`) run in CI as job `e2e`, parallel to `verify`. They are not part of `ci:local`.

## Open pull requests

| Pull request | Title | Issue | Base | State |
| --- | --- | --- | --- | --- |
| #80 | fix: scope slugs, cross-organization branch parents, self-delete audit, early setup retry, Media size limit | #68–#72 (refs #76) | `main` | Draft |
| This change | feat: Nexus CRM as its own Worker behind a service binding | #44 (refs) | `main` | Draft |

#11–#15, #18, and #19 were closed as superseded by #29. #20 (plugin split, base `integration/admin-stack`) was closed on 2026-10-23; that work is on hold.

## Merge order

A maintainer decides the merge order. Do not merge any pull request without maintainer approval.

#31, #33, #32, #39, #41, #48, #50, #51, #52, #55, #56, #57, #58, #59, #60, #61, #62, #63, #75, and #77 were merged in that order.

## Deploy prerequisites

Agents do not run these. Do not deploy, do not log in to Cloudflare, and do not set secrets from an agent.

On `main` today:

- `wrangler.jsonc` still has the D1 `database_id` placeholder `DATABASE_ID`. Create the D1 database and R2 bucket and fill in the ids first (README, Deployment).
- `PAYLOAD_SECRET` is a Worker secret (`package.json` `cloudflare.bindings`, `.env.example`), not a var in `wrangler.jsonc`.
- Apply the migrations in `src/migrations` (listed in `src/migrations/index.ts`, the latest is `20261017_144000_setup_state`) to the target D1 database with `pnpm run deploy:database` or `pnpm payload migrate`. Local `pnpm dev` is not a substitute.
- Create the first admin on the `/admin` setup screen right after deploy, or with `pnpm admin:create`; setting up Cloudflare Access first is recommended. Cloudflare Access in front of `/admin` and `/api/users/*` is required in production. See `docs/admin-access.md`, and add the WAF rate limiting rule described there.
- Firebase native clients are off by default (`FIREBASE_CLIENT_ENABLED` = `"false"`, empty project values in `wrangler.jsonc`). The first owner is set by an operator with `scripts/bootstrap-client-security-owner.mjs`. See `docs/firebase-client-auth.md`.
- Workers plan: the README note on Workers plans is the source. Worker size is limited to 64 MiB uncompressed on both Free and Paid plans. A local build is about 15.7 MiB uncompressed (about 3.6 MiB gzip; measured 2026-10-17 06:18 CT at commit `b6c8198` with `wrangler deploy --dry-run`), so bundle size alone does not require Workers Paid. CPU time per request and startup time have not been measured yet.

Also on `main` since #29: `PAYLOAD_PUBLIC_SERVER_URL` is required in production, `JOBS_INTERNAL_SECRET` is set with `wrangler secret put`, the `*/5 * * * *` cron runs due jobs, and the KV namespace and queues stay commented in `wrangler.jsonc`. Do not create placeholder resources in order to deploy.

## Open issues

Labels exist (`type:*`, `area:*`, `status:*`, `priority:*`). No milestones exist yet.

| Issue | Title | Labels | Pull request |
| --- | --- | --- | --- |
| #4 | IP whitelisting and scheduled access windows | `type:feature`, `area:admin`, `status:ready`, `priority:p1` | — (#30 added per-IP throttling and requires Cloudflare Access, but no allowlist or access windows) |
| #5 | Background job processing and queue monitoring | `type:feature`, `area:platform`, `status:blocked`, `priority:p1` | #29 (merged). Jobs table, monitor, retry, cron, and queue consumer code are on `main`. The `JOB_QUEUE` binding stays commented until an operator creates the queues. |
| #6 | Outbox notification system | `type:feature`, `area:collections`, `status:ready`, `priority:p1` | — |
| #7 | State machine and approval workflow | `type:feature`, `area:collections`, `status:ready`, `priority:p2` | — |
| #8 | Advanced data grid | `type:feature`, `area:admin`, `status:ready`, `priority:p2` | — |
| #10 | Safe script runner | `type:feature`, `area:admin`, `status:ready`, `priority:p2` | — |
| #49 | Mandatory CI/CD deploy; no deploys from a local machine | `priority:p0` | — |
| #68 | Duplicate organization, branch or data-class slug answers 500 | — | #80 |
| #69 | A branch can have a parent from another organization | — | #80 |
| #70 | Deleting your own account drops its DELETE audit entry | — | #80 |
| #71 | An early first-run setup retry seals setup and blocks web recovery | — | #80 |
| #72 | Media has no upload size limit | — | #80 |
| #74 | Filter tokens and secrets from `worker.log` before CI uploads it | — | — |
| #76 | Flaky integration test: first-admin setup recovery retry | `bug` | #80 adds diagnostics only |
| #40 | Deploy-button inputs and isolated demo rollout | — | #41 (merged). Stays open until a demo deploy and sign-in check succeed and the demo URL is recorded. |
| #44 | nexus-crm as a vertical plugin for the admin template | `type:feature`, `area:admin`, `status:ready`, `priority:p1` | This change: ADR 0001 (accepted 2026-10-26), organizations as workspaces, the app under `/nexus`, MCP at `/api/nexus/mcp`. Open: CI for the `nexus` project, cutover runbook. |

Closed on 2026-10-17 as resolved by #29 (`0180b63`): #1 (RBAC and permission matrix), #2 (row-level scope), #3 (audit trail), and #9 (system parameters). Closed by #31: #34. Closed by #33: #35 and #36. Closed by #32: #37. Closed by #39: #38. Closed by #50: #47. Closed by #51: #45. Closed by #52: #46. Closed by #55: #54. Closed by #57: #53. #41 (merged) refs #40 but does not close it.

Proposed milestones, for a person with permission to create them:

- **M1 Foundation.** [RBAC](https://en.wikipedia.org/wiki/Role-based_access_control) (#1), row-level scope (#2), audit (#3), and these standards (#16).
- **M2 Operations.** Background jobs (#5), notification outbox (#6), system parameters (#9).
- **M3 Operator workflows.** Access windows (#4), state machine (#7), data grid (#8), script runner (#10).

## Known blockers

- D1 on `main` still uses the placeholder database id `DATABASE_ID`.
- Workers CPU time and startup time have not been measured on a deployed Worker.
- E2E covers first-admin setup and recovery of an interrupted setup (on a second Worker with its own database), sign-in (wrong credentials, lockout, per-IP throttle, invalid sessions), password recovery (forgot and reset, invalid and expired tokens, who may start it, throttling), roles and the permission matrix (what each role may open and do, the owner-only `role` field), user and Media CRUD with the audit trail, row scope (lists, ids, screens, export, users, the scope tree), client security (the owner settings API and panel, the client route's refusals), and the admin and frontend smoke checks (homepage links, sign-out). A valid Firebase token is covered only by the int and runtime tests.
- Cloudflare Queues for background jobs (#5) do not exist yet, so jobs run from the cron only.

## This change

Refs #44. It does not close it: CI for the `nexus` E2E project and the `nexus-crm-prod` cutover runbook are still open. ADR 0001 (`docs/adr/0001-nexus-crm-service-binding.md`) was accepted on 2026-10-26 and describes each phase.

- **Proxy** (`src/nexus`, `src/app/api/nexus/[...path]`, `src/app/nexus-services.ts`):
  - `/api/nexus/v1/*`, `/health` and `/auth/me` (read-only) are forwarded to the optional `NEXUS` binding.
  - Payload authenticates the caller.
  - The keys `nexus:read`, `nexus:write` and `nexus:admin` map to Nexus roles; full access maps to owner.
  - The request carries an HMAC-signed `x-nexus-identity` header, valid for 60 s, that names the user and the workspace.
  - The keys and the sidebar link exist only while the binding does.
- **Organizations as workspaces** (`src/nexus/workspaces.ts`): one workspace per organization, keyed by id and creation time. The user's organizations and their descendants are open to them; with no assignment they get the default workspace. `GET /api/nexus/workspaces` lists them, and the `nexus_org` cookie or `x-nexus-org` header picks one.
- **App** (`src/app/nexus/[[...path]]`): the embedded Nexus SPA at `/nexus` with Nexus's CSP. It needs a session and a Nexus role, and redirects to the admin login otherwise.
- **MCP** (`/api/nexus/mcp`): the template looks up the token's owner over the binding, checks their current grants and scope, and signs the call. Nexus refuses MCP tokens without that identity.
- Nexus side: AIKitLLC/nexus-crm#114.
- `wrangler.jsonc`: the binding stays commented.
- E2E: Nexus runs as its own `wrangler dev` (`E2E_NEXUS_DIR`); project `nexus`, 16 cases. Not in CI yet, because the Nexus repository is private.

## Acronyms

| Acronym | Meaning |
| --- | --- |
| API | [Application programming interface](https://en.wikipedia.org/wiki/API) |
| CI | [Continuous integration](https://en.wikipedia.org/wiki/Continuous_integration) |
| CLI | [Command-line interface](https://en.wikipedia.org/wiki/Command-line_interface) |
| CMS | [Content management system](https://en.wikipedia.org/wiki/Content_management_system) |
| CPU | [Central processing unit](https://en.wikipedia.org/wiki/Central_processing_unit) |
| CT | [Central Time](https://en.wikipedia.org/wiki/Central_Time_Zone) |
| D1 | [Cloudflare D1](https://developers.cloudflare.com/d1/), Cloudflare's SQLite database (a product name) |
| E2E | [End-to-end testing](https://en.wikipedia.org/wiki/Software_testing#End-to-end_testing) |
| IP | [Internet Protocol address](https://en.wikipedia.org/wiki/IP_address) |
| KiB, MiB | [Kibibyte and mebibyte](https://en.wikipedia.org/wiki/Byte#Multiple-byte_units) |
| KV | [Cloudflare Workers KV](https://developers.cloudflare.com/kv/), a key-value store |
| MIT | [MIT License](https://opensource.org/license/mit) |
| R2 | [Cloudflare R2](https://developers.cloudflare.com/r2/), Cloudflare's object storage (a product name) |
| RBAC | [Role-based access control](https://en.wikipedia.org/wiki/Role-based_access_control) |
| SHA | [Secure Hash Algorithm](https://en.wikipedia.org/wiki/Secure_Hash_Algorithms); here, the Git commit hash |
| WAF | [Web application firewall](https://developers.cloudflare.com/waf/) |
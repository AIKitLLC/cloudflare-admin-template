# Design

How this template is put together: what runs where, how a request is decided, what is stored, and where to extend it. Everything here is taken from the code in this tree. Anything not verified is marked **Not verified**.

This page is the overview. [ARCHITECTURE.md](ARCHITECTURE.md) is the module-by-module map and the module boundary rules. The feature documents ([RBAC](rbac.md), [row scope](row-scope.md), [jobs](jobs.md), [system parameters](system-parameters.md), [admin access](admin-access.md), [Firebase clients](firebase-client-auth.md), [Worker build](worker-build.md)) hold the detail this page links to.

## Goals and constraints

- An admin back office for Cloudflare: Payload CMS 3 and Next.js (App Router), packaged as one Cloudflare Worker with OpenNext.
- State lives in Cloudflare D1 (SQLite) and R2. There is no Durable Object. KV and Queues are optional.
- Default deny. A user has no access until a role grants it, and a limited user sees only the rows in their organizational scope.
- Secrets never go into the database, the audit trail, job payloads or logs in clear text.
- Every top-level directory under `src/` is a module with one public `index.ts`. A unit test enforces the boundaries (see ARCHITECTURE.md).

## Runtime architecture

```mermaid
flowchart LR
  browser["Browser / admin user"]
  client["Native client (Firebase)"]
  cf["Cloudflare edge<br/>Access, WAF rate limit"]
  worker["Worker: custom-worker.ts<br/>fetch / queue / scheduled"]
  next["OpenNext handler<br/>Next.js App Router"]
  payload["Payload CMS<br/>collections, hooks, access"]
  d1[("D1<br/>binding D1")]
  r2[("R2<br/>binding R2")]
  kv[("KV (optional)<br/>SYSTEM_PARAMETERS_KV")]
  queue[["Queue (optional)<br/>JOB_QUEUE"]]
  nexus["CRM Worker (optional)<br/>service binding NEXUS"]
  cron(("Cron<br/>every 5 min"))

  browser --> cf --> worker
  client --> worker
  worker --> next --> payload
  payload --> d1
  payload --> r2
  payload -.-> kv
  next -. "/nexus, /api/nexus" .-> nexus
  cron --> worker
  queue -.-> worker
  payload -. "enqueue job id" .-> queue
```

- `wrangler.jsonc` sets `main` to `custom-worker.ts`. It re-exports the OpenNext `fetch` handler and adds `queue` and `scheduled` handlers. Both forward to the same OpenNext handler as an internal `POST https://jobs.internal/jobs-worker`, so Payload is bundled once.
- The Next.js app serves the public homepage, the Payload admin and REST/GraphQL routes, and a few custom routes (table below).
- Bindings and the Payload config are wired in `src/payload.config.ts`. In production it reads the bindings from `getCloudflareContext`. During `next dev`, the Payload CLI and `next build` it reads them from Wrangler's `getPlatformProxy` (local D1 and R2). Tests use an isolated local store.

### Routes

| Route                                           | Source                              | Auth                                              | Purpose                                                                                                                                                         |
| ----------------------------------------------- | ----------------------------------- | ------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/`                                             | `src/app/(frontend)`                | None                                              | Homepage placeholder. Shows the user's email when signed in.                                                                                                    |
| `/admin/*`                                      | `src/app/(payload)/admin`           | Payload session                                   | Admin panel, including the custom views below.                                                                                                                  |
| `/admin/permission-matrix`                      | `src/rbac/admin`                    | Session, matrix permissions                       | Edit role grants.                                                                                                                                               |
| `/admin/job-monitor`                            | `src/jobs/admin`                    | Session, `jobs:read`                              | List, trigger and retry jobs.                                                                                                                                   |
| `/admin/client-security`                        | `src/client-security/admin`         | Session, stored `owner` role                      | Firebase trust settings and quotas.                                                                                                                             |
| `/api/{collection}`                             | `src/app/(payload)/api/[...slug]`   | Session, RBAC                                     | Payload REST for every collection.                                                                                                                              |
| `/api/{collection}/export`                      | `src/access/export`                 | Session, `export` permission                      | CSV export, capped at 2000 rows.                                                                                                                                |
| `/api/users/first-register`                     | `src/auth/first-admin-setup.ts`     | None, single setup claim, throttled               | Create the first admin.                                                                                                                                         |
| `GET /api/rbac/matrix`, `POST /api/rbac/grants` | `src/rbac/endpoints`                | Session, `role-permissions` permissions           | Read the matrix (`role-permissions:read`) and set one grant (create and update on `role-permissions`, plus the privilege guard). Full-access roles stay locked. |
| `/api/jobs/trigger`, `/api/jobs/:id/retry`      | `src/jobs/endpoints`                | Session, `jobs:trigger` or `jobs:retry`           | Queue or re-queue a registered job.                                                                                                                             |
| `/api/graphql`, `/api/graphql-playground`       | `src/app/(payload)/api/graphql*`    | Session, RBAC                                     | GraphQL. Payload disables the playground in production by default.                                                                                              |
| `/api/client/v1/me`                             | `src/app/api/client/v1/me`          | Firebase App Check and ID token                   | Example native-client route.                                                                                                                                    |
| `/api/admin/client-security`                    | `src/app/api/admin/client-security` | Session, stored `owner` role                      | Settings read and save for the panel.                                                                                                                           |
| `/jobs-worker`                                  | `src/app/jobs-worker`               | `jobs.internal` host and `x-jobs-internal` secret | Internal queue and cron dispatch. Answers 404 to anything else.                                                                                                 |
| `/nexus/*`, `/api/nexus/*`                      | `src/nexus`, `src/app/nexus*`       | Session, `nexus:*` permissions                    | Optional CRM bridge. Needs the `NEXUS` binding.                                                                                                                 |

## Request flow

An authenticated REST call, from the edge to D1:

```mermaid
sequenceDiagram
  autonumber
  participant B as Browser
  participant E as Cloudflare edge
  participant W as Worker (OpenNext + Next.js)
  participant P as Payload
  participant A as RBAC pipeline
  participant D as D1

  B->>E: HTTPS request with session cookie
  E->>E: Access policy, WAF rate limit
  E->>W: forward (CF-Connecting-IP set)
  W->>P: route handler calls Payload
  P->>P: beforeOperation hooks (IP throttle, password policy, owner guards)
  P->>A: collection access(user, action)
  A->>D: load the user's grants once per request
  A->>A: policy gates, then full access, grant, self service, else deny
  A-->>P: allow, deny, or a Where for row scope
  P->>D: query with the Where applied
  P->>P: field access, beforeChange / afterChange hooks
  P->>D: audit row (fail-open) for audited collections
  P-->>B: JSON response
```

The access decision (`evaluateCollectionAccess`, `src/access`), in order:

1. **Policy gates** (`beforeGrantGates`). A gate can only deny; it cannot grant.
2. **Unauthenticated** requests are denied, except `read` on collections that opt in with `anonymousRead` (`media`).
3. **Full access** (`roles.grantsFullAccess`) is allowed and is not row scoped.
4. **Permission grant**: the `{collection}:{action}` key must be granted to one of the user's roles. Row-scope contributors then add a `Where`.
5. **Self service** (on `users` only): read and update of the caller's own document when no broader grant exists. Self-service fields are `email` and `password`.
6. **Deny**.

Field access uses the same cached grants. Reading without field permission removes the field from the response. Writing without it drops the incoming value.

### Background job flow

```mermaid
sequenceDiagram
  participant U as Admin or code
  participant P as Payload (jobs collection)
  participant D as D1
  participant Q as Queue (optional)
  participant C as Cron (*/5)
  participant W as Worker
  participant R as Job runner

  U->>P: POST /api/jobs/trigger { name, payload }
  P->>D: insert PENDING row (source of truth)
  alt JOB_QUEUE bound
    P->>Q: send { jobId }
    Q->>W: queue handler
  else no queue
    C->>W: scheduled handler
  end
  W->>R: POST jobs.internal/jobs-worker (secret header)
  R->>D: claim row (conditional UPDATE, lease)
  R->>R: run registered handler, renew lease
  R->>D: SUCCESS, or retry with backoff, or FAILED
```

Delivery is at-least-once. A handler must be idempotent. See [jobs.md](jobs.md).

## Data model

All tables are in D1. Payload creates them from the collection definitions, and the committed migrations in `src/migrations` (with a JSON schema snapshot each) apply them in production.

```mermaid
erDiagram
  users }o--o{ roles : "users_rels.roles"
  users }o--o{ organizations : "users_rels"
  users }o--o{ branches : "users_rels"
  users }o--o{ data_classes : "users_rels"
  users ||--o{ users_sessions : has
  roles ||--o{ role_permissions : grants
  permissions ||--o{ role_permissions : "granted to"
  organizations ||--o{ organizations : parent
  organizations ||--o{ branches : contains
  branches ||--o{ branches : parent
  data_classes ||--o{ data_classes : parent
  records }o--|| organizations : in
  records }o--|| branches : in
  records }o--|| data_classes : classed
  audit_logs ||--o{ audit_logs_changes : changes
  client_security_state ||--o{ client_security_versions : revisions
  client_security_state ||--o{ client_security_audit : history
```

| Table                                                                                 | Defined in                                                 | Holds                                                                                                                                              |
| ------------------------------------------------------------------------------------- | ---------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `users`, `users_rels`, `users_sessions`                                               | `src/collections/Users.ts`                                 | Accounts (email, hash, salt, lockout fields, `role` of `owner`/`admin`/`editor`), role and scope assignments, active sessions.                     |
| `media`                                                                               | `src/collections/Media.ts`                                 | File metadata and `alt`. The file itself is in R2.                                                                                                 |
| `roles`, `permissions`, `role_permissions`                                            | `src/rbac`                                                 | Roles, the permission catalog (kept in sync with the code at startup), and grants (`granted: false` is an explicit deny).                          |
| `organizations`, `branches`, `data_classes`                                           | `src/scope`                                                | Scope trees. Each node has `parent` and a `scope_path` such as `/12/40/`; a branch also has its organization.                                      |
| `records`                                                                             | `src/scope`                                                | Example scoped collection (`title`, organization, branch, data class).                                                                             |
| `system_parameters`                                                                   | `src/system-parameters`                                    | Key, category, `value_type`, JSON `value`, `sensitive`.                                                                                            |
| `jobs`                                                                                | `src/jobs`                                                 | Name, redacted payload, status, attempt counters, lease and claim token, idempotency key, redacted error and logs.                                 |
| `audit_logs`, `audit_logs_changes`                                                    | `src/audit`                                                | One row per audited create, update or delete, and its field changes. Append-only.                                                                  |
| `client_security_state`, `_versions`, `_counters`, `_audit`                           | `src/collections/ClientSecurity.ts`, `src/client-security` | Revisioned Firebase trust settings, the digest of each revision, per-bucket quota counters, and owner actions. Hidden; only the store writes them. |
| `login_throttle`                                                                      | `src/collections/LoginThrottle.ts`                         | Per-IP counters for sign-in and recovery routes. Hidden; only `src/auth/login-throttle.ts` writes it.                                              |
| `setup_state`                                                                         | `src/collections/SetupState.ts`                            | The single row that claims first-run setup. Hidden.                                                                                                |
| `payload_kv`, `payload_preferences`, `payload_locked_documents`, `payload_migrations` | Payload                                                    | Payload internals. `payload_kv` also holds the system-parameter cache version and the RBAC upgrade-promotion marker.                               |

The ER diagram shows the relationships used by the template's own modules; Payload's internal relation tables are omitted.

R2 holds the uploaded media files (binding `R2`). KV is optional and only caches system parameters; it is never the source of truth.

## Authentication and security model

Layers, from the outside in:

1. **Cloudflare Access** in front of `/admin` and `/api/users/*` is required in production (steps in [admin-access.md](admin-access.md)). A WAF rate-limit rule on the auth routes is recommended on top. Neither is configured by this repository.
2. **Origin checks.** `serverURL`, CORS and CSRF use `PAYLOAD_PUBLIC_SERVER_URL` plus `PAYLOAD_ALLOWED_ORIGINS`. Production startup throws without the public URL.
3. **Sessions.** Payload cookie sessions, `Secure` and `SameSite=Lax` in production. Per-account lockout after 5 failures for 10 minutes. Reset tokens last 60 minutes.
4. **Per-IP throttling** (`login_throttle`, 15-minute windows) on sign-in, forgot-password, reset-password, refresh-token and first-run setup. In production a request without `CF-Connecting-IP` is refused, and an unavailable D1 binding answers 503 rather than skipping the limit.
5. **Password policy.** 12 to 256 characters on setup, create, update and reset. Hashing is PBKDF2 through Payload with `auth.passwordHashIterations` set for the Workers runtime (see `src/payload.config.ts`).
6. **RBAC and field access.** Default deny, evaluated as in [Request flow](#request-flow). The `super-admin` role cannot lose full access or be deleted, and the last full-access holder cannot be removed. Privilege guards stop users granting permissions or roles they do not hold.
7. **Row scope.** After a grant succeeds, a limited user's reads, updates, deletes and exports are filtered to their organizations, branches and data classes. Creating or retagging a row outside the scope is refused. Scope assignments are limited to what the actor already holds.
8. **Secret hygiene.** The audit trail, job payloads, job logs and masked system parameters redact secret-like keys and values. Sensitive system parameters return `null` on every API surface. System parameters are not an encrypted store; credentials belong in Worker secrets.
9. **First admin.** A single-row claim in `setup_state` ensures one first admin even under concurrent requests. Until the first admin exists, whoever completes setup becomes the admin, so enable Access first or create the admin immediately.

Separate trust domains:

- **Firebase native clients** are not Payload users. `/api/client/v1/*` routes require a valid App Check token and an anonymous-auth ID token, then atomic UID, IP and global quota admission, and respond `private, no-store` with no cookie. The trust settings are owner-managed and versioned (`/admin/client-security`). Nothing is enabled by default.
- **Internal job dispatch** is reachable only with the `jobs.internal` host and the `JOBS_INTERNAL_SECRET` header; otherwise `/jobs-worker` answers 404. The secret must be at least 32 characters and is a Worker secret, not a variable.
- **CRM bridge** (optional). The template authenticates the user with Payload, checks `nexus:*` permissions, strips the user's cookies and `Authorization` header, and forwards over the service binding with one `x-nexus-identity` header signed with HMAC-SHA256 (`NEXUS_BRIDGE_SECRET`) and valid for 60 seconds. The CRM Worker itself is outside this repository. See [the ADR](adr/0001-nexus-crm-service-binding.md).

Operational limits stated in the code and docs: the template's CPU time per request and its Worker startup time have **not been measured** (see the plan note in the README). The audit write is fail-open: a failed audit write is counted and logged, and does not fail the user's change.

## Directory layout

```text
src/
  app/               route layer: (frontend), (payload) admin + REST + GraphQL, api/*, nexus, jobs-worker
  access/            RBAC decision pipeline, withRbac, field access, export, extension registries
  rbac/              roles, permissions, matrix API and view, seeding, privilege guards
  scope/             organizations, branches, data classes, row filter, withRowScope
  audit/             withAuditTrail, audit-logs collection, redaction, filter bar
  auth/              first-admin setup, throttle, password policy, Firebase verification, owner guards
  client-security/   Firebase trust settings store, rate limits, admin view, client route factory
  system-parameters/ typed parameters, getParameter, cache
  jobs/              registry, runner, delivery, persistence, endpoints, monitor, worker entry
  nexus/             optional CRM bridge
  collections/       Users, Media, hidden support tables
  config/            public URL resolution, test runtime switch
  migrations/        D1 migrations and snapshots
  payload.config.ts  composition root
custom-worker.ts     Worker entry: fetch, queue, scheduled
scripts/             ci-local.sh, worker-build, e2e helpers, first-admin and QA scripts
tests/               unit, int, e2e, helpers
docs/                feature docs, this page, ARCHITECTURE.md, adr/
```

Module dependencies run one way: `access` <- `scope` <- `rbac` <- `auth` <- `client-security`, with `collections`, `jobs`, `audit` and `system-parameters` also depending on `access`. The diagram is in [ARCHITECTURE.md](ARCHITECTURE.md#dependency-direction).

## Extension points

| To do this                                        | Use                                                                          | Notes                                                                                                                              |
| ------------------------------------------------- | ---------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Add a collection under RBAC                       | `withRbac(collection, options)` in `src/access`                              | Gets `create`/`read`/`update`/`delete`/`export` and field permissions. Restart once, then grant the keys in the permission matrix. |
| Limit rows by organization, branch and data class | `rowScope` option on `withRbac`, wrapped directly in `withRowScope`          | Boot fails if a row-scoped collection lacks the scope hooks, including one added by a plugin.                                      |
| Record field-level history                        | `withAuditTrail(collection, { redactFields })`                               | Wrap outside `withRowScope` and `withRbac`.                                                                                        |
| Add custom permission keys                        | `registerCatalogContributor` in `src/rbac`                                   | The CRM bridge uses this for `nexus:*`.                                                                                            |
| Add a policy that can deny                        | `registerBeforeGrantGate` in `src/access`                                    | A gate can only deny.                                                                                                              |
| Add a row filter                                  | `registerRowScopeContributor` in `src/access`                                | Returns a `Where`.                                                                                                                 |
| Run work outside an HTTP request                  | `defineJob` in `src/jobs`                                                    | Validate the payload, keep the handler idempotent.                                                                                 |
| Read an operational setting                       | `getParameter(payload, key, { default })`                                    | Server-side only.                                                                                                                  |
| Add a native-client route                         | `createManagedFirebaseClientRoute` from `src/client-security/client`         | See `src/app/api/client/v1/me/route.ts`. Never accept a client-chosen UID.                                                         |
| Add an admin view                                 | `admin.components.views` and `afterNavLinks` in `src/payload.config.ts`      | Put the component in `src/<module>/admin`.                                                                                         |
| Add a D1 migration                                | `pnpm payload migrate:create`, then register it in `src/migrations/index.ts` | `--skip-empty` writes nothing when the schema is unchanged.                                                                        |
| Add a binding                                     | `wrangler.jsonc`, then `pnpm generate:types:cloudflare`                      | Keep optional bindings commented until the resource exists, because Wrangler refuses to deploy a binding to a missing resource.    |

A new module follows the rules at the end of [ARCHITECTURE.md](ARCHITECTURE.md#rules-for-the-next-module).

## Build and deploy

`pnpm build:worker` runs `next build --webpack` through OpenNext and then `scripts/worker-build`, which patches the generated handler where needed ([worker-build.md](worker-build.md)). `pnpm run deploy` applies D1 migrations (`payload migrate`, then `PRAGMA optimize`) and deploys the Worker. CI never deploys. The deploy button provisions resources only; it does not create the first admin ([demo-deployment.md](demo-deployment.md)).

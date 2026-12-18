# Full-stack end-to-end suite (backend v2 + frontend + log-services)

Starts **two complete installations** and drives them like operators: A (centralized, shared catalog owner) and
B (arena). Each has its own log-services process, backend v2, Vite frontend, disposable scoring schema (built from
the real business migrations) and disposable service schema. Active schemas and running dev servers are never touched.

```sh
cd webadmin
npm run e2e                 # build, start both installations, run, stop and drop schemas
E2E_KEEP=1 npm run e2e      # leave the stack running for debugging (see .cache/state.json and .cache/*.log)
npx playwright show-report e2e/.cache/report
```

## Dependencies

| Dependency | Why | Check |
| --- | --- | --- |
| PostgreSQL (local, 127.0.0.1/localhost) with the existing `scoring_local` and `log_services_local` databases | Scoring and service data; the suite refuses non-local hosts | `psql --version` |
| Database roles allowed to `CREATE SCHEMA` in both databases | Each run creates and drops `e2e_scr_*` / `e2e_svc_*` schemas | — |
| `webadmin/server/.env` (`DB_HOST/PORT/NAME/USER/PASS`) and `log-services/.env` (`LOG_SERVICE_DB_*`) | Connection settings only; schemas are chosen by the suite | — |
| Go toolchain (1.25) | Builds the log-services binary into `.cache/` | `go version` |
| Node.js and installed dependencies in `webadmin` and `webadmin/server` | Backend build (`npm run build`), Vite, `pg`/`dotenv` reused from the server | `npm ci` in both |
| `@playwright/test` (devDependency) and Chromium | Browser and API automation | `npx playwright install chromium` |
| Free loopback ports | Picked automatically per process | — |

Not needed: `psql`, Ansible, the cloud role, network access beyond loopback.

Both installations get the same operator account and role IDs (`support/stack.ts`): accounts are not synchronized,
and records stamped `created_by`/`updated_by` cannot apply on a node where the account is missing.

## What it covers

1. Each node configures its identity and responsibilities in the UI.
2. Pairing: peer drafts (shared catalog preselected), one-time incoming credentials, identity + registry verification.
3. Identical owners on both nodes, record adoption, peer mode, matching registry fingerprints.
4. Activation in both directions, then **Enable processing** on both nodes (paused on new installations).
5. A planning change on A appears **live** on B's open screen (change stream, no reload); B's edit is refused.
6. Draw, schedule generation, Start and Finish on A replicate to B (arena assignment and projected next corner).
7. Fenced arena delegation to B through the Arenas dialog on both nodes; A is fenced, B executes, A receives it.
8. Replication progress shows delivered attempt history.

Multi-node cloud topology (A1/A2/C1/C2/cloud) and resource measurements are covered by the log-services
acceptance test: `log-services/cmd/log-services/acceptance_test.go`.

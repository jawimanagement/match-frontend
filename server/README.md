# Scoring administration server

Express API for authentication, events, athletes, contingents, drawings, schedules, medal rules, winners, and dashboards. All source is checked with strict TypeScript.

## Architecture

- `src/domain/`: entities, score defaults, winner selection, class requirements, and progression policies. No Express, Knex, bcrypt, JWT, or environment dependencies.
- `src/application/contracts/`: transport-independent inputs, actors, pagination, and response contracts.
- `src/application/ports/`: repository, password, and token interfaces owned by the application. Dynamic SQL projections cross these interfaces as `unknown` rather than `any`.
- `src/application/services/` and `src/application/auth/`: injected application commands and queries. Authentication orchestrates credential verification, token creation, and session persistence.
- `src/infrastructure/`: injectable Knex repositories, audit persistence, database/environment configuration, workbook parsing, validation schemas, security adapters, and persistence mappers. Schedule adapters are separated into battle, pool, and shared operations.
- `src/presentation/http/`: controller and router factories, response envelopes, error handling, and authentication middleware. Controllers translate Express requests into application inputs and actor identities.
- `src/main/container.ts`: the composition root. This is where concrete adapters are connected to application services and HTTP handlers.
- `src/index.ts`: constructs the application and starts listening.
- `src/database/migrate/`: existing migration source files and migration history; migration SQL and filenames are retained.

Dependencies point toward domain and application interfaces. Neither layer imports infrastructure or presentation code. HTTP modules never import concrete repositories. Architecture tests enforce these boundaries. Importing `createHttpApp` does not create database clients or start a listener.

SQL repositories retain atomic multi-table operations and audit calls. Express requests never enter persistence; mutations receive a plain `{ id }` actor. Repository factories receive their databases, configuration, audit logger, and ID generator explicitly.

## Commands

Run commands from `server/` with Node.js 22.18+ (verified with Node.js 26).

- `npm run typecheck`: strict source, test, and development-tooling checks.
- `npm run build`: compile production code into `dist/`.
- `npm start`: run the compiled server.
- `npm run dev`: compile, watch source, and restart the compiled server on changes.
- `npm test`: compile and run regression tests in `.test-dist/`.
- `npm run migrate:up` / `npm run migrate:down`: compile and run existing migrations from JavaScript output, retaining their original `.ts` names in migration history.
- `npm run migrate:make -- migration_name`: create a new TypeScript migration in the source directory.

Development and migration commands use compiled JavaScript because the installed TypeScript 7 compiler is incompatible with the old ts-node compiler API. No additional runtime dependencies are needed. Existing environment files and variable names are retained. Environment loading occurs in infrastructure configuration, not inside domain or application services.

## Behavior and verification

The HTTP route manifest records the original 56 endpoints and their order. Regression tests exercise every route, public login, authorization failures, response envelopes, actor translation, authentication session identity, bcrypt compatibility, token lifetime, schedule defaults and progression, draw numbering, audit writes, workbook rows, and migration paths.

Tests use injected services and fake SQL execution; they never connect to MySQL or apply migrations. The fake transaction tests check transaction intent and command ordering, not a real database's rollback behavior. Live database integration remains an environment-level verification step.

Existing business behavior is retained, including session IDs in login responses, strict progression comparisons, pool-derived schedule sessions, and existing medal calculation SQL. Refactoring does not silently correct those rules. Frontend files are outside this server-only change.

## PostgreSQL canonical entities

A separate PostgreSQL connection is exported by
`src/infrastructure/database/knexPostgresDB.ts`. It reads `DB_HOST`, `DB_USER`,
`DB_PASS`, and `DB_NAME` from the existing environment loader. Optional values
are `DB_PORT` (5432), `DB_SCHEMA` (public), and `DB_SSL` (false). When enabled,
TLS verifies the server certificate. See `.env.postgres.example` for names and
placeholder values; credentials belong in the uncommitted environment file.

- `npm run pg:check`: build and test the application login.
- `npm run pg:validate`: validate the local Prisma schema.
- `npm run pg:migrate`: apply committed PostgreSQL migrations with Prisma Migrate.
- `npm run pg:migrate:status`: inspect PostgreSQL migration history.
- `npm run pg:migrate:diff`: inspect differences from the live database to the
  local schema; this command prints SQL without applying it.

The initial migration creates the 21 canonical entities from
`@musthida/scoring-entities@1.0.6`, plus their enums, indexes, and foreign keys.
The reviewed schema snapshot and immutable migration history live under
`src/database/postgres/`; `prisma.pg.config.ts` specifies this independent path.
The initial DDL runs in one PostgreSQL transaction. The application role owns
its database and schema objects and does not need superuser or CREATEDB access.

For a later package/schema update, review the new schema, generate and inspect a
new SQL migration, and commit it before running `pg:migrate`. Do not overwrite
an applied migration or use `migrate reset` against the VM database.
`pg:migrate` deploys history without a shadow database.

Legacy API repositories still use the separate `MAIN_DB_*`/`DEWAN_DB_*` MySQL
connections and `src/database/migrate/` history. They contain MySQL-specific
SQL and legacy tables; this change does not move their existing records or route
queries to PostgreSQL. Import the new connection in canonical PostgreSQL
repositories as those are implemented.

The VM database `scoring_dev` was provisioned and the initial migration applied
on 2026-11-07. Application login and all 21 entity tables were verified, and
`pg:migrate:diff` reported no differences. Re-running `pg:migrate` uses the
recorded migration history. This follows Prisma's
[deploy workflow](https://www.prisma.io/docs/orm/v7/reference/prisma-cli-reference#migrate-deploy).

## API v2

The independent `/v2` API now uses the canonical PostgreSQL entities. See
[ARCHITECTURE.md](docs/v2/ARCHITECTURE.md) for structure, extension rules and concerns,
[API.md](docs/v2/API.md) for routes, Swagger and startup,
[AUTHENTICATION.md](docs/v2/AUTHENTICATION.md) for cookie authentication,
the current-user helper and revocation, and
[OPERATIONS.md](docs/v2/OPERATIONS.md) for offline deployment, memory and audit.

Swagger is served locally at `/v2/docs/`; no CDN is required. The existing
combined server keeps `/api` available. For a smaller PostgreSQL-only process,
use `npm run build && npm run start:v2`. This does not switch the frontend to v2.

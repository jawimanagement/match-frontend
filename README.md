# Pencak Silat scoring frontend

React and TypeScript frontend for administrators, judges, and scoring displays. The frontend is served under `/v2/`. The separate `server/` project is outside this refactor and is not included in frontend checks.

## Development

Use Node.js 22.18+ (Node.js 26 was used for verification) and install dependencies with `npm ci`.

- `npm run dev`: start the frontend development server.
- `npm run typecheck`: check all frontend source and strictly check the domain, application, transport, and tests.
- `npm test`: run regression and architecture boundary tests using Node's native TypeScript support.
- `npm run build`: check types, then create the production build in `dist/`.
- `npm run lint`: run the existing frontend lint rules, excluding `server/`.

Keep the existing `VITE_*` configuration in your local environment files. The scoring host is selected through the initialization screen; the admin API uses `VITE_ADMIN_API_URL`.

## Structure

- `src/domain/`: framework-independent category identifiers, judge decisions, authentication contracts, and tournament rules.
- `src/application/`: application actions, route access decisions, and HTTP/realtime ports. No React, Axios, or infrastructure dependencies.
- `src/infrastructure/`: Axios clients and websocket transport adapters.
- `src/presentation/`: pages, components, layouts, form validation, context providers, and UI stores.
- `src/app/`: router and dependency composition. `bootstrap.ts` connects application ports to concrete adapters and supplies settings from the stores.
- `src/shared/`: reusable formatting, file export, and legacy bracket utilities.

Use `@/` for source imports. Application actions depend on injected ports; screens call those actions. Domain code stays free of UI and transport dependencies. `tests/architecture.test.ts` enforces the import directions.

## Preserved behavior

The refactor retains routes and redirects, persisted store keys, endpoint paths, request payloads, scoring decisions, tournament seeding and byes, schedule winner references, API header formats, and the existing rule that only HTTP 200 is accepted. Regression tests cover these contracts without a running server.

All runtime source and root tooling are TypeScript. The domain, application, transports, and tests use strict checking. Legacy UI code still uses the existing permissive compiler settings and has lint findings, including broad data types and effect-driven state updates; those checks are retained rather than hidden. Live judging and websocket integration should also be exercised against the deployed scoring system before release.

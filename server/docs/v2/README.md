# API v2 documentation

Read in this order:

1. [ARCHITECTURE.md](ARCHITECTURE.md): layers, file map, workflow pattern, write
   ordering, rules of thumb and code patterns. Start here before changing code.
2. [API.md](API.md): how to run v2 locally and what each endpoint accepts and returns.
3. [AUTHENTICATION.md](AUTHENTICATION.md): cookies, CSRF, refresh, revocation and
   the in-memory session cache.
4. [OPERATIONS.md](OPERATIONS.md): memory, offline deployment, audit guarantees,
   verification commands and environment variables.
5. [LOG_SERVICE.md](LOG_SERVICE.md): the `/v2/log/service/*` proxy, peer
   configuration, and the PostgreSQL change-capture outbox.

The live contract is Swagger at `/v2/docs/` (`/v2/openapi.json`). If these docs
and Swagger disagree, Swagger and the code win; update the doc.

Related: the frontend v2 workspace is described in `webadmin/V2_IMPLEMENTATION.md`;
legacy port status is in `webadmin/TODOS.md` and `server/TODOS.md`.

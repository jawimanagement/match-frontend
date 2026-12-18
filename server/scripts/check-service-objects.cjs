#!/usr/bin/env node
// Reject business migration SQL that would drop, alter, truncate, rename or redefine Log Service peer metadata
// (log_service_peer_* tables, functions and triggers). Prisma diffs do not know these objects and would
// otherwise propose dropping ownership, receipts and guards. Usage:
//   node scripts/check-service-objects.cjs                 # every committed migration.sql
//   node scripts/check-service-objects.cjs file.sql ...    # specific files
//   prisma migrate diff ... --script | node scripts/check-service-objects.cjs -   # a generated diff on stdin
"use strict";
const fs = require("node:fs");
const path = require("node:path");

const protectedPrefix = /log_service_peer_/i;
const forbidden = /^\s*(drop|alter|truncate|comment\s+on|create\s+or\s+replace|grant|revoke)\b/i;

/** Return offending statements; dollar-quoted bodies are removed so their contents are not split or matched. */
function findViolations(sql) {
  const withoutBodies = sql.replace(/\$([A-Za-z_]*)\$[\s\S]*?\$\1\$/g, "$$$$").replace(/--[^\n]*/g, "");
  return withoutBodies.split(";").map(statement => statement.trim()).filter(statement => forbidden.test(statement) && protectedPrefix.test(statement));
}

/** Read migration files from arguments, stdin ("-") or the committed migrations directory. */
function sources(args) {
  if (args.length === 1 && args[0] === "-") return [["stdin", fs.readFileSync(0, "utf8")]];
  if (args.length) return args.map(file => [file, fs.readFileSync(file, "utf8")]);
  const root = path.resolve(__dirname, "../src/database/postgres/migrations");
  return fs.readdirSync(root, { withFileTypes: true }).filter(entry => entry.isDirectory()).sort((a, b) => a.name.localeCompare(b.name))
    .map(entry => path.join(root, entry.name, "migration.sql")).filter(file => fs.existsSync(file)).map(file => [path.relative(process.cwd(), file), fs.readFileSync(file, "utf8")]);
}

if (require.main === module) {
  let failed = false;
  for (const [name, sql] of sources(process.argv.slice(2))) {
    for (const statement of findViolations(sql)) {
      failed = true;
      console.error(`${name}: refuses to change Log Service peer metadata:\n  ${statement.split("\n")[0].slice(0, 200)}`);
    }
  }
  if (failed) {
    console.error("Remove these statements. Peer metadata is installed by log-services; see log-services/docs/ARENA_SYNC_OPERATIONS.md.");
    process.exit(1);
  }
}

module.exports = { findViolations };

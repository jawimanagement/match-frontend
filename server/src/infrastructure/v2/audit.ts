import type { Knex } from "knex";
import { appendFile, mkdir, stat } from "node:fs/promises";
import path from "node:path";
import { ulid } from "ulid";
import type { AuditContext } from "../../domain/v2/contracts";

/** Redact credential fields recursively while preserving the audit payload shape. */
export function redact(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(redact);
  if (value && typeof value === "object") {
    if (value instanceof Date) return value.toISOString();
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [
        key,
        /password|token|secret|cookie|authorization/i.test(key)
          ? "[REDACTED]"
          : redact(item),
      ]),
    );
  }
  return value;
}
export class AuditWriter {
  /** Inject the audit database and an overridable private spool path. */
  constructor(
    private readonly db: Knex,
    private readonly fallbackFile = path.resolve(
      process.cwd(),
      "var/v2-audit-fallback.jsonl",
    ),
  ) {}
  /** Build a canonical log row with request correlation and a redacted payload. */
  record(
    table: string,
    id: string,
    operation: "create" | "update" | "delete",
    status: "success" | "failed",
    data: unknown,
    context: AuditContext,
    message: string | null = null,
  ) {
    return {
      id: ulid(),
      operation,
      status,
      message,
      data: { ...context, payload: redact(data) },
      reference_table: table,
      reference_column: "id",
      reference_value: id,
      created_at: Date.now(),
      increment: 1,
    };
  }
  /** Write success using the caller's transaction so audit and business data commit together. */
  async success(
    trx: Knex.Transaction,
    table: string,
    id: string,
    operation: "create" | "update" | "delete",
    data: unknown,
    context: AuditContext,
  ) {
    const row = this.record(table, id, operation, "success", data, context);
    await trx("logs").insert({ ...row, data: JSON.stringify(row.data) });
  }
  /** Insert the success records for a bulk workflow with its transaction. */
  async successMany(
    trx: Knex.Transaction,
    changes: readonly { table: string; id: string; data: unknown }[],
    context: AuditContext,
  ) {
    if (!changes.length) return;
    const rows = changes.map(({ table, id, data }) => {
      const row = this.record(table, id, "create", "success", data, context);
      return { ...row, data: JSON.stringify(row.data) };
    });
    await trx("logs").insert(rows);
  }
  /** Record failure outside the rolled-back transaction, using the local spool if PostgreSQL is unavailable. */
  async failure(
    table: string,
    id: string,
    operation: "create" | "update" | "delete",
    data: unknown,
    context: AuditContext,
    message: string,
  ) {
    const row = this.record(
      table,
      id,
      operation,
      "failed",
      data,
      context,
      message,
    );
    try {
      // Do not hold a failed request open while bootstrap owns the source write gate.
      await this.db.transaction(async trx => {
        await trx.raw("SET LOCAL lock_timeout='250ms'");
        await trx("logs").insert({ ...row, data: JSON.stringify(row.data) });
      });
    } catch {
      // Durable handoff for the future fallback/synchronization service.
      await mkdir(path.dirname(this.fallbackFile), {
        recursive: true,
        mode: 0o700,
      });
      const size = await stat(this.fallbackFile)
        .then((file) => file.size)
        .catch(() => 0);
      if (size > 100 * 1024 * 1024) throw new Error("Audit fallback is full");
      await appendFile(this.fallbackFile, JSON.stringify(row) + "\n", {
        mode: 0o600,
      });
    }
  }
}

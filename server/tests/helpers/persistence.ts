import knex, { type Knex } from "knex";
import type { PersistenceDependencies } from "../../src/infrastructure/repositories/dependencies";
import { finalScoreData } from "../../src/domain/scoring";

export interface RecordedQuery { method: string; sql: string; bindings: readonly unknown[]; }
export function persistenceFixture(responses: unknown[]) {
  const queries: RecordedQuery[] = [];
  const transactions: string[] = [];
  const audits: { table: string; value: object; id: string; operation: string }[] = [];
  const db = knex({ client: "mysql2" });
  db.client.runner = (builder: Knex.QueryBuilder) => ({
    async run() {
      const query = builder.toSQL();
      queries.push({ method: query.method, sql: query.sql, bindings: query.bindings ?? [] });
      const result = responses.shift();
      if (result instanceof Error) throw result;
      return result;
    },
  });
  // This fake records transaction intent; it never acquires a database connection.
  Object.defineProperty(db, "transaction", { value: async (callback: (trx: Knex.Transaction) => Promise<unknown>) => {
    transactions.push("begin");
    try { const result = await callback(db as Knex.Transaction); transactions.push("commit"); return result; }
    catch (error) { transactions.push("rollback"); throw error; }
  } });
  let id = 0;
  const dependencies: PersistenceDependencies = {
    mainDB: db, dewanDB: db,
    logger: { async save(table, value, recordId, operation) { audits.push({ table, value, id: recordId, operation }); } },
    config: { MAIN_DB: { NAME: "main" }, KATEGORI: { TANDING: "combat", TANDING_PEMASALAN: "mass-combat" } } as PersistenceDependencies["config"],
    categories: { finalScoreData, tunggalReguIDS: [], gandaSoloIDS: [], tandingIDS: [], tunggalIDS: [], reguIDS: [], bakuIDS: [] },
    newId: () => `id-${++id}`,
  };
  return { db, dependencies, queries, transactions, audits, responses };
}

import type { Knex } from "knex";
import database from "../../infrastructure/database/schema";

const tableName = database.tableName.role;

export const roleTable = {
  tableName,
};

export async function up(knex: Knex): Promise<void> {
  const checkTable = await knex.schema.hasTable(tableName);
  if (!checkTable) {
    await knex.schema.createTable(tableName, (table) => {
      table
        .specificType("id", "varchar(36)")
        .primary()
        .defaultTo(knex.raw("(UUID())"))
        .notNullable();
      table.string("role").nullable().defaultTo(null);
    });
  } else {
    const columnsToAdd: {
      name: string;
      add: (table: Knex.AlterTableBuilder) => void;
    }[] = [];
    const columnCheck = await Promise.all([
      knex.schema.hasColumn(tableName, "id"),
      knex.schema.hasColumn(tableName, "role"),
    ]);

    const [hasId, hasRole] = columnCheck;

    if (!hasId) {
      columnsToAdd.push({ name: "id", add: (table) => table.increments("id") });
    }

    if (!hasRole) {
      columnsToAdd.push({
        name: "role",
        add: (table) => table.string("role").nullable().defaultTo(null),
      });
    }

    if (columnsToAdd.length > 0) {
      await knex.schema.alterTable(tableName, (table) => {
        for (const col of columnsToAdd) {
          col.add(table);
        }
      });
    }
  }
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTable(tableName);
}

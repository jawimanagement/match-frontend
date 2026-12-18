import type { Knex } from "knex";
import database from "../../infrastructure/database/schema";

const tableName = database.tableName.gender;

export async function up(knex: Knex): Promise<void> {
  const hasTable = await knex.schema.hasTable(tableName);

  if (!hasTable) {
    await knex.schema.createTable(tableName, (table) => {
      table
        .specificType("id", "varchar(36)")
        .primary()
        .notNullable()
        .defaultTo(knex.raw("(UUID())"));
      table.string("name", 255).nullable().defaultTo(null);
      table.string("alias", 255).nullable().defaultTo(null);
    });
  } else {
    const columnsToAdd: {
      name: string;
      add: (table: Knex.AlterTableBuilder) => void;
    }[] = [];

    const columnChecks = await Promise.all([
      knex.schema.hasColumn(tableName, "id"),
      knex.schema.hasColumn(tableName, "name"),
      knex.schema.hasColumn(tableName, "alias"),
    ]);

    const [hasId, hasName, hasAlias] = columnChecks;

    if (!hasId) {
      columnsToAdd.push({
        name: "id",
        add: (table) =>
          table
            .specificType("id", "varchar(36)")
            .primary()
            .notNullable()
            .defaultTo(knex.raw("(UUID())")),
      });
    }

    if (!hasName) {
      columnsToAdd.push({
        name: "name",
        add: (table) => table.string("name", 255).nullable().defaultTo(null),
      });
    }

    if (!hasAlias) {
      columnsToAdd.push({
        name: "alias",
        add: (table) => table.string("alias", 255).nullable().defaultTo(null),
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
  await database.dropConstraints(knex, tableName);
  await knex.schema.dropTable(tableName);
}

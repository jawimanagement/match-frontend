import type { Knex } from "knex";
import database from "../../infrastructure/database/schema";

const tableName = database.tableName.kategori;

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
      table.integer("min_athlete").nullable().defaultTo(null);
      table.integer("max_athlete").nullable().defaultTo(null);
      table
        .integer("status")
        .notNullable()
        .defaultTo(1)
        .comment("0 = inactive, 1 = active");
      table
        .specificType("created_by", "varchar(36)")
        .index()
        // .index()
        .nullable()
        .defaultTo(null);
      table
        .specificType("updated_by", "varchar(36)")
        // .index()
        .index()
        .nullable()
        .defaultTo(null);
      table.timestamps(true, true); // created_at and updated_at
    });
  } else {
    const columnsToAdd: {
      name: string;
      add: (table: Knex.AlterTableBuilder) => void;
    }[] = [];

    const columnChecks = await Promise.all([
      knex.schema.hasColumn(tableName, "id"),
      knex.schema.hasColumn(tableName, "name"),
      knex.schema.hasColumn(tableName, "min_athlete"),
      knex.schema.hasColumn(tableName, "max_athlete"),
      knex.schema.hasColumn(tableName, "status"),
      knex.schema.hasColumn(tableName, "created_by"),
      knex.schema.hasColumn(tableName, "updated_by"),
      knex.schema.hasColumn(tableName, "created_at"),
      knex.schema.hasColumn(tableName, "updated_at"),
    ]);

    const [
      hasId,
      hasName,
      hasMinAthlete,
      hasMaxAthlete,
      hasStatus,
      hasCreatedBy,
      hasUpdatedBy,
      hasCreatedAt,
      hasUpdatedAt,
    ] = columnChecks;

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

    if (!hasMinAthlete) {
      columnsToAdd.push({
        name: "min_athlete",
        add: (table) => table.integer("min_athlete").nullable().defaultTo(null),
      });
    }

    if (!hasMaxAthlete) {
      columnsToAdd.push({
        name: "max_athlete",
        add: (table) => table.integer("max_athlete").nullable().defaultTo(null),
      });
    }

    if (!hasStatus) {
      columnsToAdd.push({
        name: "status",
        add: (table) =>
          table
            .integer("status")
            .notNullable()
            .defaultTo(1)
            .comment("0 = inactive, 1 = active"),
      });
    }

    if (!hasCreatedBy) {
      columnsToAdd.push({
        name: "created_by",
        add: (table) =>
          table
            .specificType("created_by", "varchar(36)")
            .nullable()
            .defaultTo(null)
            .index(),
      });
    }

    if (!hasUpdatedBy) {
      columnsToAdd.push({
        name: "updated_by",
        add: (table) =>
          table
            .specificType("updated_by", "varchar(36)")
            .nullable()
            .defaultTo(null)
            .index(),
      });
    }

    if (!hasCreatedAt) {
      columnsToAdd.push({
        name: "created_at",
        add: (table) => table.timestamp("created_at").defaultTo(knex.fn.now()),
      });
    }

    if (!hasUpdatedAt) {
      columnsToAdd.push({
        name: "updated_at",
        add: (table) => table.timestamp("updated_at").defaultTo(knex.fn.now()),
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

  await database.dropConstraints(knex, tableName);

  const hasCreatedBy = await knex.schema.hasColumn(tableName, "created_by");
  const hasUpdatedBy = await knex.schema.hasColumn(tableName, "updated_by");

  if (hasCreatedBy && hasUpdatedBy) {
    await knex.schema.alterTable(tableName, (table) => {
      table
        .foreign("created_by")
        .references("id")
        .inTable(database.tableName.user)
        .onDelete("SET NULL");
      table
        .foreign("updated_by")
        .references("id")
        .inTable(database.tableName.user)
        .onDelete("SET NULL");
    });
  }
}

export async function down(knex: Knex): Promise<void> {
  await database.dropConstraints(knex, tableName);
  await knex.schema.dropTable(tableName);
}

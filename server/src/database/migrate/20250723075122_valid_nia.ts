import { Knex } from "knex";
import database from "../../infrastructure/database/schema";

const tableName = database.tableName.validNia;

export async function up(knex: Knex): Promise<void> {
  const hasTable = await knex.schema.hasTable(tableName);

  if (!hasTable) {
    await knex.schema.createTable(tableName, (table) => {
      table
        .specificType("id", "varchar(36)")
        .primary()
        .notNullable()
        .defaultTo(knex.raw("(UUID())"));
      table.integer("nia").unique().notNullable();
      table
        .integer("status")
        .notNullable()
        .defaultTo(1)
        .comment("0 = inactive, 1 = active");
      table
        .specificType("created_by", "varchar(36)")
        .index()
        .nullable()
        .defaultTo(null);
      table
        .specificType("updated_by", "varchar(36)")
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
    const columnCheck = await Promise.all([
      knex.schema.hasColumn(tableName, "id"),
      knex.schema.hasColumn(tableName, "nia"),
      knex.schema.hasColumn(tableName, "status"),
      knex.schema.hasColumn(tableName, "created_by"),
      knex.schema.hasColumn(tableName, "updated_by"),
      knex.schema.hasColumn(tableName, "created_at"),
      knex.schema.hasColumn(tableName, "updated_at"),
    ]);

    const [
      hasId,
      hasNia,
      hasSttatus,
      hasCreatedBy,
      hasUpdatedBy,
      hasCreatedAt,
      hasUpdatedAt,
    ] = columnCheck;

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

    if (!hasNia) {
      columnsToAdd.push({
        name: "nia",
        add: (table) => table.integer("nia").unique().notNullable(),
      });
    }

    if (!hasSttatus) {
      columnsToAdd.push({
        name: "status",
        add: (table) =>
          table
            .smallint("status")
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

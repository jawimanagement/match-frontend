import type { Knex } from "knex";
import database from "../../infrastructure/database/schema";

const tableName = database.tableName.userLogin;

export async function up(knex: Knex): Promise<void> {
  const hasTable = await knex.schema.hasTable(tableName);

  if (!hasTable) {
    await knex.schema.createTable(tableName, (table) => {
      table
        .specificType("id", "varchar(36)")
        .primary()
        .notNullable()
        .defaultTo(knex.raw("(UUID())"));
      table.specificType("user_id", "varchar(36)").nullable().defaultTo(null);
      table.integer("arena").nullable().defaultTo(null);
      table.text("token").nullable().defaultTo(null);
      table.text("refresh_token").nullable().defaultTo(null);
      table.dateTime("token_expiry").nullable().defaultTo(null);
      table.json("user_info").nullable().defaultTo(null);
      table
        .specificType("created_by", "varchar(36)")
        .nullable()
        .index()
        .defaultTo(null);
      table
        .specificType("updated_by", "varchar(36)")
        .nullable()
        .index()
        .defaultTo(null);
      table.timestamps(true, true);
    });
  } else {
    const columnsToAdd: {
      name: string;
      add: (table: Knex.AlterTableBuilder) => void;
    }[] = [];

    const columnChecks = await Promise.all([
      knex.schema.hasColumn(tableName, "id"),
      knex.schema.hasColumn(tableName, "user_id"),
      knex.schema.hasColumn(tableName, "arena"),
      knex.schema.hasColumn(tableName, "token"),
      knex.schema.hasColumn(tableName, "refresh_token"),
      knex.schema.hasColumn(tableName, "token_expiry"),
      knex.schema.hasColumn(tableName, "user_info"),
      knex.schema.hasColumn(tableName, "created_by"),
      knex.schema.hasColumn(tableName, "updated_by"),
      knex.schema.hasColumn(tableName, "created_at"),
      knex.schema.hasColumn(tableName, "updated_at"),
    ]);

    const [
      hasId,
      hasUserID,
      hasArena,
      hasToken,
      hasRefreshToken,
      hasTokenExpiry,
      hasUserInfo,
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

    if (!hasUserID) {
      columnsToAdd.push({
        name: "user_id",
        add: (table) =>
          table
            .specificType("user_id", "varchar(36)")
            .nullable()
            .defaultTo(null),
      });
    }

    if (!hasArena) {
      columnsToAdd.push({
        name: "arena",
        add: (table) => table.integer("arena").nullable().defaultTo(null),
      });
    }

    if (!hasToken) {
      columnsToAdd.push({
        name: "token",
        add: (table) => table.text("token").nullable().defaultTo(null),
      });
    }

    if (!hasRefreshToken) {
      columnsToAdd.push({
        name: "refresh_token",
        add: (table) => table.text("refresh_token").nullable().defaultTo(null),
      });
    }

    if (!hasTokenExpiry) {
      columnsToAdd.push({
        name: "token_expiry",
        add: (table) =>
          table.datetime("token_expiry").nullable().defaultTo(null),
      });
    }

    if (!hasUserInfo) {
      columnsToAdd.push({
        name: "user_info",
        add: (table) => table.json("user_info").nullable().defaultTo(null),
      });
    }

    if (!hasCreatedBy) {
      columnsToAdd.push({
        name: "created_by",
        add: (table) =>
          table
            .specificType("id", "varchar(36)")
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
  const hasUserID = await knex.schema.hasColumn(tableName, "user_id");

  if (hasCreatedBy && hasUpdatedBy && hasUserID) {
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
      table
        .foreign("user_id")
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

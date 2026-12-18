import type { Knex } from "knex";
import database from "../../infrastructure/database/schema";

const tableName = database.tableName.events;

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
      table.string("name", 255).notNullable().unique();
      table.string("url", 255).notNullable().unique();
      table.string("logo", 255).nullable().defaultTo(null);
      table.date("date_start").nullable().defaultTo(null);
      table.date("date_end").nullable().defaultTo(null);
      table.integer("arena").nullable().defaultTo(null);
      table
        .integer("is_internal")
        .notNullable()
        .defaultTo(0)
        .comment("0 = false, 1 = true");
      table.string("id_card", 255).nullable().defaultTo(null);
      table.string("certificate_prefix", 255).nullable().defaultTo(null);
      table
        .integer("paid")
        .notNullable()
        .defaultTo(0)
        .comment("0 = unpaid, 1 = paid, 2 = expired");
      table
        .integer("status")
        .notNullable()
        .defaultTo(0)
        .comment("0 = inactive, 1 = active");
      table.integer("inc");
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
      knex.schema.hasColumn(tableName, "name"),
      knex.schema.hasColumn(tableName, "url"),
      knex.schema.hasColumn(tableName, "logo"),
      knex.schema.hasColumn(tableName, "date_start"),
      knex.schema.hasColumn(tableName, "date_end"),
      knex.schema.hasColumn(tableName, "arena"),
      knex.schema.hasColumn(tableName, "is_internal"),
      knex.schema.hasColumn(tableName, "id_card"),
      knex.schema.hasColumn(tableName, "certificate_prefix"),
      knex.schema.hasColumn(tableName, "paid"),
      knex.schema.hasColumn(tableName, "status"),
      knex.schema.hasColumn(tableName, "inc"),
      knex.schema.hasColumn(tableName, "created_by"),
      knex.schema.hasColumn(tableName, "updated_by"),
      knex.schema.hasColumn(tableName, "created_at"),
      knex.schema.hasColumn(tableName, "updated_at"),
    ]);

    const [
      hasId,
      hasUserID,
      hasName,
      hasUrl,
      hasLogo,
      hasDateStart,
      hasDateEnd,
      hasArena,
      hasIsInternal,
      hasIdCard,
      hasCertificatePrefix,
      hasPaid,
      hasSttatus,
      hasInc,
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

    if (!hasName) {
      columnsToAdd.push({
        name: "name",
        add: (table) => table.string("name", 255).notNullable().unique(),
      });
    }

    if (!hasUrl) {
      columnsToAdd.push({
        name: "url",
        add: (table) => table.string("url", 255).notNullable().unique(),
      });
    }

    if (!hasLogo) {
      columnsToAdd.push({
        name: "logo",
        add: (table) => table.string("logo", 255).nullable().defaultTo(null),
      });
    }

    if (!hasDateStart) {
      columnsToAdd.push({
        name: "date_start",
        add: (table) => table.date("date_start").nullable().defaultTo(null),
      });
    }

    if (!hasDateEnd) {
      columnsToAdd.push({
        name: "date_end",
        add: (table) => table.date("date_end").nullable().defaultTo(null),
      });
    }

    if (!hasArena) {
      columnsToAdd.push({
        name: "arena",
        add: (table) => table.integer("arena").nullable().defaultTo(null),
      });
    }

    if (!hasIsInternal) {
      columnsToAdd.push({
        name: "is_internal",
        add: (table) =>
          table
            .integer("is_internal")
            .notNullable()
            .defaultTo(0)
            .comment("0 = false, 1 = true"),
      });
    }

    if (!hasPaid) {
      columnsToAdd.push({
        name: "paid",
        add: (table) =>
          table
            .integer("paid")
            .notNullable()
            .defaultTo(0)
            .comment("0 = unpaid, 1 = paid, 2 = expired"),
      });
    }

    if (!hasSttatus) {
      columnsToAdd.push({
        name: "status",
        add: (table) =>
          table
            .integer("status")
            .notNullable()
            .defaultTo(0)
            .comment("0 = inactive, 1 = active"),
      });
    }

    if (!hasIdCard) {
      columnsToAdd.push({
        name: "id_card",
        add: (table) => table.string("id_card", 255).nullable().defaultTo(null),
      });
    }

    if (!hasCertificatePrefix) {
      columnsToAdd.push({
        name: "certificate_prefix",
        add: (table) =>
          table.string("certificate_prefix", 255).nullable().defaultTo(null),
      });
    }

    if (!hasInc) {
      columnsToAdd.push({ name: "inc", add: (table) => table.integer("inc") });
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
  }

  await database.setInc(knex, tableName);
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

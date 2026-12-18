import type { Knex } from "knex";
import database from "../../infrastructure/database/schema";

const tableName = database.tableName.eventPeserta;

export async function up(knex: Knex): Promise<void> {
  const hasTable = await knex.schema.hasTable(tableName);

  if (!hasTable) {
    await knex.schema.createTable(tableName, (table) => {
      table
        .specificType("id", "varchar(36)")
        .primary()
        .notNullable()
        .defaultTo(knex.raw("(UUID())"));
      table.specificType("event_id", "varchar(36)").nullable().defaultTo(null);
      table
        .specificType("event_kontingen_id", "varchar(36)")
        .nullable()
        .defaultTo(null);
      table
        .specificType("peserta_id", "varchar(36)")
        .nullable()
        .defaultTo(null);
      table.specificType("group_id", "varchar(36)").nullable().defaultTo(null);
      table.string("qr", 255).nullable().defaultTo(null);
      table.integer("inc");
      table
        .integer("paid")
        .notNullable()
        .defaultTo(0)
        .comment("0 = unpaid, 1 = paid, 2 = expired");
      table
        .integer("status")
        .notNullable()
        .defaultTo(0)
        .comment("0 = inactive, 1 = active, 2 = discualificated");
      table
        .specificType("created_by", "varchar(36)")
        .index()
        // .index()
        .nullable()
        .defaultTo(null);
      table
        .specificType("updated_by", "varchar(36)")
        .index()
        // .index()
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
      knex.schema.hasColumn(tableName, "event_id"),
      knex.schema.hasColumn(tableName, "event_kontingen_id"),
      knex.schema.hasColumn(tableName, "peserta_id"),
      knex.schema.hasColumn(tableName, "group_id"),
      knex.schema.hasColumn(tableName, "qr"),
      knex.schema.hasColumn(tableName, "paid"),
      knex.schema.hasColumn(tableName, "inc"),
      knex.schema.hasColumn(tableName, "status"),
      knex.schema.hasColumn(tableName, "created_by"),
      knex.schema.hasColumn(tableName, "updated_by"),
      knex.schema.hasColumn(tableName, "created_at"),
      knex.schema.hasColumn(tableName, "updated_at"),
    ]);

    const [
      hasId,
      hasEventId,
      hasEventKontingenId,
      hasPesertaId,
      hasQr,
      hasPaid,
      hasInc,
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

    if (!hasEventId) {
      columnsToAdd.push({
        name: "event_id",
        add: (table) =>
          table
            .specificType("event_id", "varchar(36)")
            .nullable()
            .defaultTo(null),
      });
    }

    if (!hasEventKontingenId) {
      columnsToAdd.push({
        name: "event_kontingen_id",
        add: (table) =>
          table
            .specificType("event_kontingen_id", "varchar(36)")
            .nullable()
            .defaultTo(null),
      });
    }

    if (!hasPesertaId) {
      columnsToAdd.push({
        name: "peserta_id",
        add: (table) =>
          table
            .specificType("peserta_id", "varchar(36)")
            .nullable()
            .defaultTo(null),
      });
    }

    if (!hasQr) {
      columnsToAdd.push({
        name: "qr",
        add: (table) => table.string("qr", 255).nullable().defaultTo(null),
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

    if (!hasInc) {
      columnsToAdd.push({ name: "inc", add: (table) => table.integer("inc") });
    }

    if (!hasStatus) {
      columnsToAdd.push({
        name: "status",
        add: (table) =>
          table
            .integer("status")
            .notNullable()
            .defaultTo(0)
            .comment("0 = inactive, 1 = active, 2 = discualificated"),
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

  await database.setInc(knex, tableName);
  await database.dropConstraints(knex, tableName);

  const hasCreatedBy = await knex.schema.hasColumn(tableName, "created_by");
  const hasUpdatedBy = await knex.schema.hasColumn(tableName, "updated_by");
  const hasEventId = await knex.schema.hasColumn(tableName, "event_id");
  const hasEventKontingenId = await knex.schema.hasColumn(
    tableName,
    "event_kontingen_id",
  );
  const hasPesertaId = await knex.schema.hasColumn(tableName, "peserta_id");

  if (
    hasCreatedBy &&
    hasUpdatedBy &&
    hasEventKontingenId &&
    hasEventId &&
    hasPesertaId
  ) {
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
        .foreign("event_id")
        .references("id")
        .inTable(database.tableName.events)
        .onDelete("CASCADE");
      table
        .foreign("event_kontingen_id")
        .references("id")
        .inTable(database.tableName.eventKontingen)
        .onDelete("CASCADE");
      table
        .foreign("peserta_id")
        .references("id")
        .inTable(database.tableName.peserta)
        .onDelete("CASCADE");
    });
  }
}

export async function down(knex: Knex): Promise<void> {
  await database.dropConstraints(knex, tableName);
  await knex.schema.dropTable(tableName);
}

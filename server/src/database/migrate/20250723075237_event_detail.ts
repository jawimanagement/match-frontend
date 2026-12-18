import type { Knex } from "knex";
import database from "../../infrastructure/database/schema";

const tableName = database.tableName.eventDetail;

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
        .specificType("kategori_id", "varchar(36)")
        .nullable()
        .defaultTo(null);
      table.specificType("gender_id", "varchar(36)").nullable().defaultTo(null);
      table
        .specificType("golongan_id", "varchar(36)")
        .nullable()
        .defaultTo(null);
      table.specificType("kelas_id", "varchar(36)").nullable().defaultTo(null);
      table.integer("min").nullable().defaultTo(null);
      table.integer("sec").nullable().defaultTo(null);
      table.float("prices").nullable().defaultTo(null);
      table.integer("max_babak").nullable().defaultTo(null);
      table.integer("max_peserta").nullable().defaultTo(null);
      table.integer("weight_tolerance").nullable().defaultTo(null);
      table.integer("inc");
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
      knex.schema.hasColumn(tableName, "kategori_id"),
      knex.schema.hasColumn(tableName, "gender_id"),
      knex.schema.hasColumn(tableName, "golongan_id"),
      knex.schema.hasColumn(tableName, "kelas_id"),
      knex.schema.hasColumn(tableName, "min"),
      knex.schema.hasColumn(tableName, "sec"),
      knex.schema.hasColumn(tableName, "prices"),
      knex.schema.hasColumn(tableName, "max_babak"),
      knex.schema.hasColumn(tableName, "max_peserta"),
      knex.schema.hasColumn(tableName, "weight_tolerance"),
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
      hasKategoriId,
      hasGenderId,
      hasGolonganId,
      hasKelasId,
      hasMin,
      hasSec,
      hasPrices,
      hasMaxBabak,
      hasMaxPeserta,
      hasWieghtTolerance,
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

    if (!hasKategoriId) {
      columnsToAdd.push({
        name: "kategori_id",
        add: (table) =>
          table
            .specificType("kategori_id", "varchar(36)")
            .nullable()
            .defaultTo(null),
      });
    }

    if (!hasGenderId) {
      columnsToAdd.push({
        name: "gender_id",
        add: (table) =>
          table
            .specificType("gender_id", "varchar(36)")
            .nullable()
            .defaultTo(null),
      });
    }

    if (!hasGolonganId) {
      columnsToAdd.push({
        name: "golongan_id",
        add: (table) =>
          table
            .specificType("golongan_id", "varchar(36)")
            .nullable()
            .defaultTo(null),
      });
    }

    if (!hasKelasId) {
      columnsToAdd.push({
        name: "kelas_id",
        add: (table) =>
          table
            .specificType("kelas_id", "varchar(36)")
            .nullable()
            .defaultTo(null),
      });
    }

    if (!hasMin) {
      columnsToAdd.push({
        name: "min",
        add: (table) => table.integer("min").nullable().defaultTo(null),
      });
    }

    if (!hasSec) {
      columnsToAdd.push({
        name: "sec",
        add: (table) => table.integer("sec").nullable().defaultTo(null),
      });
    }

    if (!hasPrices) {
      columnsToAdd.push({
        name: "prices",
        add: (table) => table.float("prices").nullable().defaultTo(null),
      });
    }

    if (!hasMaxBabak) {
      columnsToAdd.push({
        name: "max_babak",
        add: (table) => table.integer("max_babak").nullable().defaultTo(null),
      });
    }

    if (!hasMaxPeserta) {
      columnsToAdd.push({
        name: "max_peserta",
        add: (table) => table.integer("max_peserta").nullable().defaultTo(null),
      });
    }

    if (!hasWieghtTolerance) {
      columnsToAdd.push({
        name: "weight_tolerance",
        add: (table) =>
          table.integer("weight_tolerance").nullable().defaultTo(null),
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

  await database.setInc(knex, tableName);
  await database.dropConstraints(knex, tableName);

  const hasCreatedBy = await knex.schema.hasColumn(tableName, "created_by");
  const hasUpdatedBy = await knex.schema.hasColumn(tableName, "updated_by");
  const hasEventId = await knex.schema.hasColumn(tableName, "event_id");
  const hasKategoriId = await knex.schema.hasColumn(tableName, "kategori_id");
  const hasGenderId = await knex.schema.hasColumn(tableName, "gender_id");
  const hasGolonganId = await knex.schema.hasColumn(tableName, "golongan_id");
  const hasKelasId = await knex.schema.hasColumn(tableName, "kelas_id");

  if (
    hasCreatedBy &&
    hasUpdatedBy &&
    hasEventId &&
    hasKategoriId &&
    hasGenderId &&
    hasGolonganId &&
    hasKelasId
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
        .foreign("kategori_id")
        .references("id")
        .inTable(database.tableName.kategori)
        .onDelete("CASCADE");
      table
        .foreign("gender_id")
        .references("id")
        .inTable(database.tableName.gender)
        .onDelete("CASCADE");
      table
        .foreign("golongan_id")
        .references("id")
        .inTable(database.tableName.golongan)
        .onDelete("CASCADE");
      table
        .foreign("kelas_id")
        .references("id")
        .inTable(database.tableName.kelas)
        .onDelete("CASCADE");
    });
  }
}

export async function down(knex: Knex): Promise<void> {
  await database.dropConstraints(knex, tableName);
  await knex.schema.dropTable(tableName);
}

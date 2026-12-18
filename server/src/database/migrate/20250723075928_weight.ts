import type { Knex } from "knex";
import database from "../../infrastructure/database/schema";

const tableName = database.tableName.weight;

export async function up(knex: Knex): Promise<void> {
  const hasTable = await knex.schema.hasTable(tableName);

  if (!hasTable) {
    await knex.schema.createTable(tableName, (table) => {
      table
        .specificType("id", "varchar(36)")
        .primary()
        .notNullable()
        .defaultTo(knex.raw("(UUID())"));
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
      table.string("weight_start", 255).nullable().defaultTo(null);
      table.string("weight_end", 255).nullable().defaultTo(null);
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
      knex.schema.hasColumn(tableName, "kategori_id"),
      knex.schema.hasColumn(tableName, "gender_id"),
      knex.schema.hasColumn(tableName, "golongan_id"),
      knex.schema.hasColumn(tableName, "kelas_id"),
      knex.schema.hasColumn(tableName, "weight_start"),
      knex.schema.hasColumn(tableName, "weight_end"),
      knex.schema.hasColumn(tableName, "status"),
      knex.schema.hasColumn(tableName, "created_by"),
      knex.schema.hasColumn(tableName, "updated_by"),
      knex.schema.hasColumn(tableName, "created_at"),
      knex.schema.hasColumn(tableName, "updated_at"),
    ]);

    const [
      hasId,
      hasKategoriId,
      hasGenderId,
      hasGolonganId,
      hasKelasId,
      hasWeightStart,
      hasWeightEnd,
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

    if (!hasWeightStart) {
      columnsToAdd.push({
        name: "weight_start",
        add: (table) =>
          table.string("weight_start", 255).nullable().defaultTo(null),
      });
    }

    if (!hasWeightEnd) {
      columnsToAdd.push({
        name: "weight_end",
        add: (table) =>
          table.string("weight_end", 255).nullable().defaultTo(null),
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

  const hasCreatedBy = await knex.schema.hasColumn(tableName, "created_by");
  const hasUpdatedBy = await knex.schema.hasColumn(tableName, "updated_by");
  const hasKategoriId = await knex.schema.hasColumn(tableName, "kategori_id");
  const hasGenderId = await knex.schema.hasColumn(tableName, "gender_id");
  const hasGolonganId = await knex.schema.hasColumn(tableName, "golongan_id");
  const hasKelasId = await knex.schema.hasColumn(tableName, "kelas_id");

  if (
    hasCreatedBy &&
    hasUpdatedBy &&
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

import type { Knex } from "knex";
import database from "../../infrastructure/database/schema";

const tableName = database.tableName.peserta;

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
        .specificType("kontingen_id", "varchar(36)")
        .nullable()
        .defaultTo(null);
      table.specificType("gender_id", "varchar(36)").nullable().defaultTo(null);
      table
        .specificType("valid_nia_id", "varchar(36)")
        .nullable()
        .defaultTo(null);
      table.string("name", 255).nullable().defaultTo(null);
      table.string("nisn", 255).nullable().defaultTo(null);
      table.string("nik", 16).nullable().defaultTo(null);
      table.date("birth_date").nullable().defaultTo(null);
      table.text("domisili").nullable().defaultTo(null);
      table.string("photo", 255).nullable().defaultTo(null);
      table.string("akta", 255).nullable().defaultTo(null);
      table.string("phone", 255).nullable().defaultTo(null);
      table.integer("inc");
      table
        .integer("status")
        .notNullable()
        .defaultTo(1)
        .comment("0 = inactive, 1 = active");
      table
        .specificType("created_by", "varchar(36)")
        // .index()
        .index()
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
      knex.schema.hasColumn(tableName, "kontingen_id"),
      knex.schema.hasColumn(tableName, "gender_id"),
      knex.schema.hasColumn(tableName, "valid_nia_id"),
      knex.schema.hasColumn(tableName, "name"),
      knex.schema.hasColumn(tableName, "nisn"),
      knex.schema.hasColumn(tableName, "nik"),
      knex.schema.hasColumn(tableName, "birth_date"),
      knex.schema.hasColumn(tableName, "domisili"),
      knex.schema.hasColumn(tableName, "photo"),
      knex.schema.hasColumn(tableName, "akta"),
      knex.schema.hasColumn(tableName, "phone"),
      knex.schema.hasColumn(tableName, "inc"),
      knex.schema.hasColumn(tableName, "status"),
      knex.schema.hasColumn(tableName, "created_by"),
      knex.schema.hasColumn(tableName, "updated_by"),
      knex.schema.hasColumn(tableName, "created_at"),
      knex.schema.hasColumn(tableName, "updated_at"),
    ]);

    const [
      hasId,
      hasKontingenId,
      hasGenderId,
      hasValidNiaId,
      hasName,
      hasNisn,
      hasNik,
      hasBirthDate,
      hasDomisili,
      hasPhoto,
      hasAkta,
      hasPhone,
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

    if (!hasKontingenId) {
      columnsToAdd.push({
        name: "kontingen_id",
        add: (table) =>
          table
            .specificType("kontingen_id", "varchar(36)")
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

    if (!hasValidNiaId) {
      columnsToAdd.push({
        name: "valid_nia_id",
        add: (table) =>
          table
            .specificType("valid_nia_id", "varchar(36)")
            .nullable()
            .defaultTo(null),
      });
    }

    if (!hasName) {
      columnsToAdd.push({
        name: "name",
        add: (table) => table.string("name", 255).nullable().defaultTo(null),
      });
    }

    if (!hasNisn) {
      columnsToAdd.push({
        name: "nisn",
        add: (table) => table.string("nisn", 255).nullable().defaultTo(null),
      });
    }

    if (!hasNik) {
      columnsToAdd.push({
        name: "nik",
        add: (table) => table.string("nik", 16).nullable().defaultTo(null),
      });
    }

    if (!hasBirthDate) {
      columnsToAdd.push({
        name: "birth_date",
        add: (table) => table.date("birth_date").nullable().defaultTo(null),
      });
    }

    if (!hasDomisili) {
      columnsToAdd.push({
        name: "domisili",
        add: (table) => table.text("domisili").nullable().defaultTo(null),
      });
    }

    if (!hasPhoto) {
      columnsToAdd.push({
        name: "photo",
        add: (table) => table.string("photo", 255).nullable().defaultTo(null),
      });
    }

    if (!hasAkta) {
      columnsToAdd.push({
        name: "akta",
        add: (table) => table.string("akta", 255).nullable().defaultTo(null),
      });
    }

    if (!hasPhone) {
      columnsToAdd.push({
        name: "phone",
        add: (table) => table.string("phone", 255).nullable().defaultTo(null),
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
  const hasKontingenId = await knex.schema.hasColumn(tableName, "kontingen_id");
  const hasGenderId = await knex.schema.hasColumn(tableName, "gender_id");
  const hasValidNiaId = await knex.schema.hasColumn(tableName, "valid_nia_id");

  if (
    hasCreatedBy &&
    hasUpdatedBy &&
    hasKontingenId &&
    hasGenderId &&
    hasValidNiaId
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
        .foreign("kontingen_id")
        .references("id")
        .inTable(database.tableName.kontingen)
        .onDelete("CASCADE");
      table
        .foreign("gender_id")
        .references("id")
        .inTable(database.tableName.gender)
        .onDelete("CASCADE");
      table
        .foreign("valid_nia_id")
        .references("id")
        .inTable(database.tableName.validNia)
        .onDelete("SET NULL");
    });
  }
}

export async function down(knex: Knex): Promise<void> {
  await database.dropConstraints(knex, tableName);
  await knex.schema.dropTable(tableName);
}

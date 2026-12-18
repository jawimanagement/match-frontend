import type { Knex } from "knex";
import database from "../../infrastructure/database/schema";

const tableName = database.tableName.user;

export async function up(knex: Knex): Promise<void> {
  const checkTable = await knex.schema.hasTable(tableName);
  if (!checkTable) {
    await knex.schema.createTable(tableName, (table) => {
      table
        .specificType("id", "varchar(36)")
        .primary()
        .defaultTo(knex.raw("(UUID())"))
        .notNullable();
      table.smallint("nia").nullable().defaultTo(null);
      table.string("username", 255).nullable().defaultTo(null);
      table.string("name", 255).nullable().defaultTo(null);
      table.string("email", 255).unique().notNullable();
      table.text("password").notNullable();
      table.integer("inc");
      table.specificType("role_id", "varchar(36)");
      table
        .smallint("status")
        .notNullable()
        .defaultTo(1)
        .comment("1 = active, 0 = inactive");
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
      knex.schema.hasColumn(tableName, "username"),
      knex.schema.hasColumn(tableName, "name"),
      knex.schema.hasColumn(tableName, "email"),
      knex.schema.hasColumn(tableName, "password"),
      knex.schema.hasColumn(tableName, "inc"),
      knex.schema.hasColumn(tableName, "role_id"),
      knex.schema.hasColumn(tableName, "status"),
      knex.schema.hasColumn(tableName, "created_by"),
      knex.schema.hasColumn(tableName, "updated_by"),
      knex.schema.hasColumn(tableName, "created_at"),
      knex.schema.hasColumn(tableName, "updated_at"),
    ]);

    const [
      hasId,
      hasNia,
      hasUsername,
      hasName,
      hasEmail,
      hasPassword,
      hasInc,
      hasRoleId,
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
        add: (table) => table.smallint("nia").defaultTo(null).nullable(),
      });
    }

    if (!hasUsername) {
      columnsToAdd.push({
        name: "username",
        add: (table) =>
          table.string("username", 255).nullable().defaultTo(null),
      });
    }

    if (!hasName) {
      columnsToAdd.push({
        name: "name",
        add: (table) => table.string("name", 255).nullable().defaultTo(null),
      });
    }

    if (!hasEmail) {
      columnsToAdd.push({
        name: "email",
        add: (table) => table.string("email", 255).unique().notNullable(),
      });
    }

    if (!hasPassword) {
      columnsToAdd.push({
        name: "password",
        add: (table) => table.text("password").notNullable(),
      });
    }

    if (!hasInc) {
      columnsToAdd.push({ name: "inc", add: (table) => table.integer("inc") });
    }

    if (!hasRoleId) {
      columnsToAdd.push({
        name: "role_id",
        add: (table) => table.integer("role_id").nullable().defaultTo(null),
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
            .comment("1 = active, 0 = inactive"),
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
  const hasRoleId = await knex.schema.hasColumn(tableName, "role_id");

  if (hasCreatedBy && hasUpdatedBy && hasRoleId) {
    await knex.schema.alterTable(tableName, (table) => {
      table
        .foreign("created_by")
        .references("id")
        .inTable(tableName)
        .onDelete("SET NULL");
      table
        .foreign("updated_by")
        .references("id")
        .inTable(tableName)
        .onDelete("SET NULL");
      table
        .foreign("role_id")
        .references("id")
        .inTable(database.tableName.role)
        .onDelete("CASCADE");
    });
  }
}

export async function down(knex: Knex): Promise<void> {
  await database.dropConstraints(knex, tableName);
  await knex.schema.dropTable(tableName);
}

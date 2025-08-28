import type { Knex } from "knex";
import database from "../../utils/database";

const tableName = database.tableName.weightVerification;

export async function up(knex: Knex): Promise<void> {
    const hasTable = await knex.schema.hasTable(tableName);

    if (!hasTable) {
        await knex.schema.createTable(tableName, table => {
            table.specificType("id", "varchar(36)").primary().notNullable().defaultTo(knex.raw("(UUID())"));
        });
    } else {
        const columnsToAdd: { name: string; add: (table: Knex.AlterTableBuilder) => void }[] = [];

        if (columnsToAdd.length > 0) {
            await knex.schema.alterTable(tableName, (table) => {
                for (const col of columnsToAdd) {
                    col.add(table);
                }
            });
        }
    }

    await database.dropConstraints(knex, tableName);
}


export async function down(knex: Knex): Promise<void> {
    await database.dropConstraints(knex, tableName);
    await knex.schema.dropTable(tableName);
}


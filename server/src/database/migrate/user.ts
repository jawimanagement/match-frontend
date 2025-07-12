import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
    await knex.schema.createTable('user', (table) => {
        table.string('id', 255).primary().notNullable();
        table.string('email', 255).unique().notNullable();
        table.string('name', 255).notNullable();
        table.string('password').notNullable();
        table.string('created_by', 255).index();
        table.string('updated_by', 255).index();
        table.timestamps(true, true); // created_at and updated_at
    });
}

export async function down(knex: Knex): Promise<void> {
    await knex.schema.dropTable('user');
}

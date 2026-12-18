import { readdir } from "node:fs/promises";
import path from "node:path";
import type { Knex } from "knex";

/** Execute compiled modules while keeping existing .ts names in knex_migrations. */
export class CompiledMigrationSource implements Knex.MigrationSource<string> {
  constructor(private readonly directory: string) {}

  async getMigrations(): Promise<string[]> {
    return (await readdir(this.directory))
      .filter((file) => file.endsWith(".js"))
      .sort();
  }

  getMigrationName(file: string): string {
    return file.replace(/\.js$/, ".ts");
  }

  async getMigration(file: string): Promise<Knex.Migration> {
    return require(path.resolve(this.directory, file)) as Knex.Migration;
  }
}

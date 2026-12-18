import path from "node:path";
import { CompiledMigrationSource } from "../database/migration-source";

export function migrationConfig(
  compiledDirectory: string,
  createSourceFile = false,
) {
  const directory = createSourceFile
    ? path.resolve(compiledDirectory, "../src/database/migrate")
    : path.resolve(compiledDirectory, "database/migrate");
  return {
    directory,
    extension: createSourceFile ? "ts" : "js",
    loadExtensions: [".js"],
    ...(!createSourceFile
      ? { migrationSource: new CompiledMigrationSource(directory) }
      : {}),
  };
}

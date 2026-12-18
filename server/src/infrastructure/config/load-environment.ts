import dotenv from "dotenv";
import path from "node:path";
import { existsSync } from "node:fs";

// Shared by legacy MySQL and PostgreSQL without requiring category UUID settings.
/** Load package-root environment files consistently for compiled runtime and tests. */
export function loadEnvironment(): void {
  // Compiled tests live under .test-dist/src; walk to the package root so
  // development, production, and test builds all load the same files.
  let projectRoot = __dirname;
  while (!existsSync(path.join(projectRoot, "package.json"))) {
    const parent = path.dirname(projectRoot);
    if (parent === projectRoot)
      throw new Error("Server package root not found");
    projectRoot = parent;
  }
  dotenv.config({ path: path.join(projectRoot, ".env"), quiet: true });
  dotenv.config({
    path: path.join(
      projectRoot,
      `.env.${process.env.NODE_ENV || "development"}`,
    ),
    override: true,
    quiet: true,
  });
  dotenv.config({ path: path.join(projectRoot, ".env.v2.local"), quiet: true });
}

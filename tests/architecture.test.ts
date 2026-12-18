import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import ts from "typescript";

const root = path.resolve(import.meta.dirname, "../src");
function files(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const file = path.join(directory, entry.name);
    return entry.isDirectory() ? files(file) : /\.tsx?$/.test(file) ? [file] : [];
  });
}

test("dependencies follow domain, application, infrastructure, presentation boundaries", () => {
  for (const file of files(root)) {
    const relative = path.relative(root, file);
    const layer = relative.split(path.sep)[0];
    if (layer === "app" || layer === "main.tsx") continue;
    const source = ts.createSourceFile(file, readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true);
    for (const statement of source.statements) {
      if (!ts.isImportDeclaration(statement) || !ts.isStringLiteral(statement.moduleSpecifier)) continue;
      const specifier = statement.moduleSpecifier.text;
      const target = specifier.startsWith("@/") ? path.join(root, specifier.slice(2)) : specifier.startsWith(".") ? path.resolve(path.dirname(file), specifier) : undefined;
      if (!target) {
        if ((layer === "domain" || layer === "application") && specifier !== "@musthida/scoring-entities") assert.fail(`${relative} depends on external ${specifier}`);
        continue;
      }
      const targetLayer = path.relative(root, target).split(path.sep)[0];
      const allowed: Record<string, string[]> = {
        domain: ["domain"],
        application: ["application", "domain", "shared"],
        infrastructure: ["infrastructure", "application", "domain", "shared"],
        presentation: ["presentation", "application", "domain", "shared"],
        shared: ["shared", "domain"],
      };
      assert.ok(allowed[layer]?.includes(targetLayer), `${relative} imports forbidden ${specifier}`);
    }
  }
});

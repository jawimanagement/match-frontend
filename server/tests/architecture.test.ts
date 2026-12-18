import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";

const root = path.resolve(__dirname, "../../src");
function files(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const file = path.join(directory, entry.name);
    return entry.isDirectory() ? files(file) : file.endsWith(".ts") ? [file] : [];
  });
}

test("domain and application remain independent of HTTP, database, and security frameworks", () => {
  const allowed: Record<string, string[]> = {
    domain: ["domain"],
    application: ["application", "domain", "shared"],
    infrastructure: ["infrastructure", "application", "domain", "shared"],
    presentation: ["presentation", "application", "domain", "shared"],
    shared: ["shared", "domain"],
  };
  for (const file of files(root)) {
    const layer = path.relative(root, file).split(path.sep)[0];
    if (!(layer in allowed)) continue;
    const source = readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\/|^\s*\/\/[^\n]*/gm, "");
    const imports = [...source.matchAll(/\b(?:import|export)\s+(?:type\s+)?(?:[^;]*?\s+from\s*)?["']([^"']+)["']/g)];
    for (const match of imports) {
      const specifier = match[1];
      if (!specifier.startsWith(".")) {
        if (["domain", "application"].includes(layer)) assert.ok(["crypto", "node:crypto", "@musthida/scoring-entities"].includes(specifier), `${file} imports ${specifier}`);
        continue;
      }
      const targetLayer = path.relative(root, path.resolve(path.dirname(file), specifier)).split(path.sep)[0];
      assert.ok(allowed[layer].includes(targetLayer), `${file} imports forbidden ${specifier}`);
    }
  }
});

test("inner layers expose no Express request types or broad any contracts", () => {
  for (const layer of ["domain", "application"]) {
    for (const file of files(path.join(root, layer))) {
      const source = readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, "");
      assert.doesNotMatch(source, /:\s*any\b|<any\b|=\s*any\b|\bany\[\]/, `${file} exposes any`);
    }
  }
});

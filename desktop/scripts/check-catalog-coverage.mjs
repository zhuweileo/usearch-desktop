import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, "../..");
const desktopRoot = path.resolve(scriptDir, "..");
const catalogPath = path.join(desktopRoot, "src/usearchCatalog.ts");

function parseMacroList(fileName, macroName) {
  const content = fs.readFileSync(path.join(repoRoot, "src", fileName), "utf8");
  const pattern = new RegExp(`^${macroName}\\(([^)]+)\\)`, "gm");
  return [...content.matchAll(pattern)].map((match) => match[1]);
}

function parseCatalogArray(content, arrayName) {
  const pattern = new RegExp(`export const ${arrayName} = \\[([\\s\\S]*?)\\] as const;`);
  const match = content.match(pattern);
  if (!match) {
    throw new Error(`Catalog array not found: ${arrayName}`);
  }
  return [...match[1].matchAll(/"([^"]+)"/g)].map((item) => item[1]);
}

function compare(label, expected, actual) {
  const expectedSorted = [...expected].sort();
  const actualSorted = [...actual].sort();
  const missing = expectedSorted.filter((item) => !actualSorted.includes(item));
  const extra = actualSorted.filter((item) => !expectedSorted.includes(item));

  if (missing.length || extra.length) {
    console.error(`Catalog mismatch for ${label}`);
    if (missing.length) console.error(`  Missing: ${missing.join(", ")}`);
    if (extra.length) console.error(`  Extra: ${extra.join(", ")}`);
    process.exitCode = 1;
  } else {
    console.log(`OK ${label}: ${expected.length}`);
  }
}

const catalog = fs.readFileSync(catalogPath, "utf8");

compare("commands", parseMacroList("cmds.h", "A"), parseCatalogArray(catalog, "COMMAND_NAMES"));
compare("flags", parseMacroList("o_flag.h", "o"), parseCatalogArray(catalog, "FLAG_OPTIONS"));
compare("floats", parseMacroList("o_flt.h", "o"), parseCatalogArray(catalog, "FLOAT_OPTIONS"));
compare("strings", parseMacroList("o_str.h", "o"), parseCatalogArray(catalog, "STRING_OPTIONS"));
compare("unsigned", parseMacroList("o_uns.h", "o"), parseCatalogArray(catalog, "UNSIGNED_OPTIONS"));

if (process.exitCode) {
  process.exit(process.exitCode);
}

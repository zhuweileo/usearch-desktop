import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, "../..");
const desktopRoot = path.resolve(scriptDir, "..");
const catalogPath = path.join(desktopRoot, "src/usearchCatalog.ts");
const docsPath = path.join(desktopRoot, "src/usearchDocs.ts");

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

function extractObjectBlock(content, constName) {
  const marker = `export const ${constName}`;
  const start = content.indexOf(marker);
  if (start < 0) {
    throw new Error(`Docs object not found: ${constName}`);
  }

  const open = content.indexOf("{", start);
  if (open < 0) {
    throw new Error(`Docs object has no opening brace: ${constName}`);
  }

  let depth = 0;
  for (let i = open; i < content.length; i += 1) {
    const char = content[i];
    if (char === "{") depth += 1;
    if (char === "}") depth -= 1;
    if (depth === 0) {
      return content.slice(open, i + 1);
    }
  }

  throw new Error(`Docs object has no closing brace: ${constName}`);
}

function parseTopLevelObjectKeys(block) {
  return [...block.matchAll(/^  ([A-Za-z0-9_]+): \{/gm)].map((match) => match[1]);
}

function extractPropertyBlock(objectBlock, key) {
  const keyPattern = new RegExp(`^  ${key}: \\{`, "m");
  const match = keyPattern.exec(objectBlock);
  if (!match) return "";

  const open = objectBlock.indexOf("{", match.index);
  let depth = 0;
  for (let i = open; i < objectBlock.length; i += 1) {
    const char = objectBlock[i];
    if (char === "{") depth += 1;
    if (char === "}") depth -= 1;
    if (depth === 0) {
      return objectBlock.slice(open, i + 1);
    }
  }

  return "";
}

function checkCommandDocs(commands, optionNames, docsContent) {
  const block = extractObjectBlock(docsContent, "COMMAND_DOCS");
  const documentedCommands = parseTopLevelObjectKeys(block);
  compare("command docs", commands, documentedCommands);

  for (const command of commands) {
    const commandBlock = extractPropertyBlock(block, command);
    if (!/source:\s*/.test(commandBlock)) {
      console.error(`Command doc missing source: ${command}`);
      process.exitCode = 1;
    }

    if (!/examples:\s*\[\s*\{/.test(commandBlock)) {
      console.error(`Command doc missing example: ${command}`);
      process.exitCode = 1;
    }

    for (const optionsMatch of commandBlock.matchAll(/options:\s*\{([^}]*)\}/g)) {
      const optionBlock = optionsMatch[1];
      for (const optionMatch of optionBlock.matchAll(/([A-Za-z0-9_]+)\s*:/g)) {
        const optionName = optionMatch[1];
        if (!optionNames.includes(optionName)) {
          console.error(`Command example uses unknown option: ${command} -> ${optionName}`);
          process.exitCode = 1;
        }
      }
    }
  }

  if (!process.exitCode) {
    console.log(`OK command docs with sources and examples: ${commands.length}`);
  }
}

function checkOptionDocs(docsContent) {
  if (!/export const OPTION_DOCS[\s\S]*ALL_OPTIONS\.map\(\(option\) =>/.test(docsContent)) {
    console.error("Option docs must be generated from ALL_OPTIONS so every catalog option has documentation.");
    process.exitCode = 1;
  } else {
    console.log("OK option docs: generated from ALL_OPTIONS");
  }

  if (!/source:\s*optionSource\(option\)/.test(docsContent)) {
    console.error("Option docs must attach a source to every generated option doc.");
    process.exitCode = 1;
  } else {
    console.log("OK option docs: sourced");
  }
}

const catalog = fs.readFileSync(catalogPath, "utf8");
const docs = fs.readFileSync(docsPath, "utf8");
const commands = parseMacroList("cmds.h", "A");
const optionNames = [
  ...parseCatalogArray(catalog, "FLAG_OPTIONS"),
  ...parseCatalogArray(catalog, "FLOAT_OPTIONS"),
  ...parseCatalogArray(catalog, "STRING_OPTIONS"),
  ...parseCatalogArray(catalog, "UNSIGNED_OPTIONS"),
];

compare("commands", commands, parseCatalogArray(catalog, "COMMAND_NAMES"));
compare("flags", parseMacroList("o_flag.h", "o"), parseCatalogArray(catalog, "FLAG_OPTIONS"));
compare("floats", parseMacroList("o_flt.h", "o"), parseCatalogArray(catalog, "FLOAT_OPTIONS"));
compare("strings", parseMacroList("o_str.h", "o"), parseCatalogArray(catalog, "STRING_OPTIONS"));
compare("unsigned", parseMacroList("o_uns.h", "o"), parseCatalogArray(catalog, "UNSIGNED_OPTIONS"));
checkCommandDocs(commands, optionNames, docs);
checkOptionDocs(docs);

if (process.exitCode) {
  process.exit(process.exitCode);
}

import type { CommandName, OptionDefinition } from "./usearchCatalog";

export type OptionValue = boolean | string | number | undefined;
export type OptionValues = Record<string, OptionValue>;

function hasValue(value: OptionValue): boolean {
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return Number.isFinite(value);
  if (typeof value === "string") return value.trim().length > 0;
  return false;
}

function valueToArg(value: Exclude<OptionValue, undefined>): string {
  if (typeof value === "boolean") return "";
  return String(value).trim();
}

export function buildUsearchArgs(
  command: CommandName,
  primaryValue: string,
  options: OptionValues,
  optionDefinitions: OptionDefinition[],
): string[] {
  const args: string[] = [`-${command}`];
  if (primaryValue.trim().length > 0) {
    args.push(primaryValue.trim());
  }

  for (const option of optionDefinitions) {
    const value = options[option.name];
    if (!hasValue(value)) continue;
    args.push(`-${option.name}`);
    if (option.kind !== "flag") {
      args.push(valueToArg(value as Exclude<OptionValue, undefined>));
    }
  }

  return args;
}

export function shellQuote(value: string): string {
  if (/^[A-Za-z0-9_./:=+-]+$/.test(value)) return value;
  return `'${value.replace(/'/g, "'\\''")}'`;
}

export function commandPreview(executablePath: string, args: string[]): string {
  const executable = executablePath.trim() || "usearch12";
  return [shellQuote(executable), ...args.map(shellQuote)].join(" ");
}

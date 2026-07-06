import { copyFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const desktopRoot = path.resolve(scriptDir, "..");
const repoRoot = path.resolve(desktopRoot, "..");
const srcDir = path.join(repoRoot, "src");
const binDir = path.join(repoRoot, "bin");

function run(command, args, options = {}) {
  console.log(`> ${[command, ...args].join(" ")}`);
  const result = spawnSync(command, args, {
    cwd: repoRoot,
    stdio: "inherit",
    ...options,
  });

  if (result.error) {
    console.error(result.error.message);
    process.exit(1);
  }

  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

function capture(command, args) {
  const result = spawnSync(command, args, {
    cwd: repoRoot,
    encoding: "utf8",
  });

  if (result.error || result.status !== 0) {
    return "";
  }

  return result.stdout.trim();
}

function writeGitVersion() {
  const hash = capture("git", ["rev-parse", "--short", "HEAD"]);
  writeFileSync(path.join(srcDir, "gitver.txt"), `"${hash}"\n`);
}

function buildWindowsEngine() {
  writeGitVersion();

  run("MSBuild.exe", [
    path.join(srcDir, "usearch12.sln"),
    "/p:Configuration=Release",
    "/p:Platform=x64",
    "/m",
  ]);

  const source = path.join(srcDir, "x64", "Release", "usearch12.exe");
  const destination = path.join(binDir, "usearch12.exe");
  const compatibilityDestination = path.join(binDir, "usearch12");

  if (!existsSync(source)) {
    console.error(`Expected Windows engine was not created: ${source}`);
    process.exit(1);
  }

  mkdirSync(binDir, { recursive: true });
  copyFileSync(source, destination);
  copyFileSync(source, compatibilityDestination);
  console.log(`Copied Windows engine to ${destination}`);
}

function buildPosixEngine() {
  run("make", ["-C", "src", "CXX=g++", "CC=gcc"]);

  const binary = path.join(binDir, "usearch12");
  if (!existsSync(binary)) {
    console.error(`Expected engine was not created: ${binary}`);
    process.exit(1);
  }
}

if (process.platform === "win32") {
  buildWindowsEngine();
} else {
  buildPosixEngine();
}

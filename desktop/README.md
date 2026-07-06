# USEARCH Desktop

Desktop client source for the USEARCH 12 command-line engine.

The app is catalog-driven: all commands and options declared by the C++ CLI headers are represented in `src/usearchCatalog.ts`.

## Commands

```bash
npm install
npm run build:engine
npm run check:catalog
npm run build
npm run verify
npm run dev
```

The native desktop shell requires Rust/Cargo:

```bash
npm run app:dev
npm run app:build
npm run app:build:ci
npm run app:build:windows
```

## Engine Path

At runtime, the app resolves the `usearch12` executable in this order:

1. The executable path entered in the UI.
2. The `USEARCH12_BIN` environment variable.
3. The bundled engine in the packaged desktop app (`usearch12` on macOS/Linux, `usearch12.exe` on Windows).
4. The platform default from the process `PATH`.

From the repository root, a local macOS/Linux engine can be built with:

```bash
make -C src CXX=g++ CC=gcc
```

On Windows, `npm run build:engine` builds `src/usearch12.sln` with MSBuild and copies the result to:

```text
bin/usearch12.exe
```

It also writes `bin/usearch12` as a compatibility copy for resource bundling.

`npm run app:dev`, `npm run app:build`, `npm run app:build:ci`, `npm run app:build:windows`, and `npm run verify` run the engine build step automatically. Development mode can use the bundled engine when Tauri resources are available, or this path can be entered in the UI executable field:

```text
/Users/zhuwei11/Documents/ai_projects/usearch-desktop/bin/usearch12
```

## Windows GitHub Actions Build

The desktop Windows installer is built by:

```text
.github/workflows/build_desktop_windows.yml
```

Trigger it from GitHub Actions with **Run workflow**, or push changes to `main`/`master` that touch `desktop/**`, `src/**`, or the workflow file.

The workflow uploads:

- `usearch-desktop-windows-installer`: the NSIS `.exe` installer for app validation.
- `usearch12-windows-engine`: the raw `bin/usearch12.exe` used inside the app.

The Windows-specific Tauri bundle config lives in:

```text
desktop/src-tauri/tauri.windows.conf.json
```

## Coverage Check

Run this whenever `src/cmds.h` or any `src/o_*.h` option header changes:

```bash
npm run check:catalog
```

The check compares:

- `src/cmds.h` against `COMMAND_NAMES`
- `src/o_flag.h` against `FLAG_OPTIONS`
- `src/o_flt.h` against `FLOAT_OPTIONS`
- `src/o_str.h` against `STRING_OPTIONS`
- `src/o_uns.h` against `UNSIGNED_OPTIONS`

If the C++ CLI changes and the desktop catalog is not updated, the check fails.

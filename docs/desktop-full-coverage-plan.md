# USEARCH Desktop Full-Coverage Plan

## Product Boundary

The desktop client is not an MVP wrapper around a few common workflows. The first releasable desktop version must expose every command and every option currently declared by the CLI.

Full coverage means:

1. Every command in `src/cmds.h` is selectable in the desktop UI.
2. Every option in `src/o_flag.h`, `src/o_flt.h`, `src/o_str.h`, and `src/o_uns.h` is editable in the desktop UI.
3. The generated command line is visible before execution.
4. The desktop app can run the same `usearch12` executable as the CLI, preserving algorithm behavior.
5. A catalog coverage check fails when the CLI headers and desktop command catalog drift.

This keeps the promise of complete CLI coverage while avoiding a risky rewrite of the existing C++ codebase into a GUI library.

## Architecture

```text
desktop UI
  command selector
  primary command input
  complete option editor
  generated command preview
  run log / history surface

Tauri command bridge
  validates executable path
  spawns usearch12
  streams stdout/stderr events
  returns exit status

existing C++ engine
  src/usearch_main.cpp
  src/cmds.h
  src/o_*.h
  bin/usearch12 or user-selected executable
```

The desktop client should treat the CLI as a stable compute engine. A later C++ library refactor is possible, but it should not block the desktop product.

## Coverage Strategy

The app uses a command catalog instead of hand-written pages per command.

- Commands are listed from `src/cmds.h`.
- Options are listed from the option headers and keep their CLI type:
  - `flag`
  - `float`
  - `string`
  - `unsigned`
- Command options such as `usearch_global` and `cluster_fast` are represented as the selected command's primary input.
- Non-command options are available through the full option editor.
- Domain-specific helper layouts can be added later on top of the same catalog, but they must not hide or remove the complete option editor.

## Desktop Source Layout

```text
desktop/
  package.json
  src/
    App.tsx
    commandBuilder.ts
    usearchCatalog.ts
    styles.css
  scripts/
    check-catalog-coverage.mjs
  src-tauri/
    Cargo.toml
    tauri.conf.json
    src/main.rs
```

## Acceptance Criteria

Before a desktop release is considered complete:

1. `npm run check:catalog` passes.
2. The UI lists all 25 CLI commands.
3. The UI exposes all 243 declared options.
4. A selected command can be converted to an exact CLI argument vector.
5. Running a command streams stdout and stderr into the desktop log.
6. A failing CLI command shows its non-zero exit status.
7. Users can provide a custom `usearch12` executable path and working directory.

## Maintenance Rule

When a CLI command or option is added, renamed, or removed:

1. Update `desktop/src/usearchCatalog.ts`.
2. Run `npm run check:catalog` from `desktop/`.
3. Update any command-specific helper UI only after the generic catalog remains complete.

The generic catalog is the source of desktop coverage. Specialized workflow screens are convenience layers, not the coverage mechanism.

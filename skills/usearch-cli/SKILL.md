---
name: usearch-cli
description: Run the bundled USEARCH 12 command-line engine without installing a separate CLI. Use when Codex needs to execute or help compose USEARCH commands for FASTA/FASTQ/UDB sequence analysis on macOS or Windows, including clustering, FASTQ filtering/merging, FASTX utilities, UDB database building, global/local search, SINTAX taxonomy, OTU/ZOTU table generation, UCHIME, UNOISE, and 16S search workflows.
---

# USEARCH CLI

## Core Workflow

Use this skill to run USEARCH 12 from the native binaries bundled inside the skill. Do not ask the user to install USEARCH, Python, or any other runtime, and do not rely on PATH.

1. Read `references/cli-manual.md` before choosing commands, options, or examples. It is derived from the repository README, `desktop/src/commandBuilder.ts`, `desktop/src/usearchCatalog.ts`, and `desktop/src/usearchDocs.ts`, which map the app to the official USEARCH 12 manual.
2. Select the bundled binary for the current OS:

```bash
/absolute/path/to/usearch-cli/bin/usearch-macos-arm64 -version show
```

```powershell
C:\path\to\usearch-cli\bin\usearch-windows-x64.exe -version show
```

3. Set the command working directory to the user's data/project directory. Relative input and output paths are resolved by USEARCH from that working directory.
4. Check the process exit code and summarize produced files. For long-running workflows, write logs with `-log run.log` when useful.

## Direct Binary Paths

- macOS Apple Silicon: `bin/usearch-macos-arm64`
- Windows x64: `bin/usearch-windows-x64.exe`

The bundled macOS binary is an arm64 Mach-O executable. If macOS reports a permission error after a skill copy, run `chmod 755 bin/usearch-macos-arm64` inside the skill folder and retry.

## Command Construction

Build commands with the USEARCH option style:

```bash
usearch -<command> <primary-input> -option value -flag
```

Examples:

```bash
/path/to/usearch-cli/bin/usearch-macos-arm64 -fastx_uniques input.fasta -fastaout uniques.fasta -sizeout -relabel Uniq
/path/to/usearch-cli/bin/usearch-macos-arm64 -cluster_fast query.fasta -id 0.9 -centroids nr.fasta -uc clusters.uc
/path/to/usearch-cli/bin/usearch-macos-arm64 -usearch_global query.fasta -db ref.udb -id 0.97 -blast6out hits.b6
```

Rules:

- Put the primary command first, e.g. `-fastq_filter reads.fastq`.
- Add values after non-flag options, e.g. `-id 0.97`, `-db reference.udb`, `-fastaout output.fa`.
- Add flag options without a value, e.g. `-sizeout`, `-quiet`.
- Quote file paths with spaces according to the current shell.
- Prefer examples and option notes marked as official in `references/cli-manual.md`; treat source-code-only commands as lower-stability developer or compatibility entries.

## Bundled Resources

- `references/cli-manual.md`: detailed command and option guide with official documentation links.
- `bin/`: macOS and Windows USEARCH 12 binaries.
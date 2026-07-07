# USEARCH 12 CLI Manual

This reference is for agents using the bundled USEARCH 12 binaries in this skill. It follows the command syntax implemented by `desktop/src/commandBuilder.ts` and the command/option catalog in `desktop/src/usearchCatalog.ts`. Command explanations and examples are drawn from `desktop/src/usearchDocs.ts`, which records official USEARCH 12 manual pages where available.

Official documentation base: <https://rcedgar.github.io/usearch12_documentation/>

## Table of Contents

- [Syntax](#syntax)
- [Platform Execution](#platform-execution)
- [Source Labels](#source-labels)
- [Commands](#commands)
- [Common Options](#common-options)
- [Official Command Coverage in the Local Catalog](#official-command-coverage-in-the-local-catalog)

## Syntax

USEARCH commands use a primary command option followed by its primary input, then additional options:

```bash
usearch -<command> <primary-input> -option value -flag
```

Examples:

```bash
usearch -version show
usearch -fastq_filter reads.fastq -fastq_maxee 1.0 -fastaout reads.fa
usearch -fastx_uniques input.fasta -fastaout uniques.fasta -sizeout -relabel Uniq
usearch -usearch_global query.fasta -db reference.udb -id 0.97 -blast6out hits.b6
```

Flags have no following value, for example `-sizeout`, `-quiet`, `-top_hit_only`. String, float, and unsigned options require a value.

## Platform Execution

Run the native binary bundled in the skill. No Python, package manager, PATH setup, or external USEARCH install is required.

```bash
/path/to/usearch-cli/bin/usearch-macos-arm64 -version show
```

```powershell
C:\path\to\usearch-cli\bin\usearch-windows-x64.exe -version show
```

Direct binary paths:

- macOS Apple Silicon: `bin/usearch-macos-arm64`
- Windows x64: `bin/usearch-windows-x64.exe`

Run commands from the user's project/data directory when possible. This keeps relative input and output paths natural.

## Source Labels

- Official command page: the command has a USEARCH 12 documentation page.
- Official topic or option page: the behavior is documented in a shared USEARCH manual topic or option page.
- Source-code command: present in the current repository catalog/source, but no separate official manual page was recorded.
- Inferred option: described from option name, type, and local catalog; verify against logs for critical workflows.

Prefer official command pages and official topic pages when composing user-facing guidance.

## Commands

### `-version`

Source-code command: implemented in `src/myutils.cpp`; no separate v12 manual page was recorded.

- Purpose: display the current USEARCH engine version.
- Use when: installing, upgrading, or debugging the runtime.
- Input: no biological sequence input; use `show` as the primary value.
- Output: version text in the run log/stdout.
- Common options: `-quiet`.
- Example:

```bash
usearch -version show
```

### `-cluster_fast`

Official command page: <https://rcedgar.github.io/usearch12_documentation/cmd_cluster_fast.html>

- Purpose: fast UCLUST-style clustering of FASTA/FASTQ sequences by identity. Input order affects centroid choice.
- Use when: high-speed clustering is needed and order-dependent centroid selection is acceptable.
- Input: FASTA or FASTQ query sequences.
- Outputs: centroid FASTA, UC cluster table, per-cluster files.
- Common options: `-id`, `-centroids`, `-uc`, `-sizein`, `-sizeout`.
- Example:

```bash
usearch -cluster_fast query.fasta -id 0.9 -centroids nr.fasta -uc clusters.uc
```

### `-cluster_otus`

Official command page: <https://rcedgar.github.io/usearch12_documentation/cmd_cluster_otus.html>

- Purpose: run UPARSE-OTU 97% OTU clustering and output OTU representative sequences.
- Use when: reproducing traditional OTU workflows with dereplicated, size-annotated input.
- Input: dereplicated FASTA, usually with `size=nnn;` annotations.
- Outputs: OTU FASTA and UPARSE process report.
- Common options: `-otus`, `-uparseout`, `-relabel`, `-minsize`.
- Note: the official manual warns that 97% OTU clustering is no longer preferred for many uses.
- Example:

```bash
usearch -cluster_otus uniques.fa -otus otus.fa -uparseout uparse.txt -relabel Otu
```

### `-cluster_smallmem`

Official command page: <https://rcedgar.github.io/usearch12_documentation/cmd_cluster_smallmem.html>

- Purpose: lower-memory UCLUST-style clustering where input sorting matters more.
- Use when: data is large, memory is limited, and input sorting can be controlled.
- Input: FASTA or FASTQ query sequences, usually sorted by length or abundance.
- Outputs: centroid FASTA and UC cluster table.
- Common options: `-id`, `-centroids`, `-uc`, `-sortedby`.
- Example:

```bash
usearch -cluster_smallmem query.fasta -id 0.9 -centroids nr.fasta -uc clusters.uc
```

### `-cluster_mt`

Official command page: <https://rcedgar.github.io/usearch12_documentation/cmd_cluster_mt.html>

- Purpose: multithreaded UCLUST-style clustering controlled by sorting strategy and thread count.
- Use when: larger datasets should use multiple CPU cores with cluster_fast-like outputs.
- Input: FASTA or FASTQ query sequences.
- Outputs: centroid FASTA and UC cluster table.
- Common options: `-id`, `-centroids`, `-uc`, `-sort`, `-threads`.
- Note: the local docs note that the official page example name appears to retain `cluster_fast`; adapt examples to `cluster_mt`.
- Example:

```bash
usearch -cluster_mt query.fasta -id 0.9 -centroids nr.fasta -uc clusters.uc -sort length -threads 8
```

### `-closed_ref`

Official command page: <https://rcedgar.github.io/usearch12_documentation/cmd_closed_ref.html>

- Purpose: closed-reference OTU assignment, mapping reads to known reference OTUs only.
- Use when: compatibility with closed-reference OTU table workflows is required.
- Input: query reads; reference database from `-db`.
- Outputs: OTU table, per-read mapping table, matched/unmatched sequences.
- Common options: `-db`, `-otutabout`, `-strand`, `-tabbedout`, `-matched`, `-notmatched`.
- Note: the official author does not recommend closed/open-reference OTU assignment for new workflows.
- Example:

```bash
usearch -closed_ref reads.fastq -db gg97.fa -otutabout otutab.txt -strand plus -tabbedout closed.txt
```

### `-fastq_filter`

Official command page: <https://rcedgar.github.io/usearch12_documentation/cmd_fastq_filter.html>

- Purpose: filter FASTQ reads by quality/length and optionally convert to FASTA.
- Use when: raw reads need quality filtering before dereplication, merging, clustering, or taxonomy.
- Input: FASTQ reads.
- Outputs: filtered FASTQ or FASTA, discarded reads, expected-error table.
- Common options: `-fastq_ascii`, `-fastq_trunclen`, `-fastq_maxee`, `-fastq_minlen`, `-fastq_truncqual`, `-fastaout`, `-fastqout`.
- Examples:

```bash
usearch -fastq_filter reads.fastq -fastaout reads.fasta -fastq_ascii 64
usearch -fastq_filter reads.fastq -fastq_trunclen 150 -fastq_maxee 0.5 -fastaout reads.fasta
```

### `-fastq_filter2`

Source-code command: implemented in `src/fastqfilter2.cpp`; no separate v12 manual page was recorded.

- Purpose: paired FASTQ filtering that reads R1/R2 together and keeps/discards pairs together.
- Use when: paired reads must stay synchronized after maxEE filtering.
- Input: R1 FASTQ; R2 from `-reverse`.
- Outputs: filtered R1 FASTQ from `-fastqout`; filtered R2 FASTQ from `-output2`.
- Common options: `-reverse`, `-fastq_maxee`, `-fastqout`, `-output2`, `-threads`.
- Example:

```bash
usearch -fastq_filter2 SampleA_R1.fastq -reverse SampleA_R2.fastq -fastq_maxee 1.0 -fastqout filtered_R1.fastq -output2 filtered_R2.fastq
```

### `-fastq_join`

Official command page: <https://rcedgar.github.io/usearch12_documentation/cmd_fastq_join.html>

- Purpose: concatenate forward reads with reverse-complemented reverse reads, optionally adding padding.
- Use when: reads should be joined, not merged by overlapping consensus.
- Input: forward FASTQ; reverse FASTQ from `-reverse`.
- Outputs: joined FASTA or FASTQ.
- Common options: `-reverse`, `-fastaout`, `-fastqout`, `-join_padgap`, `-join_padgapq`.
- Example:

```bash
usearch -fastq_join fwd.fastq -reverse rev.fastq -fastaout join.fa
```

### `-fastq_mergepairs`

Official command page: <https://rcedgar.github.io/usearch12_documentation/cmd_fastq_mergepairs.html>

- Purpose: merge paired-end reads into consensus sequences using their overlap.
- Use when: amplicon paired-end reads have an overlap and should become one sequence.
- Input: R1 FASTQ; R2 from `-reverse` or filename inference.
- Outputs: merged reads, unmerged reads, overlap reads, merge report.
- Common options: `-reverse`, `-fastqout`, `-fastq_minovlen`, `-fastq_maxdiffs`, `-fastq_pctid`, `-sample`, `-relabel`.
- Example:

```bash
usearch -fastq_mergepairs SampleA_R1.fastq -reverse SampleA_R2.fastq -fastqout merged.fq
```

### `-fastx_orient`

Source-code command: implemented in `src/orient.cpp`; no separate v12 manual page was recorded.

- Purpose: orient FASTA/FASTQ sequences by k-mer signal from a reference database and reverse-complement reads when needed.
- Use when: input sequences may mix forward and reverse-complement orientation.
- Input: reads to orient; reference UDB/FASTA from `-db`.
- Outputs: oriented FASTA/FASTQ, unmatched/unoriented sequences, tabbed orientation report.
- Common options: `-db`, `-fastaout`, `-fastqout`, `-notmatched`, `-tabbedout`, `-orient_wordx`, `-orient_strandx`, `-threads`.
- Example:

```bash
usearch -fastx_orient reads.fa -db ref.udb -fastaout oriented.fa -tabbedout orient.tsv
```

### `-fastx_uniques`

Official command page: <https://rcedgar.github.io/usearch12_documentation/cmd_fastx_uniques.html>

- Purpose: dereplicate exactly identical FASTA/FASTQ sequences and count unique abundances.
- Use when: amplicon reads should be dereplicated before UNOISE, OTU clustering, or database search.
- Input: FASTA or FASTQ reads.
- Outputs: unique FASTA/FASTQ, UC table, tabbed detail.
- Common options: `-fastaout`, `-fastqout`, `-sizeout`, `-relabel`, `-minuniquesize`, `-topn`, `-strand`.
- Example:

```bash
usearch -fastx_uniques input.fasta -fastaout uniques.fasta -sizeout -relabel Uniq
```

### `-fastx_truncate`

Official command page: <https://rcedgar.github.io/usearch12_documentation/cmd_fastx_truncate.html>

- Purpose: truncate or pad FASTA/FASTQ sequences and optionally add label suffixes.
- Use when: reads need a uniform length or motif/position trimming.
- Input: FASTA or FASTQ reads.
- Outputs: truncated FASTA or FASTQ.
- Common options: `-trunclen`, `-padlen`, `-label_suffix`, `-stripleft`, `-stripright`, `-fastaout`, `-fastqout`.
- Example:

```bash
usearch -fastx_truncate reads.fastq -trunclen 200 -label_suffix _200 -fastaout reads_200.fa
```

### `-fastx_get_sample_names`

Official command page: <https://rcedgar.github.io/usearch12_documentation/cmd_fastx_get_sample_names.html>

- Purpose: extract sample names from FASTA/FASTQ labels.
- Use when: pooled read labels should be checked for USEARCH sample parsing.
- Input: FASTA or FASTQ with sample labels.
- Output: text file with one sample name per line.
- Common options: `-output`, `-sample_delim`.
- Example:

```bash
usearch -fastx_get_sample_names reads.fa -output samples.txt
```

### `-makeudb_usearch`

Official command page: <https://rcedgar.github.io/usearch12_documentation/cmd_makeudb_usearch.html>

- Purpose: build a USEARCH UDB database from FASTA for search, taxonomy, orientation, or mapping commands.
- Use when: reference FASTA should be indexed for faster USEARCH operations.
- Input: reference FASTA.
- Output: UDB database file.
- Common options: `-output`, `-wordlength`, `-dbmask`, `-threads`.
- Note: the official page includes a `-dbstep` example, but the current local catalog does not expose `dbstep`.
- Example:

```bash
usearch -makeudb_usearch db.fasta -output db.udb
```

### `-sintax_summary`

Official command page: <https://rcedgar.github.io/usearch12_documentation/cmd_sintax_summary.html>

- Purpose: summarize per-sequence SINTAX results into a taxonomic abundance table at a selected rank.
- Use when: SINTAX output and an OTU table already exist.
- Input: SINTAX tabbed results; OTU table from `-otutabin`.
- Output: rank-level taxonomy summary text.
- Common options: `-otutabin`, `-output`, `-rank`.
- Example:

```bash
usearch -sintax_summary sintax.txt -otutabin otutab.txt -output phylum_summary.txt -rank p
```

### `-uchime3_denovo`

Official command page: <https://rcedgar.github.io/usearch12_documentation/cmd_uchime3_denovo.html>

- Purpose: detect chimeras in denoised amplicon sequences using UCHIME3 de novo.
- Use when: denoised/UNOISE amplicon representatives need chimera filtering.
- Input: denoised FASTA with `size=nnn;` abundance annotations.
- Outputs: chimera FASTA, non-chimera FASTA, UCHIME detail table.
- Common options: `-uchimeout`, `-chimeras`, `-nonchimeras`, `-abskew`, `-mindiv`.
- Example:

```bash
usearch -uchime3_denovo denoised.fa -uchimeout out.txt -chimeras ch.fa -nonchimeras nonch.fa
```

### `-unoise3`

Official command page: <https://rcedgar.github.io/usearch12_documentation/cmd_unoise3.html>

- Purpose: denoise unique amplicon reads with UNOISE and produce ZOTU/ASV-style representatives.
- Use when: quality-filtered, dereplicated reads should be denoised at high resolution.
- Input: unique FASTA with `size=nnn;` labels.
- Outputs: ZOTU FASTA and UNOISE process table.
- Common options: `-zotus`, `-tabbedout`, `-unoise_alpha`, `-minsize`.
- Example:

```bash
usearch -unoise3 uniques.fa -zotus zotus.fa -tabbedout unoise3.txt
```

### `-usearch_global`

Official command page: <https://rcedgar.github.io/usearch12_documentation/cmd_usearch_global.html>

- Purpose: global alignment search by whole-query/target identity.
- Use when: query and target lengths are similar and one or a few high-identity hits are needed.
- Input: query FASTA/FASTQ; reference database or FASTA from `-db`.
- Outputs: alignment text, BLAST6, UC, custom `userout`, matched/unmatched sequences.
- Common options: `-db`, `-id`, `-alnout`, `-blast6out`, `-strand`, `-maxaccepts`, `-maxrejects`.
- Examples:

```bash
usearch -usearch_global query.fasta -db proteins.udb -id 0.8 -alnout hits.aln
usearch -usearch_global reads.fastq -db ESTs.fasta -id 0.9 -blast6out hits.b6 -strand plus -maxaccepts 8 -maxrejects 256
```

### `-usearch_local`

Official command page: <https://rcedgar.github.io/usearch12_documentation/cmd_usearch_local.html>

- Purpose: local alignment search by local high-similarity segments or e-value.
- Use when: query covers only part of the target, or local-hit significance should be controlled.
- Input: query FASTA/FASTQ; reference database or FASTA from `-db`.
- Outputs: alignment text, BLAST6, custom `userout`, matched sequences.
- Common options: `-db`, `-id`, `-evalue`, `-alnout`, `-userout`, `-userfields`, `-query_cov`, `-target_cov`.
- Examples:

```bash
usearch -usearch_local query.fasta -db proteins.udb -id 0.8 -alnout results.aln
usearch -usearch_local query.fasta -db ESTs.fasta -id 0.9 -evalue 1e-6 -userout hits.txt -userfields query+target+evalue+id
```

### `-sintax`

Official command page: <https://rcedgar.github.io/usearch12_documentation/cmd_sintax.html>

- Purpose: classify query sequences with the SINTAX taxonomy algorithm.
- Use when: reads, OTUs, or ZOTUs need taxonomy assignment from a SINTAX-formatted training database.
- Input: query FASTA/FASTQ; SINTAX database from `-db`.
- Output: per-sequence taxonomy prediction table.
- Common options: `-db`, `-tabbedout`, `-strand`, `-sintax_cutoff`, `-randseed`.
- Example:

```bash
usearch -sintax reads.fastq -db 16s.udb -tabbedout reads.sintax -strand both -sintax_cutoff 0.8
```

### `-otutab`

Official command page: <https://rcedgar.github.io/usearch12_documentation/cmd_otutab.html>

- Purpose: map reads to OTU/ZOTU representatives and generate a sample-by-OTU abundance table.
- Use when: representative OTU/ZOTU sequences exist and read abundances should be counted.
- Input: FASTQ/FASTA reads; OTU/ZOTU reference from `-otus`.
- Outputs: OTU table, BIOM, read-to-OTU map, unmatched reads, size-annotated OTU sequences.
- Common options: `-otus`, `-otutabout`, `-biomout`, `-mapout`, `-notmatched`, `-dbmatched`, `-sizeout`.
- Example:

```bash
usearch -otutab reads.fq -otus otus.udb -otutabout otutab.txt -biomout otutab.json -mapout map.txt -notmatched unmapped.fa -dbmatched otus_with_sizes.fa -sizeout
```

### `-search_16s`

Official command page: <https://rcedgar.github.io/usearch12_documentation/cmd_search_16s.html>

- Purpose: search long sequences for 16S gene regions using a bitvec database.
- Use when: contigs, chromosomes, or long sequences should be scanned for 16S.
- Input: long-sequence FASTA; bitvec reference from `-bitvec`.
- Outputs: 16S FASTA and tabbed result table.
- Common options: `-bitvec`, `-fastaout`, `-tabbedout`.
- Example:

```bash
usearch -search_16s contigs.fa -bitvec gg97.bitvec -fastaout 16s.fa -tabbedout results.txt
```

### `-udb2bitvec`

Official command page: <https://rcedgar.github.io/usearch12_documentation/cmd_udb2bitvec.html>

- Purpose: convert a UDB database into the bitvec format used by `search_16s`.
- Use when: preparing a reference database for 16S search.
- Input: UDB database.
- Output: bitvec database.
- Common options: `-bitvec`.
- Example:

```bash
usearch -udb2bitvec gg97.udb -bitvec gg97.bitvec
```

### `-test`

Source-code command: implemented in `src/xdropalignmem.cpp`; no separate v12 manual page was recorded.

- Purpose: run an internal xdrop alignment diagnostic.
- Use when: verifying that the current binary can enter the internal test path.
- Input: usually `run`.
- Output: internal alignment diagnostic log.
- Common options: `-log`, `-quiet`.
- Note: do not depend on this as a stable data-processing feature.
- Example:

```bash
usearch -test run
```

## Common Options

### Inputs and References

- `-db <path>`: reference database or reference FASTA, common for search, taxonomy, orientation, and mapping. Official topic: `udb_files.html`.
- `-reverse <path>`: reverse/R2 FASTQ for paired-end commands. Official merge-options topic.
- `-otutabin <path>`: OTU table input for `sintax_summary`.
- `-otus <path>`: OTU FASTA/UDB output or OTU/ZOTU reference input, depending on command.
- `-bitvec <path>`: bitvec database input or output for `search_16s` and `udb2bitvec`.

### Outputs

Official output files topic: <https://rcedgar.github.io/usearch12_documentation/output_files.html>

- `-output <path>`: generic output path.
- `-fastaout <path>`: FASTA output.
- `-fastqout <path>`: FASTQ output.
- `-blast6out <path>`: BLAST tabular output.
- `-userout <path>` with `-userfields <fields>`: custom tabular output.
- `-uc <path>`: UC clustering/search table.
- `-alnout <path>`: human-readable alignment output.
- `-tabbedout <path>`: command-specific TSV output.
- `-otutabout <path>`: OTU/ZOTU abundance table.
- `-biomout <path>`: BIOM-format abundance table.
- `-mapout <path>`: read-to-OTU mapping table.
- `-matched`, `-notmatched`, `-matchedfq`, `-notmatchedfq`: matched/unmatched query outputs.
- `-dbmatched`, `-dbnotmatched`: matched/unmatched database sequence outputs.
- `-log <path>`: local catalog option for run logs.

### Identity, Coverage, and Search Filtering

- `-id <0..1>`: minimum sequence identity; official examples often use `0.8`, `0.9`, or `0.97`.
- `-evalue <value>`: maximum e-value for local search.
- `-query_cov <0..1>` and `-target_cov <0..1>`: minimum query/target coverage.
- `-max_query_cov <0..1>` and `-max_target_cov <0..1>`: maximum coverage filters.
- `-strand plus|both`: search only plus strand or both strands.
- `-maxaccepts <n>`, `-maxrejects <n>`, `-maxhits <n>`: search stopping/output controls.
- `-top_hit_only`, `-top_hits_only`: restrict output to top hits.

### FASTQ Quality and Paired-End Merge

Official FASTQ parameters topic: <https://rcedgar.github.io/usearch12_documentation/fastq_params.html>

- `-fastq_ascii 33|64`: FASTQ quality ASCII offset.
- `-fastq_maxee <errors>`: maximum expected errors per read.
- `-fastq_maxee_rate <rate>`: expected error rate normalized by read length.
- `-fastq_minlen <n>`: discard reads shorter than n.
- `-fastq_trunclen <n>`: truncate reads to a fixed length.
- `-fastq_truncqual <q>`: truncate at low-quality positions.
- `-fastq_qmin`, `-fastq_qmax`, `-fastq_qmaxout`: quality score bounds/output cap.
- `-fastq_maxns <n>`: maximum N bases allowed.
- `-fastq_minovlen <n>`: minimum paired-end overlap.
- `-fastq_maxdiffs <n>`: maximum differences in overlap.
- `-fastq_pctid <percent>`: minimum overlap percent identity.
- `-fastq_minmergelen <n>` and `-fastq_maxmergelen <n>`: merged read length bounds.

### Labels, Abundance, and Taxonomy

- `-sizein`: read `size=nnn;` abundance annotations from input labels.
- `-sizeout`: write `size=nnn;` abundance annotations to output labels.
- `-relabel <prefix>`: relabel output sequences with a prefix.
- `-label_suffix <suffix>`: append suffixes to output labels.
- `-sample <name>`: set sample name for merge workflows.
- `-sample_delim <delimiter>`: split sample names from labels with a delimiter.
- `-rank <code>`: `sintax_summary` taxonomy rank, for example `p` for phylum.
- `-sintax_cutoff <0..1>`: SINTAX confidence cutoff.

### Clustering, Denoising, and Chimeras

- `-centroids <path>`: output cluster centroid FASTA.
- `-clusters <prefix-or-dir>`: output per-cluster member sequences.
- `-minsize <n>`: minimum input sequence abundance.
- `-minuniquesize <n>`: minimum unique abundance for `fastx_uniques`.
- `-unoise_alpha <value>`: UNOISE alpha parameter.
- `-abskew <value>`: UCHIME3 abundance-skew threshold; local docs record official default as 16.
- `-mindiv <value>`: minimum divergence for chimera detection.
- `-sort <length|size|other>`: input sorting strategy for `cluster_mt`.
- `-sortedby <value>`: declare sorting of `cluster_smallmem` input.

### Indexing, Masking, Threads, and Alignment Parameters

- `-wordlength <n>`: k-mer/word length for indexing and search sensitivity/speed.
- `-alpha <name>`: alphabet for sequence database indexing.
- `-slots <n>`: index hash slot parameter.
- `-dbmask <mode>`, `-hardmask`: low-complexity/masking behavior.
- `-threads <n>`: number of worker threads.
- `-matrix <path-or-name>`, `-match`, `-mismatch`, `-lopen`, `-lext`: alignment scoring parameters.
- `-xdrop_g`, `-xdrop_nw`, `-xdrop_u`: X-drop extension controls.
- `-band`, `-hspw`, `-minh`: alignment heuristic controls.
- `-quiet`: reduce routine stdout.

## Official Command Coverage in the Local Catalog

Official command pages are recorded for:

`cluster_fast`, `cluster_otus`, `cluster_smallmem`, `cluster_mt`, `closed_ref`, `fastq_filter`, `fastq_join`, `fastq_mergepairs`, `fastx_uniques`, `fastx_truncate`, `fastx_get_sample_names`, `makeudb_usearch`, `sintax_summary`, `uchime3_denovo`, `unoise3`, `usearch_global`, `usearch_local`, `sintax`, `otutab`, `search_16s`, and `udb2bitvec`.

Source-code-only command entries are recorded for:

`version`, `fastq_filter2`, `fastx_orient`, and `test`.

For official behavior beyond this concise reference, open the corresponding page under <https://rcedgar.github.io/usearch12_documentation/> and prefer that wording over inferred local catalog descriptions.

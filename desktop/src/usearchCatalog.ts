export const COMMAND_NAMES = [
  "version",
  "cluster_fast",
  "cluster_otus",
  "cluster_smallmem",
  "cluster_mt",
  "closed_ref",
  "fastq_filter",
  "fastq_filter2",
  "fastq_join",
  "fastq_mergepairs",
  "fastx_orient",
  "fastx_uniques",
  "fastx_truncate",
  "fastx_get_sample_names",
  "makeudb_usearch",
  "sintax_summary",
  "uchime3_denovo",
  "unoise3",
  "usearch_global",
  "usearch_local",
  "sintax",
  "otutab",
  "search_16s",
  "udb2bitvec",
  "test",
] as const;

export const FLAG_OPTIONS = [
  "fastq_eeout",
  "fastq_forceq",
  "fastq_noguess",
  "fastq_nostagger",
  "fulldp",
  "gaforce",
  "hardmask",
  "ignore_label_mismatches",
  "interleaved",
  "keepgaps",
  "log_objmgr_stats",
  "maxskew",
  "notrunclabels",
  "notself",
  "orf_plusonly",
  "output_no_hits",
  "quicksort",
  "quiet",
  "self",
  "selfid",
  "show_termgaps",
  "sizein",
  "sizeout",
  "top_hit_only",
  "top_hits_only",
  "tov",
  "trunclabels",
  "uc_hitsonly",
  "log_touched_opts",
] as const;

export const FLOAT_OPTIONS = [
  "abskew",
  "dn",
  "evalue",
  "fastq_maxee",
  "fastq_maxee_rate",
  "id",
  "ka_dbsize",
  "ka_gapped_k",
  "ka_gapped_lambda",
  "ka_ungapped_k",
  "ka_ungapped_lambda",
  "lext",
  "lopen",
  "maj",
  "match",
  "max_query_cov",
  "max_target_cov",
  "maxid",
  "maxqt",
  "maxsl",
  "min_sizeratio",
  "mindiv",
  "minh",
  "minqt",
  "minsl",
  "mismatch",
  "orient_strandx",
  "orient_wordx",
  "query_cov",
  "sintax_cutoff",
  "target_cov",
  "termid",
  "termidd",
  "unoise_alpha",
  "uparse_annot_maxdivqm",
  "uparse_break",
  "uparse_match",
  "uparse_mismatch",
  "xa",
  "xdrop_g",
  "xdrop_nw",
  "xdrop_u",
  "xn",
] as const;

export const STRING_OPTIONS = [
  "alnout",
  "alpha",
  "ampout",
  "biomout",
  "bitvec",
  "blast6out",
  "boot_subset",
  "centroids",
  "chimeras",
  "closed_ref",
  "cluster_fast",
  "cluster_mt",
  "cluster_otus",
  "cluster_smallmem",
  "clusters",
  "constax_report",
  "dataotus",
  "db",
  "dbcutout",
  "dbmask",
  "dbmatched",
  "dbnotmatched",
  "dbotus",
  "eetabbedout",
  "end_motif",
  "fastaout",
  "fastaout_discarded",
  "fastaout_notmerged_fwd",
  "fastaout_notmerged_rev",
  "fastaout_overlap_fwd",
  "fastaout_overlap_rev",
  "fastapairs",
  "fastq_filter",
  "fastq_filter2",
  "fastq_join",
  "fastq_mergepairs",
  "fastqout",
  "fastqout_discarded",
  "fastqout_notmerged_fwd",
  "fastqout_notmerged_rev",
  "fastqout_overlap_fwd",
  "fastqout_overlap_rev",
  "fastx_get_sample_names",
  "fastx_orient",
  "fastx_truncate",
  "fastx_uniques",
  "fqdir",
  "fragout",
  "hitsout",
  "input",
  "join_padgap",
  "join_padgapq",
  "label_suffix",
  "log",
  "makeudb_usearch",
  "mapout",
  "matched",
  "matchedfq",
  "matrix",
  "nonchimeras",
  "notmatched",
  "notmatchedfq",
  "otus",
  "otutab",
  "otutabin",
  "otutabout",
  "output",
  "output2",
  "padq",
  "qsegout",
  "rank",
  "relabel",
  "report",
  "reverse",
  "sample",
  "sample_delim",
  "search_16s",
  "sintax",
  "sintax_summary",
  "sort",
  "sortedby",
  "start_motif",
  "strand",
  "tabbedout",
  "test",
  "trimout",
  "truncstr",
  "tsegout",
  "uc",
  "uchime3_denovo",
  "uchimealnout",
  "uchimeout",
  "udb2bitvec",
  "unoise3",
  "uparse_ref",
  "uparsealnout",
  "uparseout",
  "usearch_global",
  "usearch_local",
  "userfields",
  "userout",
  "version",
  "xdrop_save",
  "zotus",
] as const;

export const UNSIGNED_OPTIONS = [
  "band",
  "big",
  "boots",
  "bump",
  "chunks",
  "fasta_cols",
  "fastq_ascii",
  "fastq_maxdiffs",
  "fastq_maxmergelen",
  "fastq_maxns",
  "fastq_minlen",
  "fastq_minmergelen",
  "fastq_minovlen",
  "fastq_minqual",
  "fastq_pctid",
  "fastq_qmax",
  "fastq_qmaxout",
  "fastq_qmin",
  "fastq_stripleft",
  "fastq_stripright",
  "fastq_tail",
  "fastq_trunclen",
  "fastq_truncqual",
  "fastq_trunctail",
  "flank",
  "hspw",
  "long_target",
  "max_gene_length",
  "maxaccepts",
  "maxdiffs",
  "maxdiffsa",
  "maxdqm",
  "maxenddiffs",
  "maxgaps",
  "maxhits",
  "maxpending",
  "maxrejects",
  "maxseqlength",
  "maxstartdiffs",
  "min_gene_length",
  "minchunk",
  "mincodons",
  "mincols",
  "mincount",
  "mindiffs",
  "chimera_mindiffs",
  "mindqt",
  "minhsp",
  "minseqlength",
  "minsize",
  "minuniquesize",
  "orfstyle",
  "padlen",
  "randseed",
  "rowlen",
  "self_words_drop",
  "slots",
  "stepwords",
  "stripleft",
  "stripright",
  "threads",
  "topn",
  "trunclen",
  "uparse_maxdball",
  "uparse_maxdrop",
  "uparse_maxhot",
  "wordlength",
] as const;

export type CommandName = (typeof COMMAND_NAMES)[number];
export type OptionKind = "flag" | "float" | "string" | "unsigned";
export type OptionRole = "command" | "input" | "output" | "general";

export interface CommandDefinition {
  name: CommandName;
  group: string;
  primaryOption: CommandName;
}

export interface OptionDefinition {
  name: string;
  kind: OptionKind;
  role: OptionRole;
  isCommand: boolean;
}

const commandSet = new Set<string>(COMMAND_NAMES);

function commandGroup(name: CommandName): string {
  if (name.startsWith("cluster_") || name === "closed_ref" || name === "otutab") return "Clustering";
  if (name.startsWith("fastq_")) return "FASTQ";
  if (name.startsWith("fastx_")) return "FASTX";
  if (name.startsWith("usearch_") || name === "search_16s") return "Search";
  if (name.includes("sintax")) return "Taxonomy";
  if (name.includes("uchime") || name === "unoise3") return "Amplicon";
  if (name.includes("udb")) return "Database";
  return "Utility";
}

function optionRole(name: string, isCommand: boolean): OptionRole {
  if (isCommand) return "command";
  if (
    name === "db" ||
    name === "input" ||
    name === "reverse" ||
    name === "otutabin" ||
    name.endsWith("_ref") ||
    name === "bitvec"
  ) {
    return "input";
  }
  if (
    name === "output" ||
    name === "output2" ||
    name.endsWith("out") ||
    name.endsWith("out_fwd") ||
    name.endsWith("out_rev") ||
    name.endsWith("matched") ||
    name.endsWith("notmatched") ||
    name === "uc" ||
    name === "clusters" ||
    name === "centroids" ||
    name === "otus" ||
    name === "zotus" ||
    name === "log"
  ) {
    return "output";
  }
  return "general";
}

function defineOptions(kind: OptionKind, names: readonly string[]): OptionDefinition[] {
  return names.map((name) => {
    const isCommand = commandSet.has(name);
    return {
      name,
      kind,
      isCommand,
      role: optionRole(name, isCommand),
    };
  });
}

export const COMMANDS: CommandDefinition[] = COMMAND_NAMES.map((name) => ({
  name,
  group: commandGroup(name),
  primaryOption: name,
}));

export const ALL_OPTIONS: OptionDefinition[] = [
  ...defineOptions("flag", FLAG_OPTIONS),
  ...defineOptions("float", FLOAT_OPTIONS),
  ...defineOptions("string", STRING_OPTIONS),
  ...defineOptions("unsigned", UNSIGNED_OPTIONS),
].sort((a, b) => a.name.localeCompare(b.name));

export const NON_COMMAND_OPTIONS = ALL_OPTIONS.filter((option) => !option.isCommand);

export const CATALOG_COUNTS = {
  commands: COMMAND_NAMES.length,
  flags: FLAG_OPTIONS.length,
  floats: FLOAT_OPTIONS.length,
  strings: STRING_OPTIONS.length,
  unsigned: UNSIGNED_OPTIONS.length,
  totalOptions: ALL_OPTIONS.length,
} as const;

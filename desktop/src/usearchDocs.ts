import {
  ALL_OPTIONS,
  type CommandName,
  type OptionDefinition,
  type OptionKind,
} from "./usearchCatalog";
import type { OptionValue, OptionValues } from "./commandBuilder";

export type DocSourceStatus = "official" | "official-topic" | "source-code" | "inferred";

export interface DocSource {
  status: DocSourceStatus;
  label: string;
  url?: string;
  note?: string;
}

export interface CommandExample {
  title: string;
  description: string;
  primaryValue: string;
  options: OptionValues;
}

export interface CommandDoc {
  summary: string;
  whenToUse: string;
  inputs: string[];
  outputs: string[];
  commonOptions: string[];
  source: DocSource;
  examples: CommandExample[];
  notes?: string[];
}

export interface OptionDoc {
  summary: string;
  valueHint: string;
  exampleValue: OptionValue;
  exampleUsage: string;
  source: DocSource;
  notes?: string[];
}

const DOC_BASE_URL = "https://rcedgar.github.io/usearch12_documentation/";

function officialCommandSource(page: string, note?: string): DocSource {
  return { status: "official", label: "官方命令页", url: `${DOC_BASE_URL}${page}`, note };
}

function officialOptionSource(page: string, note?: string): DocSource {
  return { status: "official", label: "官方选项页", url: `${DOC_BASE_URL}${page}`, note };
}

function officialTopicSource(page: string, label: string, note?: string): DocSource {
  return { status: "official-topic", label, url: `${DOC_BASE_URL}${page}`, note };
}

function sourceCodeSource(path: string, note: string): DocSource {
  return { status: "source-code", label: "源码命令", note: `${path}: ${note}` };
}

function inferredSource(note = "官方手册没有独立条目；说明由参数名、类型和当前源码 catalog 推导，建议结合运行日志复核。"): DocSource {
  return { status: "inferred", label: "推断说明", note };
}

export function docSourceLabel(source: DocSource): string {
  return `来源：${source.label}`;
}

const outputFilesSource = officialTopicSource("output_files.html", "官方输出文件页");
const fastqParamsSource = officialTopicSource("fastq_params.html", "官方 FASTQ 参数页");
const mergeOptionsSource = officialTopicSource("merge_options.html", "官方合并参数页");
const acceptOptionsSource = officialTopicSource("accept_options.html", "官方命中筛选页");
const terminationOptionsSource = officialTopicSource("termination_options.html", "官方搜索停止页");
const alnHeuristicsSource = officialTopicSource("aln_heuristics.html", "官方比对启发式页");
const alnParamsSource = officialTopicSource("aln_params.html", "官方比对参数页");
const indexingOptionsSource = officialTopicSource("indexing_options.html", "官方索引参数页");
const maskingOptionsSource = officialTopicSource("masking_options.html", "官方 masking 页");
const multithreadingSource = officialTopicSource("multithreading.html", "官方多线程页");
const sizeAnnotationSource = officialTopicSource("size_annot.html", "官方 size 注释页");
const sintaxSource = officialTopicSource("sintax_algo.html", "官方 SINTAX 算法页");
const bitvecSource = officialTopicSource("bitvec.html", "官方 bitvec 页");

const commandPrimaryExamples: Partial<Record<CommandName, string>> = {
  version: "show",
  cluster_fast: "query.fasta",
  cluster_otus: "uniques.fa",
  cluster_smallmem: "query.fasta",
  cluster_mt: "query.fasta",
  closed_ref: "reads.fastq",
  fastq_filter: "reads.fastq",
  fastq_filter2: "SampleA_R1.fastq",
  fastq_join: "fwd.fastq",
  fastq_mergepairs: "SampleA_R1.fastq",
  fastx_orient: "reads.fa",
  fastx_uniques: "input.fasta",
  fastx_truncate: "reads.fastq",
  fastx_get_sample_names: "reads.fa",
  makeudb_usearch: "db.fasta",
  sintax_summary: "sintax.txt",
  uchime3_denovo: "denoised.fa",
  unoise3: "uniques.fa",
  usearch_global: "query.fasta",
  usearch_local: "query.fasta",
  sintax: "reads.fastq",
  otutab: "reads.fq",
  search_16s: "contigs.fa",
  udb2bitvec: "gg97.udb",
  test: "run",
};

export const COMMAND_DOCS: Record<CommandName, CommandDoc> = {
  version: {
    summary: "显示当前 USEARCH 引擎版本，确认桌面端调用的是预期的内置程序。",
    whenToUse: "安装、升级或排查运行环境时使用。",
    inputs: ["无需生物序列输入；主输入通常填写 show 即可。"],
    outputs: ["在运行日志中输出版本号。"],
    commonOptions: ["quiet"],
    source: sourceCodeSource("src/myutils.cpp", "实现了 cmd_version；官方 v12 手册没有独立 version 命令页。"),
    examples: [
      {
        title: "查看版本",
        description: "输出内置 USEARCH 的版本信息。",
        primaryValue: "show",
        options: {},
      },
    ],
  },
  cluster_fast: {
    summary: "使用 UCLUST 风格算法按相似度快速聚类 FASTA/FASTQ 序列，输入顺序会影响结果。",
    whenToUse: "需要以较高速度把序列聚成代表序列和 UC 聚类表，并且能够接受按输入顺序选择 centroid 时使用。",
    inputs: ["FASTA 或 FASTQ 查询序列。"],
    outputs: ["centroid FASTA、UC 聚类表、按聚类拆分的输出。"],
    commonOptions: ["id", "centroids", "uc", "sizein", "sizeout"],
    source: officialCommandSource("cmd_cluster_fast.html"),
    examples: [
      {
        title: "90% identity 聚类",
        description: "官方示例：从 query.fasta 生成 nr.fasta 和 clusters.uc。",
        primaryValue: "query.fasta",
        options: { id: "0.9", centroids: "nr.fasta", uc: "clusters.uc" },
      },
    ],
  },
  cluster_otus: {
    summary: "执行 UPARSE-OTU 97% OTU 聚类，生成 OTU 代表序列。",
    whenToUse: "需要复现传统 OTU 工作流，且输入已经过去冗余并带有 size 丰度注释时使用。",
    inputs: ["去冗余后的 FASTA 序列，通常带 size=nnn; 注释。"],
    outputs: ["OTU FASTA、UPARSE 过程报告。"],
    commonOptions: ["otus", "uparseout", "relabel", "minsize"],
    source: officialCommandSource("cmd_cluster_otus.html"),
    examples: [
      {
        title: "生成 OTU 序列",
        description: "官方示例：从 uniques.fa 生成 otus.fa，并输出 UPARSE 过程表。",
        primaryValue: "uniques.fa",
        options: { otus: "otus.fa", uparseout: "uparse.txt", relabel: "Otu" },
      },
    ],
    notes: ["官方手册提示：对多数用途，97% OTU 聚类已不再是首选方法。"],
  },
  cluster_smallmem: {
    summary: "使用较低内存占用的 UCLUST 风格聚类流程；排序责任更多交给输入数据。",
    whenToUse: "输入较大、机器内存有限，且你能控制输入排序方式时使用。",
    inputs: ["FASTA 或 FASTQ 查询序列，通常按长度或丰度预排序。"],
    outputs: ["centroid FASTA、UC 聚类表。"],
    commonOptions: ["id", "centroids", "uc", "sortedby"],
    source: officialCommandSource("cmd_cluster_smallmem.html"),
    examples: [
      {
        title: "低内存聚类",
        description: "官方示例：以 90% identity 聚类并输出代表序列和 UC 表。",
        primaryValue: "query.fasta",
        options: { id: "0.9", centroids: "nr.fasta", uc: "clusters.uc" },
      },
    ],
  },
  cluster_mt: {
    summary: "多线程 UCLUST 风格聚类命令，可通过排序策略和线程数控制吞吐。",
    whenToUse: "数据量较大、希望利用多核 CPU，同时需要 cluster_fast 类似的聚类输出时使用。",
    inputs: ["FASTA 或 FASTQ 查询序列。"],
    outputs: ["centroid FASTA、UC 聚类表。"],
    commonOptions: ["id", "centroids", "uc", "sort", "threads"],
    source: officialCommandSource(
      "cmd_cluster_mt.html",
      "官方页面的示例命令名疑似沿用了 cluster_fast；本应用示例按当前命令 cluster_mt 改写。",
    ),
    examples: [
      {
        title: "多线程聚类",
        description: "按官方 cluster_mt 参数语义改写：90% identity，输出代表序列和 UC 表。",
        primaryValue: "query.fasta",
        options: { id: "0.9", centroids: "nr.fasta", uc: "clusters.uc", sort: "length", threads: "8" },
      },
    ],
  },
  closed_ref: {
    summary: "执行 closed-reference OTU 分配：把 reads 映射到参考 OTU，只统计参考库中命中的单元。",
    whenToUse: "需要兼容 closed-reference OTU 表流程，或把 reads 强制归入已有参考 OTU 集时使用。",
    inputs: ["查询 reads；参考库通过 -db 提供。"],
    outputs: ["OTU table、逐 read 映射表、命中/未命中序列。"],
    commonOptions: ["db", "otutabout", "strand", "tabbedout", "matched", "notmatched"],
    source: officialCommandSource("cmd_closed_ref.html"),
    examples: [
      {
        title: "参考库 OTU 分配",
        description: "官方示例：把 reads.fastq 映射到 gg97.fa，生成 OTU table 和 closed.txt 明细。",
        primaryValue: "reads.fastq",
        options: { db: "gg97.fa", otutabout: "otutab.txt", strand: "plus", tabbedout: "closed.txt" },
      },
    ],
    notes: ["官方作者在该命令页中明确不推荐 closed/open-reference OTU assignment；保留此入口主要用于兼容既有流程。"],
  },
  fastq_filter: {
    summary: "执行 FASTQ 质量过滤，并可在同一步转换为 FASTA。",
    whenToUse: "原始 reads 进入去冗余、合并、聚类或分类前，需要按 expected errors、长度或质量值过滤时使用。",
    inputs: ["FASTQ reads。"],
    outputs: ["过滤后的 FASTQ 或 FASTA；也可输出被丢弃 reads 和 expected-error 表。"],
    commonOptions: ["fastq_ascii", "fastq_trunclen", "fastq_maxee", "fastq_minlen", "fastq_truncqual", "fastaout", "fastqout"],
    source: officialCommandSource("cmd_fastq_filter.html"),
    examples: [
      {
        title: "FASTQ 转 FASTA",
        description: "官方示例：指定 ASCII 偏移并输出 FASTA。",
        primaryValue: "reads.fastq",
        options: { fastaout: "reads.fasta", fastq_ascii: "64" },
      },
      {
        title: "截断后按 maxEE 过滤",
        description: "官方示例：截断到 150bp，并保留 expected errors 不超过 0.5 的 reads。",
        primaryValue: "reads.fastq",
        options: { fastq_trunclen: "150", fastq_maxee: "0.5", fastaout: "reads.fasta" },
      },
    ],
  },
  fastq_filter2: {
    summary: "源码中的 paired FASTQ 过滤入口：同时读取 R1/R2，按 maxEE 过滤并成对输出。",
    whenToUse: "需要保证双端 reads 成对保留/丢弃，并分别输出两个 FASTQ 文件时使用。",
    inputs: ["R1 FASTQ；R2 FASTQ 通过 -reverse 提供。"],
    outputs: ["过滤后的 R1 FASTQ 和 R2 FASTQ；R2 输出路径由 -output2 指定。"],
    commonOptions: ["reverse", "fastq_maxee", "fastqout", "output2", "threads"],
    source: sourceCodeSource("src/fastqfilter2.cpp", "实现了 cmd_fastq_filter2；官方 v12 手册没有独立 fastq_filter2 命令页。"),
    examples: [
      {
        title: "成对过滤 R1/R2",
        description: "按源码行为：R1 从 -fastqout 输出，R2 从 -output2 输出。",
        primaryValue: "SampleA_R1.fastq",
        options: { reverse: "SampleA_R2.fastq", fastq_maxee: "1.0", fastqout: "filtered_R1.fastq", output2: "filtered_R2.fastq" },
      },
    ],
  },
  fastq_join: {
    summary: "把 forward read 与 reverse-complement 后的 reverse read 连接，中间可插入 padding。",
    whenToUse: "需要简单连接双端 reads，而不是基于重叠区生成 consensus 时使用。",
    inputs: ["forward FASTQ；reverse FASTQ 通过 -reverse 提供。"],
    outputs: ["连接后的 FASTA 或 FASTQ。"],
    commonOptions: ["reverse", "fastaout", "fastqout", "join_padgap", "join_padgapq"],
    source: officialCommandSource("cmd_fastq_join.html"),
    examples: [
      {
        title: "连接双端 reads",
        description: "官方示例：连接 fwd.fastq 与 rev.fastq，输出 join.fa。",
        primaryValue: "fwd.fastq",
        options: { reverse: "rev.fastq", fastaout: "join.fa" },
      },
    ],
  },
  fastq_mergepairs: {
    summary: "根据双端 reads 的重叠区生成 consensus 序列和质量值。",
    whenToUse: "扩增子 paired-end reads 存在重叠区，需要合并成单条 amplicon 序列时使用。",
    inputs: ["R1 FASTQ；R2 FASTQ 通过 -reverse 提供，或由文件名规则自动推断。"],
    outputs: ["合并成功 reads、未合并 reads、overlap 区域、合并报告。"],
    commonOptions: ["reverse", "fastqout", "fastq_minovlen", "fastq_maxdiffs", "fastq_pctid", "sample", "relabel"],
    source: officialCommandSource("cmd_fastq_mergepairs.html"),
    examples: [
      {
        title: "合并双端 reads",
        description: "官方示例：显式指定 R2 文件并输出 merged.fq。",
        primaryValue: "SampleA_R1.fastq",
        options: { reverse: "SampleA_R2.fastq", fastqout: "merged.fq" },
      },
    ],
  },
  fastx_orient: {
    summary: "根据参考数据库中的 k-mer 信号判断序列方向，并把反向序列转成正向输出。",
    whenToUse: "输入 FASTA/FASTQ 可能混有正向和反向互补序列，需要按参考库统一方向时使用。",
    inputs: ["待定向序列；参考 UDB/FASTA 通过 -db 提供。"],
    outputs: ["定向后的 FASTA/FASTQ、未判定序列、tabbed 方向报告。"],
    commonOptions: ["db", "fastaout", "fastqout", "notmatched", "tabbedout", "orient_wordx", "orient_strandx", "threads"],
    source: sourceCodeSource("src/orient.cpp", "实现了 cmd_fastx_orient；官方 v12 手册没有独立 fastx_orient 命令页。"),
    examples: [
      {
        title: "按参考库统一方向",
        description: "把 reads.fa 按 ref.udb 判断方向，输出 oriented.fa 和方向报告。",
        primaryValue: "reads.fa",
        options: { db: "ref.udb", fastaout: "oriented.fa", tabbedout: "orient.tsv" },
      },
    ],
  },
  fastx_uniques: {
    summary: "对 FASTA/FASTQ 做完全一致序列去冗余，并统计 unique 序列丰度。",
    whenToUse: "扩增子 reads 进入 UNOISE、OTU 聚类或数据库搜索前，通常先做去冗余。",
    inputs: ["FASTA 或 FASTQ reads；序列需要全长完全一致才会合并。"],
    outputs: ["unique 序列 FASTA/FASTQ、UC 表、tabbed 明细。"],
    commonOptions: ["fastaout", "fastqout", "sizeout", "relabel", "minuniquesize", "topn", "strand"],
    source: officialCommandSource("cmd_fastx_uniques.html"),
    examples: [
      {
        title: "生成 unique 序列",
        description: "官方示例：输出 uniques.fasta，并写入 size 注释、重新编号。",
        primaryValue: "input.fasta",
        options: { fastaout: "uniques.fasta", sizeout: true, relabel: "Uniq" },
      },
    ],
  },
  fastx_truncate: {
    summary: "截断或 padding FASTA/FASTQ 序列，可追加标签后缀标识截断版本。",
    whenToUse: "需要统一 read 长度、比较不同截断长度，或按 motif/左右端位置切分时使用。",
    inputs: ["FASTA 或 FASTQ reads。"],
    outputs: ["截断后的 FASTA 或 FASTQ。"],
    commonOptions: ["trunclen", "padlen", "label_suffix", "stripleft", "stripright", "fastaout", "fastqout"],
    source: officialCommandSource("cmd_fastx_truncate.html"),
    examples: [
      {
        title: "截断到 200bp",
        description: "官方示例：截断 reads.fastq 到 200bp，标签追加 _200，输出 FASTA。",
        primaryValue: "reads.fastq",
        options: { trunclen: "200", label_suffix: "_200", fastaout: "reads_200.fa" },
      },
    ],
  },
  fastx_get_sample_names: {
    summary: "从 FASTA/FASTQ 标签中提取样本名列表。",
    whenToUse: "需要快速检查 pooled reads 的样本标签是否可被 USEARCH 正确识别时使用。",
    inputs: ["带样本名标签的 FASTA 或 FASTQ。"],
    outputs: ["每行一个样本名的文本文件。"],
    commonOptions: ["output", "sample_delim"],
    source: officialCommandSource("cmd_fastx_get_sample_names.html"),
    examples: [
      {
        title: "导出样本名",
        description: "官方示例：从 reads.fa 提取样本名到 samples.txt。",
        primaryValue: "reads.fa",
        options: { output: "samples.txt" },
      },
    ],
  },
  makeudb_usearch: {
    summary: "从 FASTA 构建 USEARCH UDB 数据库，供搜索、分类或方向判定等命令使用。",
    whenToUse: "已有参考序列，需要生成可被 USEARCH 快速检索的 UDB 文件时使用。",
    inputs: ["参考 FASTA 序列。"],
    outputs: ["UDB 数据库文件。"],
    commonOptions: ["output", "wordlength", "dbmask", "threads"],
    source: officialCommandSource("cmd_makeudb_usearch.html"),
    examples: [
      {
        title: "构建 UDB 数据库",
        description: "官方示例：从 db.fasta 生成 db.udb。",
        primaryValue: "db.fasta",
        options: { output: "db.udb" },
      },
    ],
    notes: ["官方页面另有 -dbstep 示例，但当前源码 catalog 未暴露 dbstep，因此这里不放入可套用示例。"],
  },
  sintax_summary: {
    summary: "把 SINTAX 逐序列分类结果汇总成指定分类层级的丰度表。",
    whenToUse: "已经运行 sintax，并且有 OTU table，需要按门、属等层级生成汇总表时使用。",
    inputs: ["sintax tabbedout 结果；OTU table 通过 -otutabin 提供。"],
    outputs: ["指定 rank 的分类汇总文本。"],
    commonOptions: ["otutabin", "output", "rank"],
    source: officialCommandSource("cmd_sintax_summary.html"),
    examples: [
      {
        title: "汇总到 phylum",
        description: "官方示例：结合 sintax.txt 和 otutab.txt，按 rank p 输出门水平汇总。",
        primaryValue: "sintax.txt",
        options: { otutabin: "otutab.txt", output: "phylum_summary.txt", rank: "p" },
      },
    ],
  },
  uchime3_denovo: {
    summary: "使用 UCHIME3 无参考方式检测 denoised amplicon 序列中的嵌合体。",
    whenToUse: "UNOISE/denoise 后的扩增子代表序列需要分离 chimeras 与 non-chimeras 时使用。",
    inputs: ["带 size=nnn; 丰度注释的 denoised FASTA。"],
    outputs: ["嵌合体 FASTA、非嵌合体 FASTA、UCHIME 明细表。"],
    commonOptions: ["uchimeout", "chimeras", "nonchimeras", "abskew", "mindiv"],
    source: officialCommandSource("cmd_uchime3_denovo.html"),
    examples: [
      {
        title: "检测嵌合体",
        description: "官方示例：输出 out.txt、ch.fa 和 nonch.fa。",
        primaryValue: "denoised.fa",
        options: { uchimeout: "out.txt", chimeras: "ch.fa", nonchimeras: "nonch.fa" },
      },
    ],
  },
  unoise3: {
    summary: "使用 UNOISE 算法对扩增子 unique reads 降噪，生成 ZOTU/ASV 风格代表序列。",
    whenToUse: "质量过滤和去冗余之后，希望去除测序错误并获得更高分辨率代表序列时使用。",
    inputs: ["质量过滤后的 unique FASTA，标签中应包含 size=nnn; 注释。"],
    outputs: ["ZOTU FASTA、UNOISE 过程表。"],
    commonOptions: ["zotus", "tabbedout", "unoise_alpha", "minsize"],
    source: officialCommandSource("cmd_unoise3.html"),
    examples: [
      {
        title: "生成 ZOTUs",
        description: "官方示例：从 uniques.fa 生成 zotus.fa，并输出 unoise3.txt。",
        primaryValue: "uniques.fa",
        options: { zotus: "zotus.fa", tabbedout: "unoise3.txt" },
      },
    ],
  },
  usearch_global: {
    summary: "执行全局比对搜索，按整条 query 与 target 的 identity 阈值寻找高相似命中。",
    whenToUse: "查询序列和参考序列长度相近，需要按全局 identity 找一个或少量高相似命中时使用。",
    inputs: ["查询 FASTA/FASTQ；参考数据库或 FASTA 通过 -db 提供。"],
    outputs: ["alignment、BLAST6、UC、自定义 userout、匹配/未匹配序列。"],
    commonOptions: ["db", "id", "alnout", "blast6out", "strand", "maxaccepts", "maxrejects"],
    source: officialCommandSource("cmd_usearch_global.html"),
    examples: [
      {
        title: "全局搜索蛋白库",
        description: "官方示例：80% identity 搜索 proteins.udb，并输出 alignment。",
        primaryValue: "query.fasta",
        options: { db: "proteins.udb", id: "0.8", alnout: "hits.aln" },
      },
      {
        title: "全局搜索 ESTs",
        description: "官方示例：90% identity 搜索 ESTs.fasta，输出 BLAST6 表。",
        primaryValue: "reads.fastq",
        options: { db: "ESTs.fasta", id: "0.9", blast6out: "hits.b6", strand: "plus", maxaccepts: "8", maxrejects: "256" },
      },
    ],
  },
  usearch_local: {
    summary: "执行局部比对搜索，以局部高相似片段或 e-value 找数据库命中。",
    whenToUse: "query 只覆盖 target 的一部分，或需要按 e-value 控制局部命中显著性时使用。",
    inputs: ["查询 FASTA/FASTQ；参考数据库或 FASTA 通过 -db 提供。"],
    outputs: ["alignment、BLAST6、自定义 userout、命中序列。"],
    commonOptions: ["db", "id", "evalue", "alnout", "userout", "userfields", "query_cov", "target_cov"],
    source: officialCommandSource("cmd_usearch_local.html"),
    examples: [
      {
        title: "局部搜索蛋白库",
        description: "官方示例：80% identity 搜索 proteins.udb，并输出 alignment。",
        primaryValue: "query.fasta",
        options: { db: "proteins.udb", id: "0.8", alnout: "results.aln" },
      },
      {
        title: "按 e-value 输出自定义表",
        description: "官方示例按当前 catalog 的 userfields 参数名适配。",
        primaryValue: "query.fasta",
        options: { db: "ESTs.fasta", id: "0.9", evalue: "1e-6", userout: "hits.txt", userfields: "query+target+evalue+id" },
      },
    ],
  },
  sintax: {
    summary: "使用 SINTAX 算法对 query 序列进行分类预测，并输出各层级置信度。",
    whenToUse: "需要给 reads、OTUs 或 ZOTUs 分配 taxonomy，且已有 SINTAX 格式训练数据库时使用。",
    inputs: ["查询 FASTA/FASTQ；SINTAX 数据库通过 -db 提供。"],
    outputs: ["逐序列 taxonomy 预测表。"],
    commonOptions: ["db", "tabbedout", "strand", "sintax_cutoff", "randseed"],
    source: officialCommandSource("cmd_sintax.html"),
    examples: [
      {
        title: "SINTAX 分类",
        description: "官方示例：使用 16s.udb 分类 reads.fastq，输出 reads.sintax。",
        primaryValue: "reads.fastq",
        options: { db: "16s.udb", tabbedout: "reads.sintax", strand: "both", sintax_cutoff: "0.8" },
      },
    ],
  },
  otutab: {
    summary: "把 reads 映射到 OTU/ZOTU 代表序列，生成样本丰度表。",
    whenToUse: "已有 OTU/ZOTU 代表序列，需要从 reads 计算样本 x OTU 丰度矩阵时使用。",
    inputs: ["reads FASTQ/FASTA；OTU/ZOTU 参考通过 -otus 提供。"],
    outputs: ["OTU table、BIOM、read-to-OTU map、未匹配 reads、带 size 的 OTU 序列。"],
    commonOptions: ["otus", "otutabout", "biomout", "mapout", "notmatched", "dbmatched", "sizeout"],
    source: officialCommandSource("cmd_otutab.html"),
    examples: [
      {
        title: "生成 OTU table",
        description: "官方示例：输出 OTU table、BIOM、mapping 和未匹配 reads。",
        primaryValue: "reads.fq",
        options: { otus: "otus.udb", otutabout: "otutab.txt", biomout: "otutab.json", mapout: "map.txt", notmatched: "unmapped.fa", dbmatched: "otus_with_sizes.fa", sizeout: true },
      },
    ],
  },
  search_16s: {
    summary: "使用 bitvec 数据库在长序列中搜索 16S 基因片段。",
    whenToUse: "需要从 contigs、chromosome 等长序列中定位并导出 16S 序列时使用。",
    inputs: ["长序列 FASTA；bitvec 参考库通过 -bitvec 提供。"],
    outputs: ["命中的 16S FASTA、tabbed 结果表。"],
    commonOptions: ["bitvec", "fastaout", "tabbedout"],
    source: officialCommandSource("cmd_search_16s.html"),
    examples: [
      {
        title: "搜索 16S",
        description: "官方示例：使用 gg97.bitvec 从 contigs.fa 导出 16s.fa 和 results.txt。",
        primaryValue: "contigs.fa",
        options: { bitvec: "gg97.bitvec", fastaout: "16s.fa", tabbedout: "results.txt" },
      },
    ],
  },
  udb2bitvec: {
    summary: "把 UDB 数据库转换为 search_16s 使用的 bitvec 数据库。",
    whenToUse: "准备运行 search_16s，且手头已有 UDB 参考库时使用。",
    inputs: ["UDB 数据库文件。"],
    outputs: ["bitvec 数据库文件。"],
    commonOptions: ["bitvec"],
    source: officialCommandSource("cmd_udb2bitvec.html"),
    examples: [
      {
        title: "转换 bitvec",
        description: "从 gg97.udb 生成 gg97.bitvec，供 search_16s 使用。",
        primaryValue: "gg97.udb",
        options: { bitvec: "gg97.bitvec" },
      },
    ],
  },
  test: {
    summary: "运行源码中的内部 xdrop alignment 诊断入口，主要面向开发排查。",
    whenToUse: "验证当前二进制是否能进入内部测试路径；不建议用于常规数据处理。",
    inputs: ["通常填写 run。"],
    outputs: ["运行日志中的内部 alignment 测试输出。"],
    commonOptions: ["log", "quiet"],
    source: sourceCodeSource("src/xdropalignmem.cpp", "实现了 cmd_test；官方 v12 手册没有独立 test 命令页。"),
    examples: [
      {
        title: "运行内部测试入口",
        description: "执行 test run，查看引擎是否可启动测试路径。",
        primaryValue: "run",
        options: {},
      },
    ],
    notes: ["test 的行为可能随源码变动，不应作为稳定业务功能依赖。"],
  },
};

const exactOptionDocs: Record<string, Partial<OptionDoc>> = {
  db: { summary: "指定参考数据库或参考序列文件，常用于搜索、分类、定向和映射。", valueHint: "参考库路径", exampleValue: "reference.udb", source: officialTopicSource("udb_files.html", "官方 UDB 文件页") },
  dbotus: { summary: "指定 OTU 数据库输入；部分 OTU/UPARSE 流程会使用。", valueHint: "OTU 数据库路径", exampleValue: "otus.udb", source: inferredSource() },
  input: { summary: "指定通用输入文件路径。", valueHint: "输入文件路径", exampleValue: "input.fa", source: inferredSource() },
  reverse: { summary: "指定 paired-end 的反向 reads 文件。", valueHint: "R2 FASTQ 路径", exampleValue: "R2.fastq", source: mergeOptionsSource },
  output: { summary: "指定通用输出文件路径。", valueHint: "输出文件路径", exampleValue: "output.txt", source: outputFilesSource },
  output2: { summary: "指定第二个输出文件；fastq_filter2 源码中用于 R2 输出。", valueHint: "第二输出文件路径", exampleValue: "filtered_R2.fastq", source: sourceCodeSource("src/fastqfilter2.cpp", "fastq_filter2 在写 -fastqout 时要求 -output2。") },
  fastaout: { summary: "输出 FASTA 格式结果。", valueHint: "FASTA 输出路径", exampleValue: "output.fa", source: outputFilesSource },
  fastqout: { summary: "输出 FASTQ 格式结果。", valueHint: "FASTQ 输出路径", exampleValue: "output.fastq", source: outputFilesSource },
  blast6out: { summary: "输出 BLAST tabular 6 列或兼容格式的命中表。", valueHint: "BLAST6 输出路径", exampleValue: "hits.b6", source: outputFilesSource },
  userout: { summary: "按 userfields 指定字段输出自定义命中表。", valueHint: "自定义表路径", exampleValue: "hits.tsv", source: outputFilesSource },
  userfields: { summary: "定义 userout 输出字段，例如 query、target、id、alnlen 等。", valueHint: "字段列表", exampleValue: "query+target+id+alnlen", source: outputFilesSource },
  uc: { summary: "输出 UC 聚类/搜索结果表。", valueHint: "UC 输出路径", exampleValue: "results.uc", source: officialOptionSource("opt_uc.html") },
  alnout: { summary: "输出可读的序列比对文本。", valueHint: "alignment 输出路径", exampleValue: "alignments.txt", source: outputFilesSource },
  tabbedout: { summary: "输出制表符分隔的结果表；具体列随命令不同而变化。", valueHint: "TSV 输出路径", exampleValue: "results.tsv", source: outputFilesSource },
  otutabout: { summary: "输出 OTU/ZOTU 样本丰度表。", valueHint: "OTU table 路径", exampleValue: "otutab.txt", source: officialTopicSource("otu_table.html", "官方 OTU table 页") },
  biomout: { summary: "输出 BIOM 格式丰度表。", valueHint: "BIOM 输出路径", exampleValue: "otutab.json", source: officialTopicSource("otutab_output.html", "官方 OTU table 输出页") },
  mapout: { summary: "输出 reads 到 OTU/参考序列的映射关系。", valueHint: "映射表路径", exampleValue: "map.txt", source: officialCommandSource("cmd_otutab.html") },
  centroids: { summary: "输出每个聚类的代表序列。", valueHint: "centroid FASTA 路径", exampleValue: "centroids.fa", source: officialOptionSource("opt_centroids.html") },
  clusters: { summary: "输出每个 cluster 的成员序列文件，通常使用路径或文件名前缀。", valueHint: "聚类输出前缀或目录", exampleValue: "clusters/", source: officialOptionSource("opt_clusters.html") },
  otus: { summary: "输出 OTU 代表序列 FASTA，或在 otutab 中指定 OTU/ZOTU 参考库。", valueHint: "OTU FASTA/UDB 路径", exampleValue: "otus.fa", source: officialOptionSource("opt_otus.html") },
  zotus: { summary: "输出 ZOTU/ASV 风格代表序列 FASTA。", valueHint: "ZOTU FASTA 路径", exampleValue: "zotus.fa", source: officialCommandSource("cmd_unoise3.html") },
  chimeras: { summary: "输出判定为嵌合体的序列。", valueHint: "嵌合体 FASTA 路径", exampleValue: "chimeras.fa", source: officialCommandSource("cmd_uchime3_denovo.html") },
  nonchimeras: { summary: "输出判定为非嵌合体的序列。", valueHint: "非嵌合体 FASTA 路径", exampleValue: "nonchimeras.fa", source: officialCommandSource("cmd_uchime3_denovo.html") },
  uchimeout: { summary: "输出 UCHIME/嵌合体检测明细表。", valueHint: "UCHIME 报告路径", exampleValue: "uchime.tsv", source: officialCommandSource("cmd_uchime3_denovo.html") },
  uparseout: { summary: "输出 UPARSE/OTU 聚类过程明细表。", valueHint: "UPARSE 报告路径", exampleValue: "uparse.txt", source: officialOptionSource("opt_uparseout.html") },
  dbmatched: { summary: "输出数据库中被命中的参考序列。", valueHint: "FASTA 输出路径", exampleValue: "dbmatched.fa", source: outputFilesSource },
  dbnotmatched: { summary: "输出数据库中未被命中的参考序列。", valueHint: "FASTA 输出路径", exampleValue: "dbnotmatched.fa", source: outputFilesSource },
  matched: { summary: "输出命中的查询序列。", valueHint: "FASTA 输出路径", exampleValue: "matched.fa", source: outputFilesSource },
  notmatched: { summary: "输出未命中的查询序列。", valueHint: "FASTA/FASTQ 输出路径", exampleValue: "notmatched.fa", source: outputFilesSource },
  matchedfq: { summary: "输出命中的查询 reads，保留 FASTQ 格式。", valueHint: "FASTQ 输出路径", exampleValue: "matched.fastq", source: outputFilesSource },
  notmatchedfq: { summary: "输出未命中的查询 reads，保留 FASTQ 格式。", valueHint: "FASTQ 输出路径", exampleValue: "notmatched.fastq", source: outputFilesSource },
  log: { summary: "把运行日志写入指定文件。", valueHint: "日志文件路径", exampleValue: "run.log", source: inferredSource() },
  id: { summary: "设置最小序列 identity 阈值；官方示例常用 0.8、0.9、0.97。", valueHint: "0 到 1 之间的小数", exampleValue: "0.97", source: officialOptionSource("opt_id.html") },
  evalue: { summary: "设置局部搜索的最大 e-value 阈值。", valueHint: "科学计数法或小数", exampleValue: "1e-5", source: officialOptionSource("opt_evalue.html") },
  query_cov: { summary: "设置查询序列最小覆盖度，用于筛选命中。", valueHint: "0 到 1 之间的小数", exampleValue: "0.8", source: acceptOptionsSource },
  target_cov: { summary: "设置目标序列最小覆盖度，用于筛选命中。", valueHint: "0 到 1 之间的小数", exampleValue: "0.8", source: acceptOptionsSource },
  max_query_cov: { summary: "设置查询序列最大覆盖度过滤条件。", valueHint: "0 到 1 之间的小数", exampleValue: "1.0", source: acceptOptionsSource },
  max_target_cov: { summary: "设置目标序列最大覆盖度过滤条件。", valueHint: "0 到 1 之间的小数", exampleValue: "1.0", source: acceptOptionsSource },
  threads: { summary: "设置并行线程数。", valueHint: "正整数", exampleValue: "8", source: multithreadingSource },
  strand: { summary: "指定搜索方向，例如 plus 只搜正向，both 同时搜索正向和反向互补。", valueHint: "plus 或 both", exampleValue: "both", source: officialOptionSource("opt_strand.html") },
  sizein: { summary: "读取输入序列标签中的 size=nnn; 丰度注释。", valueHint: "开关", exampleValue: true, source: officialOptionSource("opt_sizein.html") },
  sizeout: { summary: "在输出序列标签中写入 size=nnn; 丰度注释。", valueHint: "开关", exampleValue: true, source: officialOptionSource("opt_sizeout.html") },
  relabel: { summary: "为输出序列重新编号或添加标签前缀。", valueHint: "标签前缀", exampleValue: "Seq", source: officialOptionSource("opt_relabel.html") },
  sample: { summary: "指定样本名；常用于合并 reads 后给标签写入样本信息。", valueHint: "样本名", exampleValue: "SampleA", source: mergeOptionsSource },
  sample_delim: { summary: "指定从标签中切分样本名的分隔符。", valueHint: "分隔符", exampleValue: ".", source: officialTopicSource("upp_labels_sample.html", "官方样本标签页") },
  rank: { summary: "指定 sintax_summary 汇总层级；官方示例使用单字母代码，例如 p 表示 phylum。", valueHint: "分类层级代码", exampleValue: "p", source: officialCommandSource("cmd_sintax_summary.html") },
  sort: { summary: "指定 cluster_mt 的输入排序策略，例如 length、size 或 other。", valueHint: "排序策略", exampleValue: "length", source: officialOptionSource("opt_sort.html") },
  sortedby: { summary: "告诉 cluster_smallmem 输入已经按何种规则排序。", valueHint: "排序说明", exampleValue: "length", source: officialOptionSource("opt_sortedby.html") },
  sintax_cutoff: { summary: "设置 SINTAX 分类置信度阈值。", valueHint: "0 到 1 之间的小数", exampleValue: "0.8", source: sintaxSource },
  bitvec: { summary: "指定 bitvec 数据库输入或输出，常用于 search_16s/udb2bitvec。", valueHint: "bitvec 路径", exampleValue: "gg97.bitvec", source: bitvecSource },
  fastq_maxee: { summary: "设置 FASTQ read 允许的最大 expected errors。", valueHint: "错误数阈值", exampleValue: "1.0", source: fastqParamsSource },
  fastq_maxee_rate: { summary: "按 read 长度归一化设置最大 expected error rate。", valueHint: "错误率阈值", exampleValue: "0.01", source: fastqParamsSource },
  fastq_minlen: { summary: "过滤短于该长度的 reads。", valueHint: "碱基数", exampleValue: "200", source: fastqParamsSource },
  fastq_trunclen: { summary: "将 FASTQ reads 截断到固定长度。", valueHint: "碱基数", exampleValue: "250", source: fastqParamsSource },
  fastq_truncqual: { summary: "在质量值低于阈值的位置截断 read。", valueHint: "质量阈值", exampleValue: "20", source: fastqParamsSource },
  fastq_ascii: { summary: "指定 FASTQ 质量值 ASCII 偏移，例如旧 Illumina 数据可能使用 64。", valueHint: "33 或 64", exampleValue: "33", source: fastqParamsSource },
  fastq_qmin: { summary: "指定 FASTQ 质量值最小允许值。", valueHint: "质量值", exampleValue: "0", source: fastqParamsSource },
  fastq_qmax: { summary: "指定 FASTQ 质量值最大允许值。", valueHint: "质量值", exampleValue: "41", source: fastqParamsSource },
  fastq_qmaxout: { summary: "限制输出 FASTQ 质量值上限。", valueHint: "质量值", exampleValue: "41", source: fastqParamsSource },
  fastq_minovlen: { summary: "设置 paired-end 合并所需的最小重叠长度。", valueHint: "碱基数", exampleValue: "16", source: mergeOptionsSource },
  fastq_maxdiffs: { summary: "设置 paired-end 重叠区允许的最大差异数。", valueHint: "差异数", exampleValue: "5", source: mergeOptionsSource },
  fastq_pctid: { summary: "设置 paired-end overlap 的最小百分比 identity。", valueHint: "百分比", exampleValue: "90", source: mergeOptionsSource },
  fastq_minmergelen: { summary: "设置合并后序列的最小长度。", valueHint: "碱基数", exampleValue: "240", source: mergeOptionsSource },
  fastq_maxmergelen: { summary: "设置合并后序列的最大长度。", valueHint: "碱基数", exampleValue: "260", source: mergeOptionsSource },
  fastq_maxns: { summary: "过滤 N 碱基数量超过阈值的 reads。", valueHint: "N 的最大数量", exampleValue: "0", source: fastqParamsSource },
  minsize: { summary: "设置输入序列的最小丰度。", valueHint: "最小 size", exampleValue: "2", source: sizeAnnotationSource },
  minuniquesize: { summary: "fastx_uniques 输出时保留的最小 unique 丰度。", valueHint: "最小 unique size", exampleValue: "2", source: officialCommandSource("cmd_fastx_uniques.html") },
  unoise_alpha: { summary: "设置 UNOISE 降噪模型的 alpha 参数。", valueHint: "正数", exampleValue: "2.0", source: officialCommandSource("cmd_unoise3.html") },
  abskew: { summary: "设置 UCHIME3 嵌合体检测中的丰度偏斜阈值；官方默认值为 16。", valueHint: "正数", exampleValue: "16.0", source: officialCommandSource("cmd_uchime3_denovo.html") },
  mindiv: { summary: "设置嵌合体检测的最小 divergence 阈值。", valueHint: "小数", exampleValue: "0.8", source: officialCommandSource("cmd_uchime3_denovo.html") },
  wordlength: { summary: "设置 k-mer/word 长度，影响索引、搜索灵敏度和速度。", valueHint: "正整数", exampleValue: "8", source: indexingOptionsSource },
  alpha: { summary: "指定序列数据库索引使用的字母表。", valueHint: "字母表名称", exampleValue: "nt", source: indexingOptionsSource },
  slots: { summary: "设置索引哈希槽数量相关参数。", valueHint: "正整数", exampleValue: "1000000", source: indexingOptionsSource },
  quiet: { summary: "减少标准输出中的常规运行信息。", valueHint: "开关", exampleValue: true, source: inferredSource() },
};

const acceptOptionNames = new Set([
  "maxaccepts",
  "maxdiffs",
  "maxgaps",
  "maxhits",
  "maxid",
  "maxqt",
  "maxsl",
  "mincols",
  "minqt",
  "minsl",
  "query_cov",
  "target_cov",
  "self",
  "selfid",
  "top_hit_only",
  "top_hits_only",
]);

const terminationOptionNames = new Set(["maxrejects", "termid", "termidd"]);
const alnHeuristicNames = new Set(["band", "hspw", "minhsp", "xdrop_g", "xdrop_nw", "xdrop_u"]);
const alnParamNames = new Set(["lext", "lopen", "match", "mismatch", "matrix"]);
const indexingOptionNames = new Set(["alpha", "slots", "wordlength"]);
const maskingOptionNames = new Set(["dbmask", "hardmask"]);
const mergeOptionNames = new Set([
  "fastq_eeout",
  "fastq_maxdiffs",
  "fastq_maxmergelen",
  "fastq_minmergelen",
  "fastq_minovlen",
  "fastq_minqual",
  "fastq_nostagger",
  "fastq_pctid",
  "fastq_trunctail",
  "fastaout_notmerged_fwd",
  "fastaout_notmerged_rev",
  "fastqout_notmerged_fwd",
  "fastqout_notmerged_rev",
  "interleaved",
  "join_padgap",
  "join_padgapq",
  "label_suffix",
  "report",
  "reverse",
  "sample",
]);

function displayOptionName(name: string): string {
  return name.replace(/_/g, " ");
}

function kindHint(kind: OptionKind): string {
  if (kind === "flag") return "开关";
  if (kind === "float") return "小数";
  if (kind === "unsigned") return "非负整数";
  return "文本或路径";
}

function defaultExampleValue(option: OptionDefinition): OptionValue {
  if (option.kind === "flag") return true;
  if (option.kind === "float") return "0.97";
  if (option.kind === "unsigned") return "100";
  if (option.isCommand) return commandPrimaryExamples[option.name as CommandName] ?? "input.fa";
  if (option.role === "input") return "input.fa";
  if (option.role === "output") {
    if (option.name.includes("fastq") || option.name.endsWith("fq")) return `${option.name}.fastq`;
    if (option.name.includes("fasta") || option.name.endsWith("otus") || option.name === "zotus") return `${option.name}.fa`;
    if (option.name.includes("uc")) return `${option.name}.uc`;
    return `${option.name}.txt`;
  }
  if (option.name.includes("strand")) return "both";
  if (option.name.includes("delim")) return ".";
  if (option.name.includes("label") || option.name.includes("relabel")) return "Sample";
  if (option.name === "rank") return "p";
  return `${displayOptionName(option.name)}-value`;
}

function roleSummary(option: OptionDefinition): string {
  const label = displayOptionName(option.name);

  if (option.isCommand) {
    return `作为 ${option.name} 命令的主输入参数；选择该命令后，主输入框中的值会跟在 -${option.name} 后面。`;
  }

  if (option.name.startsWith("fastq_")) return `FASTQ 处理参数：${label}，用于控制 reads 质量、长度、合并或输出行为。`;
  if (option.name.startsWith("uparse_")) return `UPARSE/OTU 聚类参数：${label}，用于调整聚类或注释过程。`;
  if (option.name.startsWith("ka_")) return `Karlin-Altschul 统计参数：${label}，用于局部搜索评分和显著性估计。`;
  if (option.name.startsWith("xdrop_")) return `X-drop 比对扩展参数：${label}，用于控制局部比对延伸停止条件。`;
  if (option.name.includes("mask")) return `序列 masking 参数：${label}，用于控制低复杂度或大小写 masked 区域的处理。`;
  if (option.name.includes("cov")) return `覆盖度过滤参数：${label}，用于按 query/target 覆盖比例筛选命中。`;
  if (option.name.includes("id")) return `identity 相关参数：${label}，用于按序列相似度过滤或控制比对末端。`;
  if (option.name.includes("min")) return `最小阈值参数：${label}，低于该阈值的对象通常会被过滤。`;
  if (option.name.includes("max")) return `最大阈值参数：${label}，超过该阈值的对象通常会被过滤。`;
  if (option.name.includes("out") || option.role === "output") return `输出参数：${label}，用于指定对应结果文件或输出位置。`;
  if (option.role === "input") return `输入参数：${label}，用于指定额外输入文件、参考库或辅助数据。`;
  if (option.kind === "flag") return `开关参数：启用 ${label} 行为。`;
  return `通用参数：${label}，用于调整当前命令的运行细节。`;
}

function optionSource(option: OptionDefinition): DocSource {
  const exactSource = exactOptionDocs[option.name]?.source;
  if (exactSource) return exactSource;
  if (option.isCommand) return COMMAND_DOCS[option.name as CommandName].source;
  if (acceptOptionNames.has(option.name)) return acceptOptionsSource;
  if (terminationOptionNames.has(option.name)) return terminationOptionsSource;
  if (alnHeuristicNames.has(option.name)) return alnHeuristicsSource;
  if (alnParamNames.has(option.name)) return alnParamsSource;
  if (indexingOptionNames.has(option.name)) return indexingOptionsSource;
  if (maskingOptionNames.has(option.name)) return maskingOptionsSource;
  if (mergeOptionNames.has(option.name)) return mergeOptionsSource;
  if (option.name.startsWith("fastq_")) return fastqParamsSource;
  if (option.role === "output") return outputFilesSource;
  return inferredSource();
}

function buildOptionDoc(option: OptionDefinition): OptionDoc {
  const exact = exactOptionDocs[option.name];
  const exampleValue = exact?.exampleValue ?? defaultExampleValue(option);
  const exampleUsage = option.kind === "flag" ? `-${option.name}` : `-${option.name} ${String(exampleValue)}`;
  return {
    summary: exact?.summary ?? roleSummary(option),
    valueHint: exact?.valueHint ?? kindHint(option.kind),
    exampleValue,
    exampleUsage,
    source: optionSource(option),
    notes: exact?.notes,
  };
}

export const OPTION_DOCS: Record<string, OptionDoc> = Object.fromEntries(
  ALL_OPTIONS.map((option) => [option.name, buildOptionDoc(option)]),
);

export function getOptionDoc(option: OptionDefinition): OptionDoc {
  return OPTION_DOCS[option.name] ?? buildOptionDoc(option);
}

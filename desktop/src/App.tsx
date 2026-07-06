import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { open } from "@tauri-apps/plugin-dialog";
import {
  ChevronDown,
  ChevronRight,
  CircleAlert,
  Clipboard,
  FolderOpen,
  Info,
  Play,
  RotateCcw,
  Search,
  Settings,
  Terminal,
  X,
} from "lucide-react";
import {
  CATALOG_COUNTS,
  COMMANDS,
  NON_COMMAND_OPTIONS,
  type CommandDefinition,
  type CommandName,
  type OptionDefinition,
  type OptionKind,
} from "./usearchCatalog";
import {
  buildUsearchArgs,
  commandPreview,
  type OptionValue,
  type OptionValues,
} from "./commandBuilder";
import {
  COMMAND_DOCS,
  docSourceLabel,
  getOptionDoc,
  type CommandExample,
  type DocSource,
  type OptionDoc,
} from "./usearchDocs";

interface RunResult {
  code: number | null;
  success: boolean;
}

interface OutputEvent {
  stream: "stdout" | "stderr";
  line: string;
}

type KindFilter = "all" | OptionKind;
type RoleFilter = "all" | "input" | "output" | "general";
type HelpTarget = string;

interface CommandGroup {
  commands: CommandDefinition[];
  name: string;
}

interface ParamHelpPosition {
  left: number;
  maxHeight: number;
  placement: "top" | "bottom";
  top: number;
  width: number;
}

const PARAM_HELP_GAP = 8;
const PARAM_HELP_MARGIN = 16;
const PARAM_HELP_WIDTH = 340;
const COMMAND_GROUP_ORDER = ["聚类", "FASTQ", "FASTX", "搜索", "物种注释", "扩增子", "数据库", "工具"];

const defaultPrimaryValues: Partial<Record<CommandName, string>> = {
  version: "show",
  test: "run",
};

function createExpandedCommandGroups(): Record<string, boolean> {
  return Object.fromEntries(Array.from(new Set(COMMANDS.map((command) => command.group))).map((group) => [group, true]));
}

function commandGroupRank(group: string): number {
  if (group === "工具") return 999;
  const index = COMMAND_GROUP_ORDER.indexOf(group);
  return index === -1 ? 900 : index;
}

function hasTauriRuntime(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

function displayName(value: string): string {
  return value.replace(/_/g, " ");
}

function getInitialValue(option: OptionDefinition): OptionValue {
  if (option.kind === "flag") return false;
  return "";
}

function hasOptionValue(value: OptionValue): boolean {
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return Number.isFinite(value);
  if (typeof value === "string") return value.trim().length > 0;
  return false;
}

function kindLabel(kind: OptionKind): string {
  if (kind === "flag") return "开关";
  if (kind === "float") return "小数";
  if (kind === "unsigned") return "整数";
  return "文本";
}

function roleLabel(role: RoleFilter | "command"): string {
  if (role === "input") return "输入";
  if (role === "output") return "输出";
  if (role === "general") return "通用";
  if (role === "command") return "命令";
  return "全部";
}

function sourceTitle(source: DocSource): string {
  return [source.url, source.note].filter(Boolean).join("\n");
}

function SourceBadge({ source }: { source: DocSource }) {
  const className = `source-badge source-${source.status}`;
  if (source.url) {
    return (
      <a className={className} href={source.url} rel="noreferrer" target="_blank" title={sourceTitle(source)}>
        {docSourceLabel(source)}
      </a>
    );
  }
  return (
    <span className={className} title={sourceTitle(source)}>
      {docSourceLabel(source)}
    </span>
  );
}

function ParameterHelpContent({ doc }: { doc: OptionDoc }) {
  return (
    <>
      <span className="param-help-summary">{doc.summary}</span>
      <span className="param-help-meta">
        <strong>示例</strong>
        <code>{doc.exampleUsage}</code>
      </span>
      <span className="param-help-meta">
        <strong>取值</strong>
        <span>{doc.valueHint}</span>
      </span>
      <SourceBadge source={doc.source} />
      {doc.notes?.length ? (
        <span className="param-help-notes">
          {doc.notes.map((note) => (
            <span className="param-help-note" key={note}>
              {note}
            </span>
          ))}
        </span>
      ) : null}
    </>
  );
}

function getParamHelpPosition(trigger: HTMLElement): ParamHelpPosition {
  const rect = trigger.getBoundingClientRect();
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;
  const width = Math.min(PARAM_HELP_WIDTH, viewportWidth - PARAM_HELP_MARGIN * 2);
  const belowTop = rect.bottom + PARAM_HELP_GAP;
  const belowSpace = viewportHeight - belowTop - PARAM_HELP_MARGIN;
  const aboveSpace = rect.top - PARAM_HELP_GAP - PARAM_HELP_MARGIN;
  const placement = belowSpace < 220 && aboveSpace > belowSpace ? "top" : "bottom";
  const availableHeight = placement === "top" ? aboveSpace : belowSpace;
  const maxHeight = Math.max(180, Math.min(360, availableHeight));
  const unclampedLeft = rect.left - 4;
  const left = Math.min(
    Math.max(PARAM_HELP_MARGIN, unclampedLeft),
    viewportWidth - PARAM_HELP_MARGIN - width,
  );
  const top = placement === "top" ? rect.top - PARAM_HELP_GAP : belowTop;

  return {
    left,
    maxHeight,
    placement,
    top,
    width,
  };
}

function ParameterHelpButton({
  doc,
  isOpen,
  label,
  onToggle,
}: {
  doc: OptionDoc;
  isOpen: boolean;
  label: string;
  onToggle: () => void;
}) {
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const [position, setPosition] = useState<ParamHelpPosition | null>(null);

  function updatePosition() {
    if (!buttonRef.current) return;
    setPosition(getParamHelpPosition(buttonRef.current));
  }

  useLayoutEffect(() => {
    if (!isOpen) return;
    updatePosition();
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) {
      setPosition(null);
      return undefined;
    }

    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [isOpen]);

  const popover = isOpen && position && typeof document !== "undefined"
    ? createPortal(
      <span
        aria-label={`${label} 参数说明`}
        className="param-help-popover"
        data-param-help-root
        data-placement={position.placement}
        role="dialog"
        style={{
          left: position.left,
          maxHeight: position.maxHeight,
          top: position.top,
          transform: position.placement === "top" ? "translateY(-100%)" : undefined,
          width: position.width,
        }}
      >
        <span className="param-help-heading">{label}</span>
        <ParameterHelpContent doc={doc} />
      </span>,
      document.body,
    )
    : null;

  return (
    <>
      <span className="param-help" data-param-help-root>
        <button
          aria-expanded={isOpen}
          aria-haspopup="dialog"
          aria-label={`${label} 参数说明`}
          className="param-help-button"
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            onToggle();
          }}
          onPointerDown={(event) => event.stopPropagation()}
          ref={buttonRef}
          title={`${label} 参数说明`}
          type="button"
        >
          <Info size={16} strokeWidth={2.3} aria-hidden="true" />
        </button>
      </span>
      {popover}
    </>
  );
}

function App() {
  const [selectedCommand, setSelectedCommand] = useState<CommandName>("usearch_global");
  const [primaryValues, setPrimaryValues] = useState<Partial<Record<CommandName, string>>>(
    defaultPrimaryValues,
  );
  const [optionValues, setOptionValues] = useState<OptionValues>({});
  const [commandFilter, setCommandFilter] = useState("");
  const [optionFilter, setOptionFilter] = useState("");
  const [kindFilter, setKindFilter] = useState<KindFilter>("all");
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("all");
  const [showOnlyValuedOptions, setShowOnlyValuedOptions] = useState(false);
  const [expandedCommandGroups, setExpandedCommandGroups] = useState<Record<string, boolean>>(
    createExpandedCommandGroups,
  );
  const [workingDirectory, setWorkingDirectory] = useState("");
  const [logs, setLogs] = useState<string[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [lastResult, setLastResult] = useState<RunResult | null>(null);
  const [isDocOpen, setIsDocOpen] = useState(false);
  const [activeHelp, setActiveHelp] = useState<HelpTarget | null>(null);
  const [toolbarFeedback, setToolbarFeedback] = useState("");
  const docButtonRef = useRef<HTMLButtonElement | null>(null);
  const docPopoverRef = useRef<HTMLElement | null>(null);
  const toolbarFeedbackTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!hasTauriRuntime()) return undefined;

    let cleanup: (() => void) | undefined;
    let cancelled = false;
    listen<OutputEvent>("usearch-output", (event) => {
      setLogs((items) => [...items, `[${event.payload.stream}] ${event.payload.line}`]);
    }).then((unlisten) => {
      if (cancelled) {
        unlisten();
        return;
      }
      cleanup = unlisten;
    }).catch((error) => {
      setLogs((items) => [...items, `[错误] 监听运行输出失败：${String(error)}`]);
    });
    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, []);

  useEffect(() => {
    return () => {
      if (toolbarFeedbackTimerRef.current !== null) {
        window.clearTimeout(toolbarFeedbackTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    setIsDocOpen(false);
    setActiveHelp(null);
  }, [selectedCommand]);

  useEffect(() => {
    if (!isDocOpen) return undefined;

    function handleOutsideEvent(event: MouseEvent | PointerEvent) {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (docButtonRef.current?.contains(target) || docPopoverRef.current?.contains(target)) return;
      setIsDocOpen(false);
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsDocOpen(false);
      }
    }

    document.addEventListener("pointerdown", handleOutsideEvent, true);
    document.addEventListener("mousedown", handleOutsideEvent, true);
    document.addEventListener("click", handleOutsideEvent, true);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handleOutsideEvent, true);
      document.removeEventListener("mousedown", handleOutsideEvent, true);
      document.removeEventListener("click", handleOutsideEvent, true);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isDocOpen]);

  useEffect(() => {
    if (!activeHelp) return undefined;

    function handleOutsideEvent(event: MouseEvent | PointerEvent) {
      const target = event.target;
      if (!(target instanceof Node)) return;
      const targetElement = target instanceof Element ? target : target.parentElement;
      if (targetElement?.closest("[data-param-help-root]")) return;
      setActiveHelp(null);
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setActiveHelp(null);
      }
    }

    document.addEventListener("pointerdown", handleOutsideEvent, true);
    document.addEventListener("mousedown", handleOutsideEvent, true);
    document.addEventListener("click", handleOutsideEvent, true);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handleOutsideEvent, true);
      document.removeEventListener("mousedown", handleOutsideEvent, true);
      document.removeEventListener("click", handleOutsideEvent, true);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [activeHelp]);

  const selectedDefinition = COMMANDS.find((command) => command.name === selectedCommand) ?? COMMANDS[0];
  const selectedDoc = COMMAND_DOCS[selectedCommand];
  const primaryValue = primaryValues[selectedCommand] ?? "";
  const primaryDoc = getOptionDoc({
    name: selectedCommand,
    kind: "string",
    role: "command",
    isCommand: true,
  });

  const filteredCommands = useMemo(() => {
    const q = commandFilter.trim().toLowerCase();
    if (!q) return COMMANDS;
    return COMMANDS.filter(
      (command) =>
        command.name.includes(q) ||
        command.group.toLowerCase().includes(q) ||
        displayName(command.name).includes(q),
    );
  }, [commandFilter]);

  const groupedCommands = useMemo<CommandGroup[]>(() => {
    const groups = new Map<string, CommandDefinition[]>();
    for (const command of filteredCommands) {
      const commands = groups.get(command.group) ?? [];
      commands.push(command);
      groups.set(command.group, commands);
    }
    return Array.from(groups, ([name, commands]) => ({ name, commands })).sort((a, b) => {
      const rankDiff = commandGroupRank(a.name) - commandGroupRank(b.name);
      if (rankDiff !== 0) return rankDiff;
      return a.name.localeCompare(b.name);
    });
  }, [filteredCommands]);

  const editableOptions = useMemo(() => {
    const q = optionFilter.trim().toLowerCase();
    return NON_COMMAND_OPTIONS.filter((option) => {
      if (kindFilter !== "all" && option.kind !== kindFilter) return false;
      if (roleFilter !== "all" && option.role !== roleFilter) return false;
      if (showOnlyValuedOptions && !hasOptionValue(optionValues[option.name])) return false;
      if (!q) return true;
      return option.name.includes(q) || option.kind.includes(q) || option.role.includes(q);
    });
  }, [kindFilter, optionFilter, optionValues, roleFilter, showOnlyValuedOptions]);

  const valuedOptionCount = useMemo(
    () => NON_COMMAND_OPTIONS.filter((option) => hasOptionValue(optionValues[option.name])).length,
    [optionValues],
  );

  const args = useMemo(
    () => buildUsearchArgs(selectedCommand, primaryValue, optionValues, NON_COMMAND_OPTIONS),
    [optionValues, primaryValue, selectedCommand],
  );

  const preview = useMemo(() => commandPreview(args), [args]);

  function setOption(option: OptionDefinition, value: OptionValue) {
    setOptionValues((current) => ({
      ...current,
      [option.name]: value,
    }));
  }

  function toggleCommandGroup(group: string) {
    setExpandedCommandGroups((current) => ({
      ...current,
      [group]: !(current[group] ?? true),
    }));
  }

  function resetForm() {
    setPrimaryValues(defaultPrimaryValues);
    setOptionValues({});
    setLogs([]);
    setLastResult(null);
    showToolbarFeedback("已重置");
  }

  function applyExample(example: CommandExample) {
    setPrimaryValues((current) => ({
      ...current,
      [selectedCommand]: example.primaryValue,
    }));
    setOptionValues({ ...example.options });
    setLastResult(null);
  }

  async function copyPreview() {
    try {
      await navigator.clipboard.writeText(preview);
      showToolbarFeedback("已复制");
    } catch (error) {
      showToolbarFeedback("复制失败");
      setLogs((items) => [...items, `[错误] 复制命令失败：${String(error)}`]);
    }
  }

  function showToolbarFeedback(message: string) {
    setToolbarFeedback(message);
    if (toolbarFeedbackTimerRef.current !== null) {
      window.clearTimeout(toolbarFeedbackTimerRef.current);
    }
    toolbarFeedbackTimerRef.current = window.setTimeout(() => {
      setToolbarFeedback("");
      toolbarFeedbackTimerRef.current = null;
    }, 1400);
  }

  async function chooseWorkingDirectory() {
    if (!hasTauriRuntime()) {
      setLogs((items) => [
        ...items,
        "[错误] 文件夹选择功能只能在 Tauri 桌面端中使用。",
      ]);
      return;
    }

    try {
      const selected = await open({
        directory: true,
        multiple: false,
        title: "选择工作目录",
      });

      if (typeof selected === "string") {
        setWorkingDirectory(selected);
      }
    } catch (error) {
      setLogs((items) => [...items, `[错误] 打开文件夹选择器失败：${String(error)}`]);
    }
  }

  async function runCommand() {
    setIsRunning(true);
    setLastResult(null);
    setLogs((items) => [...items, `$ ${preview}`]);
    if (!hasTauriRuntime()) {
      setLastResult({ code: null, success: false });
      setLogs((items) => [
        ...items,
        "[错误] 原生命令执行只能在 Tauri 桌面端中使用。",
      ]);
      setIsRunning(false);
      return;
    }

    try {
      const result = await invoke<RunResult>("run_usearch", {
        request: {
          workingDirectory: workingDirectory.trim() || null,
          args,
        },
      });
      setLastResult(result);
      setLogs((items) => [
        ...items,
        `[退出] ${result.code ?? "信号"}${result.success ? "" : "（失败）"}`,
      ]);
    } catch (error) {
      setLastResult({ code: null, success: false });
      setLogs((items) => [...items, `[错误] ${String(error)}`]);
    } finally {
      setIsRunning(false);
    }
  }

  function renderParameterHelp(id: HelpTarget, label: string, doc: OptionDoc) {
    const isOpen = activeHelp === id;
    return (
      <ParameterHelpButton
        doc={doc}
        isOpen={isOpen}
        label={label}
        onToggle={() => {
          setIsDocOpen(false);
          setActiveHelp(isOpen ? null : id);
        }}
      />
    );
  }

  return (
    <main className="app-shell">
      <aside className="sidebar" aria-label="命令列表">
        <div className="brand">
          <Terminal size={22} aria-hidden="true" />
          <div>
            <h1>USEARCH 桌面端</h1>
            <p>{CATALOG_COUNTS.commands} 个命令 / {CATALOG_COUNTS.totalOptions} 个参数</p>
          </div>
        </div>

        <label className="search-field">
          <Search size={16} aria-hidden="true" />
          <input
            value={commandFilter}
            onChange={(event) => setCommandFilter(event.target.value)}
            placeholder="搜索命令"
          />
        </label>

        <div className="command-list">
          {groupedCommands.length ? groupedCommands.map((group) => {
            const isExpanded = expandedCommandGroups[group.name] ?? true;
            return (
              <section className="command-group" key={group.name}>
                <button
                  aria-expanded={isExpanded}
                  className="command-group-header"
                  onClick={() => toggleCommandGroup(group.name)}
                  type="button"
                >
                  {isExpanded ? (
                    <ChevronDown size={15} aria-hidden="true" />
                  ) : (
                    <ChevronRight size={15} aria-hidden="true" />
                  )}
                  <span>{group.name}</span>
                  <small>{group.commands.length}</small>
                </button>

                {isExpanded ? (
                  <div className="command-group-body">
                    {group.commands.map((command) => (
                      <button
                        className={command.name === selectedCommand ? "command-row active" : "command-row"}
                        key={command.name}
                        onClick={() => setSelectedCommand(command.name)}
                        title={command.name}
                        type="button"
                      >
                        <span>{displayName(command.name)}</span>
                      </button>
                    ))}
                  </div>
                ) : null}
              </section>
            );
          }) : (
            <div className="command-empty">没有符合条件的命令。</div>
          )}
        </div>
      </aside>

      <section className="workspace" aria-label="命令编辑器">
        <header className="workspace-header">
          <div className="workspace-title">
            <p className="eyebrow">{selectedDefinition.group}</p>
            <div className="workspace-title-row">
              <h2>{displayName(selectedDefinition.name)}</h2>
              <button
                aria-expanded={isDocOpen}
                aria-haspopup="dialog"
                className="title-help-button"
                onClick={() => {
                  setActiveHelp(null);
                  setIsDocOpen((value) => !value);
                }}
                ref={docButtonRef}
                title="命令说明"
                type="button"
              >
                <CircleAlert size={19} strokeWidth={2.3} aria-hidden="true" />
              </button>
              {isDocOpen ? (
                <section
                  aria-label={`${displayName(selectedDefinition.name)} 命令说明`}
                  className="command-doc-popover"
                  ref={docPopoverRef}
                  role="dialog"
                >
                  <div className="doc-popover-header">
                    <div>
                      <h3>命令说明</h3>
                      <p>{selectedDoc.summary}</p>
                    </div>
                    <SourceBadge source={selectedDoc.source} />
                  </div>

                  <p className="doc-muted">{selectedDoc.whenToUse}</p>

                  {selectedDoc.source.note ? (
                    <p className="source-note">{selectedDoc.source.note}</p>
                  ) : null}

                  <div className="doc-grid">
                    <div>
                      <strong>输入</strong>
                      <span>{selectedDoc.inputs.join("；")}</span>
                    </div>
                    <div>
                      <strong>输出</strong>
                      <span>{selectedDoc.outputs.join("；")}</span>
                    </div>
                  </div>

                  <div className="doc-options">
                    {selectedDoc.commonOptions.map((optionName) => (
                      <span key={optionName}>-{optionName}</span>
                    ))}
                  </div>

                  {selectedDoc.notes?.length ? (
                    <ul className="doc-notes">
                      {selectedDoc.notes.map((note) => (
                        <li key={note}>{note}</li>
                      ))}
                    </ul>
                  ) : null}

                  <div className="example-list" aria-label="命令示例">
                    {selectedDoc.examples.map((example) => (
                      <button
                        className="example-card"
                        key={example.title}
                        onClick={() => applyExample(example)}
                        title="套用这个示例到当前表单"
                        type="button"
                      >
                        <strong>{example.title}</strong>
                        <span>{example.description}</span>
                      </button>
                    ))}
                  </div>
                </section>
              ) : null}
            </div>
          </div>
          <div className="toolbar">
            <button className="icon-button" onClick={resetForm} title="重置表单" type="button">
              <RotateCcw size={17} aria-hidden="true" />
            </button>
            <button className="icon-button" onClick={copyPreview} title="复制命令" type="button">
              <Clipboard size={17} aria-hidden="true" />
            </button>
            <button
              className="run-button"
              disabled={isRunning}
              onClick={runCommand}
              title="运行 USEARCH"
              type="button"
            >
              <Play size={18} aria-hidden="true" />
              {isRunning ? "运行中" : "运行"}
            </button>
            {toolbarFeedback ? (
              <span className="toolbar-feedback" role="status">
                {toolbarFeedback}
              </span>
            ) : null}
          </div>
        </header>

        <div className="editor-grid">
          <section className="pane command-pane">
            <div className="pane-title">
              <Settings size={18} aria-hidden="true" />
              <h3>执行设置</h3>
            </div>

            <div className="field">
              <span>工作目录</span>
              <div className="directory-picker">
                <div className={workingDirectory ? "directory-value" : "directory-value empty"}>
                  {workingDirectory || "未选择文件夹"}
                </div>
                <button
                  className="icon-button"
                  onClick={chooseWorkingDirectory}
                  title="选择工作目录"
                  type="button"
                >
                  <FolderOpen size={17} aria-hidden="true" />
                </button>
                {workingDirectory ? (
                  <button
                    className="icon-button"
                    onClick={() => setWorkingDirectory("")}
                    title="清空工作目录"
                    type="button"
                  >
                    <X size={16} aria-hidden="true" />
                  </button>
                ) : null}
              </div>
            </div>

            <div className="field">
              <div className="field-label-row">
                <span>主输入参数 (-{selectedCommand})</span>
                {renderParameterHelp("primary", `-${selectedCommand}`, primaryDoc)}
              </div>
              <input
                aria-label={`主输入参数 -${selectedCommand}`}
                value={primaryValue}
                onChange={(event) =>
                  setPrimaryValues((current) => ({
                    ...current,
                    [selectedCommand]: event.target.value,
                  }))
                }
                placeholder="请输入当前命令的主输入值"
              />
            </div>

            <div className="preview-block" aria-label="生成的命令">
              <span>命令预览</span>
              <code>{preview}</code>
            </div>
          </section>

          <section className="pane option-pane">
            <div className="pane-title">
              <Settings size={18} aria-hidden="true" />
              <h3>完整参数编辑器</h3>
            </div>

            <div className="filters">
              <label className="search-field option-search">
                <Search size={16} aria-hidden="true" />
                <input
                  value={optionFilter}
                  onChange={(event) => setOptionFilter(event.target.value)}
                  placeholder="搜索全部 CLI 参数"
                />
              </label>
              <select value={kindFilter} onChange={(event) => setKindFilter(event.target.value as KindFilter)}>
                <option value="all">全部类型</option>
                <option value="flag">开关</option>
                <option value="string">文本</option>
                <option value="unsigned">整数</option>
                <option value="float">小数</option>
              </select>
              <select value={roleFilter} onChange={(event) => setRoleFilter(event.target.value as RoleFilter)}>
                <option value="all">全部用途</option>
                <option value="input">输入</option>
                <option value="output">输出</option>
                <option value="general">通用</option>
              </select>
              <label
                className={showOnlyValuedOptions ? "value-filter active" : "value-filter"}
                title="只显示会进入命令预览的参数"
              >
                <input
                  checked={showOnlyValuedOptions}
                  onChange={(event) => setShowOnlyValuedOptions(event.target.checked)}
                  type="checkbox"
                />
                <span>仅显示有值参数</span>
                <strong>{valuedOptionCount}</strong>
              </label>
            </div>

            <div className="option-list">
              {editableOptions.length ? editableOptions.map((option) => {
                const value = optionValues[option.name] ?? getInitialValue(option);
                const optionDoc = getOptionDoc(option);
                return (
                  <div className="option-row" key={option.name}>
                    <div>
                      <div className="option-name-line">
                        <strong>-{option.name}</strong>
                        {renderParameterHelp(`option:${option.name}`, `-${option.name}`, optionDoc)}
                      </div>
                      <small>{kindLabel(option.kind)} / {roleLabel(option.role)}</small>
                    </div>
                    {option.kind === "flag" ? (
                      <input
                        aria-label={`-${option.name}`}
                        checked={Boolean(value)}
                        onChange={(event) => setOption(option, event.target.checked)}
                        title={optionDoc.summary}
                        type="checkbox"
                      />
                    ) : (
                      <input
                        aria-label={`-${option.name}`}
                        inputMode={option.kind === "string" ? "text" : "decimal"}
                        onChange={(event) => setOption(option, event.target.value)}
                        placeholder={optionDoc.valueHint}
                        title={`${optionDoc.summary} 示例：${optionDoc.exampleUsage}`}
                        type={option.kind === "string" ? "text" : "number"}
                        value={String(value)}
                      />
                    )}
                    {hasOptionValue(value) ? (
                      <button
                        className="clear-option"
                        onClick={(event) => {
                          event.preventDefault();
                          setOption(option, getInitialValue(option));
                        }}
                        title={`清空 -${option.name}`}
                        type="button"
                      >
                        <X size={14} aria-hidden="true" />
                      </button>
                    ) : null}
                  </div>
                );
              }) : (
                <div className="option-empty">没有符合当前筛选条件的参数。</div>
              )}
            </div>
          </section>

          <section className="pane log-pane">
            <div className="pane-title">
              <Terminal size={18} aria-hidden="true" />
              <h3>运行日志</h3>
              {lastResult ? (
                <span className={lastResult.success ? "status ok" : "status fail"}>
                  {lastResult.success ? "成功" : "失败"}
                </span>
              ) : null}
            </div>
            <pre>{logs.length ? logs.join("\n") : "本次会话还没有运行命令。"}</pre>
          </section>
        </div>
      </section>
    </main>
  );
}

export default App;

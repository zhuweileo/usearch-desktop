import { useEffect, useMemo, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { open } from "@tauri-apps/plugin-dialog";
import {
  Clipboard,
  FolderOpen,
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

const defaultPrimaryValues: Partial<Record<CommandName, string>> = {
  version: "show",
  test: "run",
};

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
  const [workingDirectory, setWorkingDirectory] = useState("");
  const [logs, setLogs] = useState<string[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [lastResult, setLastResult] = useState<RunResult | null>(null);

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
      setLogs((items) => [...items, `[error] Failed to attach output listener: ${String(error)}`]);
    });
    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, []);

  const selectedDefinition = COMMANDS.find((command) => command.name === selectedCommand) ?? COMMANDS[0];
  const primaryValue = primaryValues[selectedCommand] ?? "";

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

  const editableOptions = useMemo(() => {
    const q = optionFilter.trim().toLowerCase();
    return NON_COMMAND_OPTIONS.filter((option) => {
      if (kindFilter !== "all" && option.kind !== kindFilter) return false;
      if (roleFilter !== "all" && option.role !== roleFilter) return false;
      if (!q) return true;
      return option.name.includes(q) || option.kind.includes(q) || option.role.includes(q);
    });
  }, [kindFilter, optionFilter, roleFilter]);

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

  function resetForm() {
    setPrimaryValues(defaultPrimaryValues);
    setOptionValues({});
    setLogs([]);
    setLastResult(null);
  }

  async function copyPreview() {
    await navigator.clipboard.writeText(preview);
  }

  async function chooseWorkingDirectory() {
    if (!hasTauriRuntime()) {
      setLogs((items) => [
        ...items,
        "[error] Folder selection is only available inside the Tauri desktop app.",
      ]);
      return;
    }

    try {
      const selected = await open({
        directory: true,
        multiple: false,
        title: "Select working directory",
      });

      if (typeof selected === "string") {
        setWorkingDirectory(selected);
      }
    } catch (error) {
      setLogs((items) => [...items, `[error] Failed to open folder picker: ${String(error)}`]);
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
        "[error] Native execution is only available inside the Tauri desktop app.",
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
        `[exit] ${result.code ?? "signal"}${result.success ? "" : " (failed)"}`,
      ]);
    } catch (error) {
      setLastResult({ code: null, success: false });
      setLogs((items) => [...items, `[error] ${String(error)}`]);
    } finally {
      setIsRunning(false);
    }
  }

  return (
    <main className="app-shell">
      <aside className="sidebar" aria-label="Command list">
        <div className="brand">
          <Terminal size={22} aria-hidden="true" />
          <div>
            <h1>USEARCH Desktop</h1>
            <p>{CATALOG_COUNTS.commands} commands / {CATALOG_COUNTS.totalOptions} options</p>
          </div>
        </div>

        <label className="search-field">
          <Search size={16} aria-hidden="true" />
          <input
            value={commandFilter}
            onChange={(event) => setCommandFilter(event.target.value)}
            placeholder="Search commands"
          />
        </label>

        <div className="command-list">
          {filteredCommands.map((command) => (
            <button
              className={command.name === selectedCommand ? "command-row active" : "command-row"}
              key={command.name}
              onClick={() => setSelectedCommand(command.name)}
              type="button"
            >
              <span>{displayName(command.name)}</span>
              <small>{command.group}</small>
            </button>
          ))}
        </div>
      </aside>

      <section className="workspace" aria-label="Command editor">
        <header className="workspace-header">
          <div>
            <p className="eyebrow">{selectedDefinition.group}</p>
            <h2>{displayName(selectedDefinition.name)}</h2>
          </div>
          <div className="toolbar">
            <button className="icon-button" onClick={resetForm} title="Reset form" type="button">
              <RotateCcw size={17} aria-hidden="true" />
            </button>
            <button className="icon-button" onClick={copyPreview} title="Copy command" type="button">
              <Clipboard size={17} aria-hidden="true" />
            </button>
            <button
              className="run-button"
              disabled={isRunning}
              onClick={runCommand}
              title="Run USEARCH"
              type="button"
            >
              <Play size={18} aria-hidden="true" />
              {isRunning ? "Running" : "Run"}
            </button>
          </div>
        </header>

        <div className="editor-grid">
          <section className="pane command-pane">
            <div className="pane-title">
              <Settings size={18} aria-hidden="true" />
              <h3>Execution</h3>
            </div>

            <label className="field">
              <span>Working directory</span>
              <div className="directory-picker">
                <div className={workingDirectory ? "directory-value" : "directory-value empty"}>
                  {workingDirectory || "No folder selected"}
                </div>
                <button
                  className="icon-button"
                  onClick={chooseWorkingDirectory}
                  title="Choose working directory"
                  type="button"
                >
                  <FolderOpen size={17} aria-hidden="true" />
                </button>
                {workingDirectory ? (
                  <button
                    className="icon-button"
                    onClick={() => setWorkingDirectory("")}
                    title="Clear working directory"
                    type="button"
                  >
                    <X size={16} aria-hidden="true" />
                  </button>
                ) : null}
              </div>
            </label>

            <label className="field">
              <span>Primary input (-{selectedCommand})</span>
              <input
                value={primaryValue}
                onChange={(event) =>
                  setPrimaryValues((current) => ({
                    ...current,
                    [selectedCommand]: event.target.value,
                  }))
                }
                placeholder="Input value for the selected command"
              />
            </label>

            <div className="preview-block" aria-label="Generated command">
              <span>Command preview</span>
              <code>{preview}</code>
            </div>
          </section>

          <section className="pane option-pane">
            <div className="pane-title">
              <Settings size={18} aria-hidden="true" />
              <h3>Complete Option Editor</h3>
            </div>

            <div className="filters">
              <label className="search-field option-search">
                <Search size={16} aria-hidden="true" />
                <input
                  value={optionFilter}
                  onChange={(event) => setOptionFilter(event.target.value)}
                  placeholder="Search every CLI option"
                />
              </label>
              <select value={kindFilter} onChange={(event) => setKindFilter(event.target.value as KindFilter)}>
                <option value="all">All types</option>
                <option value="flag">Flags</option>
                <option value="string">Strings</option>
                <option value="unsigned">Unsigned</option>
                <option value="float">Floats</option>
              </select>
              <select value={roleFilter} onChange={(event) => setRoleFilter(event.target.value as RoleFilter)}>
                <option value="all">All roles</option>
                <option value="input">Inputs</option>
                <option value="output">Outputs</option>
                <option value="general">General</option>
              </select>
            </div>

            <div className="option-list">
              {editableOptions.map((option) => {
                const value = optionValues[option.name] ?? getInitialValue(option);
                return (
                  <label className="option-row" key={option.name}>
                    <div>
                      <strong>-{option.name}</strong>
                      <small>{option.kind} / {option.role}</small>
                    </div>
                    {option.kind === "flag" ? (
                      <input
                        checked={Boolean(value)}
                        onChange={(event) => setOption(option, event.target.checked)}
                        type="checkbox"
                      />
                    ) : (
                      <input
                        inputMode={option.kind === "string" ? "text" : "decimal"}
                        onChange={(event) => setOption(option, event.target.value)}
                        placeholder={option.kind}
                        type={option.kind === "string" ? "text" : "number"}
                        value={String(value)}
                      />
                    )}
                    {value !== "" && value !== false && value !== undefined ? (
                      <button
                        className="clear-option"
                        onClick={(event) => {
                          event.preventDefault();
                          setOption(option, getInitialValue(option));
                        }}
                        title={`Clear -${option.name}`}
                        type="button"
                      >
                        <X size={14} aria-hidden="true" />
                      </button>
                    ) : null}
                  </label>
                );
              })}
            </div>
          </section>

          <section className="pane log-pane">
            <div className="pane-title">
              <Terminal size={18} aria-hidden="true" />
              <h3>Run Log</h3>
              {lastResult ? (
                <span className={lastResult.success ? "status ok" : "status fail"}>
                  {lastResult.success ? "OK" : "Failed"}
                </span>
              ) : null}
            </div>
            <pre>{logs.length ? logs.join("\n") : "No command has been run in this session."}</pre>
          </section>
        </div>
      </section>
    </main>
  );
}

export default App;

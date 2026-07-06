use serde::{Deserialize, Serialize};
use std::{
    io::{BufRead, BufReader, Read},
    process::{Command, Stdio},
    thread,
};
use tauri::{AppHandle, Emitter, Manager};

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct RunRequest {
    executable_path: Option<String>,
    working_directory: Option<String>,
    args: Vec<String>,
}

#[derive(Debug, Serialize, Clone)]
struct OutputEvent {
    stream: String,
    line: String,
}

#[derive(Debug, Serialize)]
struct RunResult {
    code: Option<i32>,
    success: bool,
}

fn bundled_executable_path(app: &AppHandle) -> Option<String> {
    let resource_dir = app.path().resource_dir().ok()?;
    let candidates = if cfg!(windows) {
        ["usearch12.exe", "usearch12"]
    } else {
        ["usearch12", "usearch12.exe"]
    };

    candidates.iter().find_map(|candidate| {
        let path = resource_dir.join(candidate);
        path.is_file().then(|| path.to_string_lossy().into_owned())
    })
}

fn default_executable_name() -> &'static str {
    if cfg!(windows) {
        "usearch12.exe"
    } else {
        "usearch12"
    }
}

fn executable_path(app: &AppHandle, request: &RunRequest) -> String {
    request
        .executable_path
        .as_ref()
        .filter(|value| !value.trim().is_empty())
        .map(|value| value.trim().to_owned())
        .or_else(|| std::env::var("USEARCH12_BIN").ok())
        .or_else(|| bundled_executable_path(app))
        .unwrap_or_else(|| default_executable_name().to_owned())
}

fn stream_output<R>(app: AppHandle, stream: &'static str, reader: R) -> thread::JoinHandle<()>
where
    R: Read + Send + 'static,
{
    thread::spawn(move || {
        let reader = BufReader::new(reader);
        for line in reader.lines() {
            match line {
                Ok(line) => {
                    let _ = app.emit(
                        "usearch-output",
                        OutputEvent {
                            stream: stream.to_owned(),
                            line,
                        },
                    );
                }
                Err(error) => {
                    let _ = app.emit(
                        "usearch-output",
                        OutputEvent {
                            stream: stream.to_owned(),
                            line: format!("stream read error: {error}"),
                        },
                    );
                    break;
                }
            }
        }
    })
}

fn run_usearch_blocking(app: AppHandle, request: RunRequest) -> Result<RunResult, String> {
    let executable = executable_path(&app, &request);
    let mut command = Command::new(executable);
    command.args(&request.args);
    command.stdout(Stdio::piped());
    command.stderr(Stdio::piped());

    if let Some(working_directory) = request
        .working_directory
        .as_ref()
        .filter(|value| !value.trim().is_empty())
    {
        command.current_dir(working_directory.trim());
    }

    let mut child = command
        .spawn()
        .map_err(|error| format!("failed to start usearch12: {error}"))?;

    let stdout = child
        .stdout
        .take()
        .ok_or_else(|| "failed to capture stdout".to_owned())?;
    let stderr = child
        .stderr
        .take()
        .ok_or_else(|| "failed to capture stderr".to_owned())?;

    let stdout_thread = stream_output(app.clone(), "stdout", stdout);
    let stderr_thread = stream_output(app, "stderr", stderr);

    let status = child
        .wait()
        .map_err(|error| format!("failed to wait for usearch12: {error}"))?;

    let _ = stdout_thread.join();
    let _ = stderr_thread.join();

    Ok(RunResult {
        code: status.code(),
        success: status.success(),
    })
}

#[tauri::command]
async fn run_usearch(app: AppHandle, request: RunRequest) -> Result<RunResult, String> {
    tauri::async_runtime::spawn_blocking(move || run_usearch_blocking(app, request))
        .await
        .map_err(|error| format!("usearch worker failed: {error}"))?
}

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![run_usearch])
        .run(tauri::generate_context!())
        .expect("error while running USEARCH Desktop");
}

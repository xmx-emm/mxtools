//! Runs HKCU writes outside the MSIX container.
//!
//! The Store build declares only `runFullTrust` (Store policy 10.6.3 rejects
//! `unvirtualizedResources` for individual publishers), so every HKCU write made
//! inside the package is copied into a private per-app hive that Windows, games
//! and other programs never read. The few settings that must reach the real
//! user hive (input methods, Explorer context menu, proxy) are sent to a copy
//! of this executable started with the desktop-app breakaway policy, which runs
//! without package identity and therefore writes the real registry. Unpackaged
//! builds run the same operation in-process.

use serde::{Deserialize, Serialize};
use serde_json::Value;

const HELPER_FLAG: &str = "--unvirtualized-registry-helper";
const RESULT_PREFIX: &str = "MXTOOLS_UNVIRTUALIZED_RESULT:";

/// Allowlisted operations the helper may perform.
#[derive(Serialize, Deserialize, Debug, Clone, PartialEq, Eq)]
#[serde(tag = "op", rename_all = "snake_case")]
pub enum RegistryOp {
    ReorderInputMethods { ids: Vec<String> },
    AddInputMethod { id: String },
    RemoveInputMethod { id: String, tip: Option<String> },
    AddUsKeyboard,
    DisableChsSimplifiedTraditionalHotkey,
    AddCustomBackgroundFolder { name: String, path: String },
    RemoveCustomBackgroundFolder { id: String },
    SetCustomBackgroundFolderEnabled { id: String, enabled: bool },
    SetContextMenuItemEnabled { id: String, enabled: bool },
    ClearUserProxy,
    DisableWininetProxy,
}

#[derive(Serialize, Deserialize, Debug, PartialEq)]
#[serde(rename_all = "snake_case")]
enum HelperResult {
    Ok(Value),
    Err(String),
}

impl From<Result<Value, String>> for HelperResult {
    fn from(result: Result<Value, String>) -> Self {
        match result {
            Ok(value) => Self::Ok(value),
            Err(error) => Self::Err(error),
        }
    }
}

impl From<HelperResult> for Result<Value, String> {
    fn from(result: HelperResult) -> Self {
        match result {
            HelperResult::Ok(value) => Ok(value),
            HelperResult::Err(error) => Err(error),
        }
    }
}

fn to_value<T: Serialize>(value: T) -> Result<Value, String> {
    serde_json::to_value(value).map_err(|error| error.to_string())
}

#[cfg(windows)]
fn execute(op: RegistryOp) -> Result<Value, String> {
    use windows_tool::input_method;
    use windows_tool::registry::context_menu;

    match op {
        RegistryOp::ReorderInputMethods { ids } => {
            to_value(input_method::reorder_input_methods(ids)?)
        }
        RegistryOp::AddInputMethod { id } => to_value(input_method::add_input_method(&id)?),
        RegistryOp::RemoveInputMethod { id, tip } => {
            to_value(input_method::remove_input_method(&id, tip.as_deref())?)
        }
        RegistryOp::AddUsKeyboard => to_value(input_method::add_us_keyboard()?),
        RegistryOp::DisableChsSimplifiedTraditionalHotkey => {
            to_value(input_method::disable_chs_simplified_traditional_hotkey()?)
        }
        RegistryOp::AddCustomBackgroundFolder { name, path } => {
            to_value(context_menu::add_custom_background_folder(&name, &path)?)
        }
        RegistryOp::RemoveCustomBackgroundFolder { id } => {
            to_value(context_menu::remove_custom_background_folder(&id)?)
        }
        RegistryOp::SetCustomBackgroundFolderEnabled { id, enabled } => to_value(
            context_menu::set_custom_background_folder_enabled(&id, enabled)?,
        ),
        RegistryOp::SetContextMenuItemEnabled { id, enabled } => {
            to_value(context_menu::set_context_menu_item_enabled(&id, enabled)?)
        }
        RegistryOp::ClearUserProxy => to_value(crate::network_repair::clear_user_proxy_registry()?),
        RegistryOp::DisableWininetProxy => to_value(crate::network_repair::disable_wininet()?),
    }
}

#[cfg(not(windows))]
fn execute(_: RegistryOp) -> Result<Value, String> {
    Err("Registry operations are only supported on Windows".to_string())
}

fn encode_op(op: &RegistryOp) -> Result<String, String> {
    serde_json::to_vec(op)
        .map(hex::encode)
        .map_err(|error| error.to_string())
}

fn decode_op(encoded: &str) -> Result<RegistryOp, String> {
    let bytes = hex::decode(encoded).map_err(|error| error.to_string())?;
    serde_json::from_slice(&bytes).map_err(|error| error.to_string())
}

/// Finds the encoded operation after the helper flag.
fn helper_payload<I, S>(args: I) -> Option<String>
where
    I: IntoIterator<Item = S>,
    S: AsRef<str>,
{
    let mut args = args.into_iter();
    args.find(|arg| arg.as_ref() == HELPER_FLAG)?;
    args.next().map(|arg| arg.as_ref().to_string())
}

fn render_result(result: Result<Value, String>) -> String {
    let body = serde_json::to_string(&HelperResult::from(result))
        .unwrap_or_else(|_| r#"{"err":"helper result serialization failed"}"#.to_string());
    format!("{RESULT_PREFIX}{body}")
}

/// Takes the last result line so stray output from libraries cannot spoof it.
fn parse_helper_output(output: &str) -> Result<Value, String> {
    let line = output
        .lines()
        .rev()
        .find_map(|line| line.trim().strip_prefix(RESULT_PREFIX))
        .ok_or_else(|| "unvirtualized helper returned no result".to_string())?;
    serde_json::from_str::<HelperResult>(line)
        .map_err(|error| format!("invalid unvirtualized helper result: {error}"))?
        .into()
}

/// Runs `op` against the real user registry and returns its JSON result.
pub fn run_unvirtualized(op: RegistryOp) -> Result<Value, String> {
    #[cfg(windows)]
    if crate::app_info::is_packaged_app() {
        let payload = encode_op(&op)?;
        let output = breakaway::run_helper(&payload)?;
        return parse_helper_output(&output);
    }
    execute(op)
}

/// Like [`run_unvirtualized`], deserializing the result.
pub fn run_unvirtualized_as<T: serde::de::DeserializeOwned>(op: RegistryOp) -> Result<T, String> {
    serde_json::from_value(run_unvirtualized(op)?).map_err(|error| error.to_string())
}

/// Entry point for the helper process; must run before Tauri starts.
pub fn try_run_helper() -> Option<i32> {
    use std::io::Write;

    let payload = helper_payload(std::env::args())?;
    let result = decode_op(&payload).and_then(execute);
    let code = i32::from(result.is_err());
    let mut stdout = std::io::stdout();
    let _ = writeln!(stdout, "{}", render_result(result));
    let _ = stdout.flush();
    Some(code)
}

#[cfg(windows)]
mod breakaway {
    use super::HELPER_FLAG;
    use std::ffi::OsStr;
    use std::mem::{size_of, zeroed};
    use std::os::windows::ffi::OsStrExt;
    use std::ptr::{null, null_mut};
    use winapi::shared::minwindef::{DWORD, FALSE, TRUE};
    use winapi::um::errhandlingapi::GetLastError;
    use winapi::um::fileapi::ReadFile;
    use winapi::um::handleapi::{CloseHandle, SetHandleInformation};
    use winapi::um::minwinbase::SECURITY_ATTRIBUTES;
    use winapi::um::namedpipeapi::CreatePipe;
    use winapi::um::processthreadsapi::{
        CreateProcessW, DeleteProcThreadAttributeList, GetExitCodeProcess,
        InitializeProcThreadAttributeList, UpdateProcThreadAttribute, PROCESS_INFORMATION,
    };
    use winapi::um::synchapi::WaitForSingleObject;
    use winapi::um::winbase::{
        CREATE_NO_WINDOW, CREATE_UNICODE_ENVIRONMENT, EXTENDED_STARTUPINFO_PRESENT,
        HANDLE_FLAG_INHERIT, INFINITE, STARTF_USESTDHANDLES, STARTUPINFOEXW,
    };
    use winapi::um::winnt::HANDLE;

    // winbase.h; not exported by winapi 0.3.
    const PROC_THREAD_ATTRIBUTE_DESKTOP_APP_POLICY: usize = 0x0002_0012;
    const PROCESS_CREATION_DESKTOP_APP_BREAKAWAY_OVERRIDE: DWORD = 0x04;

    struct OwnedHandle(HANDLE);

    impl Drop for OwnedHandle {
        fn drop(&mut self) {
            if !self.0.is_null() {
                unsafe { CloseHandle(self.0) };
            }
        }
    }

    fn last_error(context: &str) -> String {
        format!("{context} failed: {}", unsafe { GetLastError() })
    }

    fn wide(value: &OsStr) -> Vec<u16> {
        value.encode_wide().chain(std::iter::once(0)).collect()
    }

    /// Starts this executable outside the package and returns its stdout.
    pub(super) fn run_helper(payload: &str) -> Result<String, String> {
        let exe = std::env::current_exe().map_err(|error| error.to_string())?;
        let exe_wide = wide(exe.as_os_str());
        // The payload is hex and the path cannot contain quotes, so plain quoting is safe.
        let mut command_line = wide(OsStr::new(&format!(
            "\"{}\" {HELPER_FLAG} {payload}",
            exe.display()
        )));

        unsafe {
            let mut security = SECURITY_ATTRIBUTES {
                nLength: size_of::<SECURITY_ATTRIBUTES>() as DWORD,
                lpSecurityDescriptor: null_mut(),
                bInheritHandle: TRUE,
            };
            let mut read: HANDLE = null_mut();
            let mut write: HANDLE = null_mut();
            if CreatePipe(&mut read, &mut write, &mut security, 0) == FALSE {
                return Err(last_error("CreatePipe"));
            }
            let read = OwnedHandle(read);
            let mut write = Some(OwnedHandle(write));
            if SetHandleInformation(read.0, HANDLE_FLAG_INHERIT, 0) == FALSE {
                return Err(last_error("SetHandleInformation"));
            }

            let mut attribute_size = 0usize;
            InitializeProcThreadAttributeList(null_mut(), 1, 0, &mut attribute_size);
            let mut attribute_buffer = vec![0u8; attribute_size];
            let attributes = attribute_buffer.as_mut_ptr().cast();
            if InitializeProcThreadAttributeList(attributes, 1, 0, &mut attribute_size) == FALSE {
                return Err(last_error("InitializeProcThreadAttributeList"));
            }
            let mut policy: DWORD = PROCESS_CREATION_DESKTOP_APP_BREAKAWAY_OVERRIDE;
            let updated = UpdateProcThreadAttribute(
                attributes,
                0,
                PROC_THREAD_ATTRIBUTE_DESKTOP_APP_POLICY,
                (&mut policy as *mut DWORD).cast(),
                size_of::<DWORD>(),
                null_mut(),
                null_mut(),
            );
            if updated == FALSE {
                let error = last_error("UpdateProcThreadAttribute");
                DeleteProcThreadAttributeList(attributes);
                return Err(error);
            }

            let mut startup: STARTUPINFOEXW = zeroed();
            startup.StartupInfo.cb = size_of::<STARTUPINFOEXW>() as DWORD;
            startup.StartupInfo.dwFlags = STARTF_USESTDHANDLES;
            startup.StartupInfo.hStdOutput = write.as_ref().map_or(null_mut(), |h| h.0);
            startup.lpAttributeList = attributes;
            let mut process: PROCESS_INFORMATION = zeroed();
            let created = CreateProcessW(
                exe_wide.as_ptr(),
                command_line.as_mut_ptr(),
                null_mut(),
                null_mut(),
                TRUE,
                EXTENDED_STARTUPINFO_PRESENT | CREATE_NO_WINDOW | CREATE_UNICODE_ENVIRONMENT,
                null_mut(),
                null(),
                &mut startup.StartupInfo,
                &mut process,
            );
            let create_error = (created == FALSE).then(|| last_error("CreateProcessW"));
            DeleteProcThreadAttributeList(attributes);
            if let Some(error) = create_error {
                return Err(error);
            }
            let process_handle = OwnedHandle(process.hProcess);
            drop(OwnedHandle(process.hThread));
            // Close our write end so ReadFile reports EOF once the helper exits.
            write.take();

            let mut output = Vec::new();
            let mut chunk = [0u8; 4096];
            loop {
                let mut read_bytes: DWORD = 0;
                let ok = ReadFile(
                    read.0,
                    chunk.as_mut_ptr().cast(),
                    chunk.len() as DWORD,
                    &mut read_bytes,
                    null_mut(),
                );
                if ok == FALSE || read_bytes == 0 {
                    break;
                }
                output.extend_from_slice(&chunk[..read_bytes as usize]);
            }
            WaitForSingleObject(process_handle.0, INFINITE);
            let mut exit_code: DWORD = 0;
            GetExitCodeProcess(process_handle.0, &mut exit_code);
            let output = String::from_utf8_lossy(&output).into_owned();
            if output.is_empty() {
                return Err(format!("unvirtualized helper exited with {exit_code}"));
            }
            Ok(output)
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    include!(concat!(
        env!("CARGO_MANIFEST_DIR"),
        "/../tests/rust/src-tauri/package_breakaway.rs"
    ));
}

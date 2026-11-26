use tauri::Manager;

pub mod commands;

pub use commands::{get_cli_args, list_directory_files, read_file_content, save_file_atomic};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    #[cfg(target_os = "windows")]
    {
        if std::env::var_os("WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS").is_none() {
            // Safety: Called during startup before Webview initialization.
            unsafe {
                std::env::set_var(
                    "WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS",
                    "--proxy-bypass-list=<-loopback>;localhost;127.0.0.1;[::1];*.localhost",
                );
            }
        }
    }

    tauri::Builder::default()
        .setup(|app| {
            if let Some(icon) = app.default_window_icon() {
                for (_, window) in app.webview_windows() {
                    let _ = window.set_icon(icon.clone());
                }
            }
            Ok(())
        })
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            commands::read_file_content,
            commands::save_file_atomic,
            commands::list_directory_files,
            commands::get_cli_args
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}

pub mod commands;

pub use commands::{read_file_content, save_file_atomic};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            commands::read_file_content,
            commands::save_file_atomic
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}

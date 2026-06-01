use tauri_plugin_dialog::DialogExt;

#[tauri::command]
fn greet(name: &str) -> String {
    format!("Hello, {}! You've been greeted from Rust!", name)
}

#[tauri::command]
fn save_pdf(
    app: tauri::AppHandle,
    bytes: Vec<u8>,
    default_name: String,
) -> Result<bool, String> {
    let result = app
        .dialog()
        .file()
        .add_filter("PDF", &["pdf"])
        .set_file_name(&default_name)
        .blocking_save_file();

    match result {
        Some(file_path) => {
            let path = std::path::PathBuf::from(file_path.to_string());
            std::fs::write(&path, &bytes).map_err(|e| e.to_string())?;
            Ok(true)
        }
        None => Ok(false),
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![greet, save_pdf])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}

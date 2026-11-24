use tokio::io::AsyncWriteExt;

#[tauri::command]
pub async fn read_file_content(path: String) -> Result<String, String> {
    tokio::fs::read_to_string(&path)
        .await
        .map_err(|e| format!("Failed to read file '{}': {}", path, e))
}

#[tauri::command]
pub async fn save_file_atomic(path: String, content: String) -> Result<(), String> {
    let target_path = std::path::Path::new(&path);
    let parent = target_path.parent().unwrap_or(std::path::Path::new("."));
    let parent_dir = if parent.as_os_str().is_empty() {
        std::path::Path::new(".")
    } else {
        parent
    };

    if !parent_dir.exists() {
        return Err(format!(
            "Failed to save file '{}': Parent directory does not exist",
            path
        ));
    }

    let file_name = target_path
        .file_name()
        .map(|s| s.to_string_lossy().to_string())
        .unwrap_or_else(|| "unnamed".to_string());

    let nonce = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_nanos())
        .unwrap_or(0);
    let temp_file_name = format!(".{}.{}_{}.tmp", file_name, std::process::id(), nonce);
    let temp_path = parent_dir.join(temp_file_name);

    let mut temp_file = tokio::fs::File::create(&temp_path)
        .await
        .map_err(|e| format!("Failed to save file '{}': {}", path, e))?;

    if let Err(e) = temp_file.write_all(content.as_bytes()).await {
        let _ = tokio::fs::remove_file(&temp_path).await;
        return Err(format!("Failed to save file '{}': {}", path, e));
    }

    if let Err(e) = temp_file.sync_all().await {
        let _ = tokio::fs::remove_file(&temp_path).await;
        return Err(format!("Failed to save file '{}': {}", path, e));
    }

    drop(temp_file);

    if let Err(e) = tokio::fs::rename(&temp_path, &target_path).await {
        let _ = tokio::fs::remove_file(&temp_path).await;
        return Err(format!("Failed to save file '{}': {}", path, e));
    }

    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::Write;

    #[tokio::test]
    async fn test_read_file_content_valid_utf8() {
        let temp_file = tempfile_util::create_temp_file("test_read.md", "# سلام دنیا\nHello Marko!");
        let result = read_file_content(temp_file.clone()).await;
        assert!(result.is_ok(), "Expected Ok result, got: {:?}", result);
        assert_eq!(result.unwrap(), "# سلام دنیا\nHello Marko!");
        let _ = std::fs::remove_file(temp_file);
    }

    #[tokio::test]
    async fn test_read_file_content_missing_file() {
        let non_existent_path = "non_existent_file_12345.md".to_string();
        let result = read_file_content(non_existent_path).await;
        assert!(result.is_err(), "Expected Err for non-existent file");
        let err_msg = result.unwrap_err();
        assert!(
            err_msg.contains("Failed to read file"),
            "Expected descriptive error message, got: {}",
            err_msg
        );
    }

    #[tokio::test]
    async fn test_save_file_atomic_success() {
        let temp_dir = std::env::temp_dir();
        let file_path = temp_dir
            .join(format!("marko_atomic_test_{}.md", std::process::id()))
            .to_string_lossy()
            .to_string();

        let initial_content = "# Hello Marko\nمتن تستی به فارسی";
        let res1 = save_file_atomic(file_path.clone(), initial_content.to_string()).await;
        assert!(res1.is_ok(), "Expected Ok for first save, got: {:?}", res1);
        let read_back1 = std::fs::read_to_string(&file_path).expect("file should exist");
        assert_eq!(read_back1, initial_content);

        // Overwrite
        let updated_content = "# Updated Marko\nمحتوای به‌روزشده";
        let res2 = save_file_atomic(file_path.clone(), updated_content.to_string()).await;
        assert!(res2.is_ok(), "Expected Ok for overwrite save, got: {:?}", res2);
        let read_back2 = std::fs::read_to_string(&file_path).expect("file should exist");
        assert_eq!(read_back2, updated_content);

        let _ = std::fs::remove_file(file_path);
    }

    #[tokio::test]
    async fn test_save_file_atomic_invalid_directory() {
        let invalid_path = "non_existent_dir_99999/sub/file.md".to_string();
        let res = save_file_atomic(invalid_path, "content".to_string()).await;
        assert!(res.is_err(), "Expected Err for non-existent parent directory");
        let err_msg = res.unwrap_err();
        assert!(
            err_msg.contains("Failed to save file"),
            "Expected descriptive error, got: {}",
            err_msg
        );
    }

    mod tempfile_util {
        use super::*;

        pub fn create_temp_file(name: &str, content: &str) -> String {
            let mut temp_path = std::env::temp_dir();
            temp_path.push(format!("marko_test_{}_{}", std::process::id(), name));
            let mut file = std::fs::File::create(&temp_path).expect("failed to create temp file");
            file.write_all(content.as_bytes()).expect("failed to write temp file content");
            temp_path.to_string_lossy().to_string()
        }
    }
}

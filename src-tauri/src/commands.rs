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

#[tauri::command]
pub async fn list_directory_files(path: String) -> Result<Vec<String>, String> {
    let dir_path = std::path::Path::new(&path);
    if !dir_path.exists() {
        return Err(format!("Directory '{}' does not exist", path));
    }
    if !dir_path.is_dir() {
        return Err(format!("Path '{}' is not a directory", path));
    }

    let mut markdown_files = Vec::new();
    let mut dirs_to_visit = vec![dir_path.to_path_buf()];

    while let Some(current_dir) = dirs_to_visit.pop() {
        let mut entries = match tokio::fs::read_dir(&current_dir).await {
            Ok(e) => e,
            Err(_) => continue,
        };

        while let Ok(Some(entry)) = entries.next_entry().await {
            let entry_path = entry.path();
            if let Ok(file_type) = entry.file_type().await {
                if file_type.is_dir() {
                    let file_name = entry.file_name();
                    let name_str = file_name.to_string_lossy();
                    if !name_str.starts_with('.')
                        && name_str != "node_modules"
                        && name_str != "target"
                    {
                        dirs_to_visit.push(entry_path);
                    }
                } else if file_type.is_file() {
                    if let Some(ext) = entry_path.extension() {
                        let ext_lower = ext.to_string_lossy().to_lowercase();
                        if ext_lower == "md" || ext_lower == "markdown" {
                            markdown_files.push(entry_path.to_string_lossy().to_string());
                        }
                    }
                }
            }
        }
    }

    markdown_files.sort();
    Ok(markdown_files)
}

#[tauri::command]
pub fn get_cli_args() -> Vec<String> {
    std::env::args().skip(1).collect()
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
        assert!(
            res2.is_ok(),
            "Expected Ok for overwrite save, got: {:?}",
            res2
        );
        let read_back2 = std::fs::read_to_string(&file_path).expect("file should exist");
        assert_eq!(read_back2, updated_content);

        let _ = std::fs::remove_file(file_path);
    }

    #[tokio::test]
    async fn test_list_directory_files_success() {
        let temp_base = std::env::temp_dir().join(format!("marko_dir_test_{}", std::process::id()));
        let sub_dir = temp_base.join("subdir");
        let hidden_dir = temp_base.join(".git");
        std::fs::create_dir_all(&sub_dir).unwrap();
        std::fs::create_dir_all(&hidden_dir).unwrap();

        let file1 = temp_base.join("note1.md");
        let file2 = temp_base.join("article.markdown");
        let file_txt = temp_base.join("ignore.txt");
        let nested_file = sub_dir.join("nested.md");
        let hidden_file = hidden_dir.join("hidden.md");

        std::fs::write(&file1, "# Note 1").unwrap();
        std::fs::write(&file2, "# Article").unwrap();
        std::fs::write(&file_txt, "Ignored content").unwrap();
        std::fs::write(&nested_file, "# Nested Note").unwrap();
        std::fs::write(&hidden_file, "# Hidden Note").unwrap();

        let result = list_directory_files(temp_base.to_string_lossy().to_string()).await;
        assert!(result.is_ok(), "Expected Ok, got {:?}", result);

        let files = result.unwrap();
        assert_eq!(
            files.len(),
            3,
            "Expected 3 markdown files, got: {:?}",
            files
        );

        let file1_str = file1.to_string_lossy().to_string();
        let file2_str = file2.to_string_lossy().to_string();
        let nested_str = nested_file.to_string_lossy().to_string();

        assert!(files.contains(&file1_str));
        assert!(files.contains(&file2_str));
        assert!(files.contains(&nested_str));
        assert!(!files.contains(&file_txt.to_string_lossy().to_string()));
        assert!(!files.contains(&hidden_file.to_string_lossy().to_string()));

        let _ = std::fs::remove_dir_all(temp_base);
    }

    #[tokio::test]
    async fn test_list_directory_files_non_existent() {
        let non_existent = "non_existent_folder_abc123".to_string();
        let result = list_directory_files(non_existent).await;
        assert!(result.is_err());
        assert!(result.unwrap_err().contains("does not exist"));
    }

    #[tokio::test]
    async fn test_list_directory_files_not_a_directory() {
        let temp_file = tempfile_util::create_temp_file("not_a_dir.md", "# Test");
        let result = list_directory_files(temp_file.clone()).await;
        assert!(result.is_err());
        assert!(result.unwrap_err().contains("not a directory"));
        let _ = std::fs::remove_file(temp_file);
    }

    #[tokio::test]
    async fn test_list_directory_files_empty_dir() {
        let temp_empty =
            std::env::temp_dir().join(format!("marko_empty_dir_{}", std::process::id()));
        std::fs::create_dir_all(&temp_empty).unwrap();

        let result = list_directory_files(temp_empty.to_string_lossy().to_string()).await;
        assert!(result.is_ok());
        assert!(result.unwrap().is_empty());

        let _ = std::fs::remove_dir_all(temp_empty);
    }

    #[test]
    fn test_get_cli_args_callable() {
        let args = get_cli_args();
        let _ = args.len();
    }

    #[tokio::test]
    async fn test_save_file_atomic_invalid_directory() {
        let invalid_path = "non_existent_dir_99999/sub/file.md".to_string();
        let res = save_file_atomic(invalid_path, "content".to_string()).await;
        assert!(
            res.is_err(),
            "Expected Err for non-existent parent directory"
        );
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
            file.write_all(content.as_bytes())
                .expect("failed to write temp file content");
            temp_path.to_string_lossy().to_string()
        }
    }
}

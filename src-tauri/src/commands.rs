#[tauri::command]
pub async fn read_file_content(path: String) -> Result<String, String> {
    tokio::fs::read_to_string(&path)
        .await
        .map_err(|e| format!("Failed to read file '{}': {}", path, e))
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

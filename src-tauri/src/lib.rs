#[tauri::command]
fn read_file_as_data_url(path: String) -> Result<String, String> {
  use base64::Engine;
  let bytes = std::fs::read(&path).map_err(|e| e.to_string())?;
  let ext = std::path::Path::new(&path)
    .extension()
    .and_then(|e| e.to_str())
    .unwrap_or("");
  let mime = match ext.to_lowercase().as_str() {
    "png" => "image/png",
    "jpg" | "jpeg" => "image/jpeg",
    "gif" => "image/gif",
    "webp" => "image/webp",
    "bmp" => "image/bmp",
    _ => "image/png",
  };
  let b64 = base64::engine::general_purpose::STANDARD.encode(&bytes);
  Ok(format!("data:{};base64,{}", mime, b64))
}

#[tauri::command]
fn write_clipboard_png(base64_png: String) -> Result<(), String> {
  log::info!("copy requested (Rust)");
  use arboard::{Clipboard, ImageData};
  use base64::Engine;
  use std::borrow::Cow;

  let bytes = base64::engine::general_purpose::STANDARD
    .decode(base64_png.trim())
    .map_err(|e| {
      log::error!("copy failed: base64 decode: {}", e);
      e.to_string()
    })?;
  let img = image::load_from_memory(&bytes).map_err(|e| {
    log::error!("copy failed: image decode: {}", e);
    e.to_string()
  })?;
  let rgba = img.to_rgba8();
  let (w, h) = rgba.dimensions();
  let mut clipboard = Clipboard::new().map_err(|e| {
    log::error!("copy failed: clipboard init: {}", e);
    e.to_string()
  })?;
  clipboard
    .set_image(ImageData {
      width: w as usize,
      height: h as usize,
      bytes: Cow::from(rgba.into_raw()),
    })
    .map_err(|e| {
      log::error!("copy failed: set_image: {}", e);
      e.to_string()
    })?;
  log::info!("copy done (Rust)");
  Ok(())
}

#[derive(Clone, serde::Serialize)]
struct FileDropPayload {
  paths: Vec<String>,
  position: Option<FileDropPosition>,
}

#[derive(Clone, serde::Serialize)]
struct FileDropPosition {
  x: f64,
  y: f64,
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  tauri::Builder::default()
    .plugin(tauri_plugin_clipboard_manager::init())
    .invoke_handler(tauri::generate_handler![read_file_as_data_url, write_clipboard_png])
    .on_webview_event(|webview, event| {
      if let tauri::WebviewEvent::DragDrop(drop_event) = event {
        if let tauri::DragDropEvent::Drop { paths, position } = drop_event {
          use tauri::{Emitter, Manager};
          let path_strings: Vec<String> = paths.iter().map(|p| p.to_string_lossy().into_owned()).collect();
          let pos = Some(FileDropPosition { x: position.x, y: position.y });
          let payload = FileDropPayload { paths: path_strings, position: pos };
          let _ = webview.app_handle().emit_to(webview.label(), "quick-canvas://file-drop", payload);
        }
      }
    })
    .setup(|app| {
      if cfg!(debug_assertions) {
        use tauri_plugin_log::{Target, TargetKind};
        app.handle().plugin(
          tauri_plugin_log::Builder::default()
            .targets([Target::new(TargetKind::Stdout)])
            .level(log::LevelFilter::Info)
            .build(),
        )?;
        log::info!("Quick Canvas started (log console = this terminal)");
      }
      Ok(())
    })
    .run(tauri::generate_context!())
    .expect("error while running tauri application");
}

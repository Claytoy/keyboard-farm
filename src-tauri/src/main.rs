#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

#[cfg(any(windows, target_os = "macos"))]
mod input_hook;
#[cfg(any(windows, target_os = "macos"))]
mod privacy;

#[tauri::command]
fn background_supported() -> bool {
    cfg!(any(windows, target_os = "macos"))
}

#[tauri::command]
fn set_background(app: tauri::AppHandle, enabled: bool) {
    #[cfg(any(windows, target_os = "macos"))]
    {
        use std::sync::{atomic::{AtomicBool, Ordering}, Arc, OnceLock};
        static PAUSED: OnceLock<Arc<AtomicBool>> = OnceLock::new();
        if !enabled && PAUSED.get().is_none() {
            return;
        }
        let paused = PAUSED.get_or_init(|| {
            let state = Arc::new(AtomicBool::new(false));
            privacy::start_password_privacy_watcher(app.clone(), state.clone());
            input_hook::start_global_hooks(app);
            state
        });
        paused.store(!enabled, Ordering::SeqCst);
        input_hook::set_hooks_paused(!enabled);
    }
    #[cfg(not(any(windows, target_os = "macos")))]
    let _ = (app, enabled);
}

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![background_supported, set_background])
        .run(tauri::generate_context!())
        .expect("Could not run Keyboard Farm");
}

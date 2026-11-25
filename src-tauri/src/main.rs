// Prevents additional console window on Windows in release, DO NOT REMOVE!!
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    #[cfg(target_os = "windows")]
    {
        // Bypass proxy for localhost / 127.0.0.1 in WebView2, preventing TUN/VPN proxy hijacking
        if std::env::var_os("WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS").is_none() {
            // Safety: Called at the very entry point of the process before any secondary threads are spawned.
            unsafe {
                std::env::set_var(
                    "WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS",
                    "--proxy-bypass-list=<-loopback>;localhost;127.0.0.1;[::1];*.localhost",
                );
            }
        }
    }

    marko_lib::run()
}

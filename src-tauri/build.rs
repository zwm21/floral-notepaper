fn configured_version() -> String {
    if let Ok(version) = std::env::var("FLORAL_BUILD_VERSION") {
        if !version.trim().is_empty() {
            return version;
        }
    }

    if let Ok(config) = std::env::var("TAURI_CONFIG") {
        if let Ok(parsed) = serde_json::from_str::<serde_json::Value>(&config) {
            if let Some(version) = parsed.get("version").and_then(serde_json::Value::as_str) {
                return version.to_owned();
            }
        }
    }

    let conf = std::fs::read_to_string("tauri.conf.json").expect("read tauri.conf.json");
    let parsed: serde_json::Value = serde_json::from_str(&conf).expect("parse tauri.conf.json");
    parsed["version"]
        .as_str()
        .expect("tauri.conf.json must have a \"version\" string field")
        .to_owned()
}

fn main() {
    let version = configured_version();
    println!("cargo:rustc-env=TAURI_CONF_VERSION={version}");
    println!("cargo:rerun-if-changed=tauri.conf.json");
    println!("cargo:rerun-if-env-changed=FLORAL_BUILD_VERSION");
    println!("cargo:rerun-if-env-changed=TAURI_CONFIG");

    tauri_build::build()
}

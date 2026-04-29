#[cfg(unix)]
pub fn fix_path_from_login_shell() {
    let home = std::env::var("HOME").unwrap_or_default();
    let candidates: Vec<String> = [
        format!("{}/.local/bin", home),
        format!("{}/bin", home),
        format!("{}/.cargo/bin", home),
        format!("{}/.deno/bin", home),
        format!("{}/.bun/bin", home),
        "/opt/homebrew/bin".to_string(),
        "/opt/homebrew/sbin".to_string(),
        "/usr/local/bin".to_string(),
        "/usr/local/sbin".to_string(),
    ]
    .into_iter()
    .filter(|p| std::path::Path::new(p).exists())
    .collect();

    if candidates.is_empty() {
        return;
    }

    let current = std::env::var("PATH").unwrap_or_default();
    let existing: std::collections::HashSet<&str> = current.split(':').collect();

    let prepend: Vec<&str> = candidates
        .iter()
        .map(|s| s.as_str())
        .filter(|p| !existing.contains(p))
        .collect();

    if prepend.is_empty() {
        return;
    }

    let merged = if current.is_empty() {
        prepend.join(":")
    } else {
        format!("{}:{}", prepend.join(":"), current)
    };

    std::env::set_var("PATH", merged);
}

#[cfg(not(unix))]
pub fn fix_path_from_login_shell() {}

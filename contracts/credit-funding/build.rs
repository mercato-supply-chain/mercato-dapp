fn main() {
    // The release WASM peaks at 768 B via `contribute` in wasm-stack-estimator.
    // Reserve a 4 KiB stack within one 64 KiB initial memory page.
    let target = std::env::var("TARGET").unwrap_or_default();
    if target.starts_with("wasm32") {
        println!("cargo:rustc-link-arg=-zstack-size=4096");
    }
}

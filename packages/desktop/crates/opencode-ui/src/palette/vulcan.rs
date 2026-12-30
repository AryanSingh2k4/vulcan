// Override chrome only. Source highlighting, diffs and status colours stay semantic.
use super::{Color, hex_or};

pub(super) fn chrome(name: &str, dark: bool, base: Color) -> Color {
    let (night, day) = match name {
        "background-bg-deep" => ("#1a1a1a", "#f0f0f4"),
        "background-bg-base" => ("#101010", "#fcfcfd"),
        "background-bg-layer-01" | "background-stronger" => ("#202020", "#f3f3f6"),
        "background-bg-layer-02" => ("#292929", "#e9e9ee"),
        "background-bg-layer-03" => ("#303030", "#dedee5"),
        "text-text-base" | "icon-icon-base" => ("#d6d6d6", "#222226"),
        "text-text-muted" | "icon-icon-muted" => ("#a3a3a3", "#57575f"),
        "text-text-faint" | "icon-icon-faint" => ("#929292", "#696972"),
        "border-border-base" => ("#363636", "#cfcfd5"),
        "border-border-muted" => ("#2c2c2c", "#dddde2"),
        "background-bg-icon-button-contrast" => ("#cecece", "#323238"),
        "text-text-accent" | "icon-icon-accent" => ("#c5c5c5", "#444455"),
        "background-bg-button-neutral" => ("#272727", "#efefef"),
        "background-bg-layer-04" => ("#353535", "#dcdcdc"),
        "border-border-strong" => ("#555555", "#bdbdbd"),
        "border-border-focus" => ("#a9a9a9", "#666666"),
        "text-text-accent-hover" | "icon-icon-accent-hover" => ("#ebebeb", "#303030"),
        _ => return base,
    };
    hex_or(if dark { night } else { day }, base)
}

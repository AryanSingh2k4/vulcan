// Override chrome only. Source highlighting, diffs and status colours stay semantic.
use super::{Color, hex_or};

pub(super) fn chrome(name: &str, dark: bool, base: Color) -> Color {
    let (night, day) = match name {
        "background-bg-deep" => ("#171719", "#efeff2"),
        "background-bg-base" => ("#101012", "#fafafc"),
        "background-bg-layer-01" | "background-stronger" => ("#1c1c20", "#f3f3f6"),
        "background-bg-layer-02" => ("#242429", "#e9e9ee"),
        "background-bg-layer-03" => ("#2e2e34", "#dedee5"),
        "text-text-base" | "icon-icon-base" => ("#e5e5e7", "#222226"),
        "text-text-muted" | "icon-icon-muted" => ("#ababb3", "#57575f"),
        "text-text-faint" | "icon-icon-faint" => ("#92929c", "#696972"),
        "border-border-base" => ("#35353b", "#cfcfd5"),
        "border-border-muted" => ("#2a2a30", "#dddde2"),
        "background-bg-icon-button-contrast" => ("#d8d8dc", "#323238"),
        "text-text-accent" | "icon-icon-accent" => ("#d1d1dc", "#444455"),
        _ => return base,
    };
    hex_or(if dark { night } else { day }, base)
}

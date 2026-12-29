// Override chrome only. Source highlighting, diffs and status colours stay semantic.
use super::{Color, hex_or};

pub(super) fn chrome(name: &str, dark: bool, base: Color) -> Color {
    let (night, day) = match name {
        "background-bg-deep" => ("#111115", "#f0f0f4"),
        "background-bg-base" => ("#09090b", "#fcfcfd"),
        "background-bg-layer-01" | "background-stronger" => ("#17171c", "#f3f3f6"),
        "background-bg-layer-02" => ("#202025", "#e9e9ee"),
        "background-bg-layer-03" => ("#29292f", "#dedee5"),
        "text-text-base" | "icon-icon-base" => ("#e6e6e9", "#222226"),
        "text-text-muted" | "icon-icon-muted" => ("#ababb3", "#57575f"),
        "text-text-faint" | "icon-icon-faint" => ("#92929c", "#696972"),
        "border-border-base" => ("#303036", "#cfcfd5"),
        "border-border-muted" => ("#25252b", "#dddde2"),
        "background-bg-icon-button-contrast" => ("#e6e6ea", "#323238"),
        "text-text-accent" | "icon-icon-accent" => ("#d1d1dc", "#444455"),
        _ => return base,
    };
    hex_or(if dark { night } else { day }, base)
}

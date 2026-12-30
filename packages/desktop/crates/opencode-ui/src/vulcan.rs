//! Vulcan's cut-metal lettering. Each glyph occupies a square on the same 40-unit grid.
//! Keeping the faces and chamfers separate lets both follow the active theme.
use crate::palette::Pal;
use rune::{El, Icon, el, icon, row};

pub static MARK: Icon = Icon {
    name: "vulcan-mark",
    view: 512.0,
    body: r#"<path fill="currentColor" d="M70 136h103l63 119-51 98z M194 371 325 121h112L286 404h-75z M198 136h73l-36 69z"/>"#,
};

macro_rules! cut {
    ($name:literal, $face:literal, $edge:literal) => {
        (
            Icon {
                name: concat!("vulcan-face-", $name),
                view: 40.0,
                body: concat!(r#"<path fill="currentColor" fill-rule="evenodd" d=""#, $face, r#""/>"#),
            },
            Icon {
                name: concat!("vulcan-edge-", $name),
                view: 40.0,
                body: concat!(r#"<path fill="currentColor" d=""#, $edge, r#""/>"#),
            },
        )
    };
}

static LETTERS: [(Icon, Icon); 6] = [
    cut!("v", "M1 5H12L18 18L13 29Z M14 35L28 5H39L25 35Z M15 5H24L19.5 14Z", "M1 5H12L18 18L13 29Z M15 5H24L19.5 14Z"),
    cut!("u", "M3 5H13V26H27V5H37V28L30 35H10L3 28Z", "M3 28L13 26H27L30 35H10Z"),
    cut!("l", "M4 5H14V26H37L33 35H4Z", "M4 35L14 26H37L33 35Z"),
    cut!("c", "M10 5H37L33 14H13V26H37L33 35H10L3 28V12Z", "M3 28L13 26H37L33 35H10Z"),
    cut!("a", "M3 35V12L10 5H37V35H27V26H13V35Z M13 13V19H27V13Z", "M3 35L13 26V35Z M27 26L37 35H27Z"),
    cut!("n", "M3 35V5H13L27 21V5H37V35H27L13 19V35Z", "M3 5L13 19V35H3Z M27 5H37V35L27 21Z"),
];

pub fn wordmark(k: f32, p: &Pal) -> El {
    reveal(k, p, 1.0)
}

pub fn reveal(k: f32, p: &Pal, progress: f32) -> El {
    let side = (34.0 * k).min(74.0);
    row()
        .size(234.0 * k, 42.0 * k)
        .dir(rune::Direction::Ltr)
        .role("img")
        .label_static("Vulcan")
        .center()
        .children(LETTERS.iter().enumerate().map(|(index, (face, edge))| {
            el().size(side, side)
                .opacity((progress * 2.0 - index as f32 / 5.0).clamp(0.0, 1.0))
                .child(icon(face, side).color(p.text))
                .child(icon(edge, side).absolute(0.0, 0.0).color(p.faint))
        }))
}

/// The service is independent of OpenCode credentials, projects, and plugin namespaces.
/// Its account is an English transcription mode and its password is the API key.
pub const VOICE_SERVICE: &str = "io.github.aryansingh2k4.vulcan/smallest-dictation";

pub const VOICE_MODES: &[(&str, &str)] = &[
    ("en", "English · Pulse Pro"),
    ("en-code", "English · Coding (Pulse)"),
    ("en-live", "English · Live (Pulse)"),
];

/// Previous releases stored a language code alongside the key. Keep the same secret
/// and interpret retired modes as English accuracy, never as live upload consent.
pub fn voice_index(account: &str) -> usize {
    VOICE_MODES.iter().position(|m| m.0 == account).unwrap_or(0)
}

/// Shared geometry, independent of the user's color and contrast theme.
pub const CONTROL: f32 = 9.0;
pub const MENU_ROW: f32 = 8.0;
pub const FLOATING: f32 = 14.0;

pub static COMMANDS: Icon = Icon {
    name: "vulcan-commands", view: 20.0,
    body: r#"<path d="M3 5l5 5-5 5M10 15h7" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>"#,
};
pub static WIDTH: Icon = Icon {
    name: "vulcan-width", view: 20.0,
    body: r#"<path d="M2 4v12M18 4v12M5 10h10M8 7l-3 3 3 3M12 7l3 3-3 3" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>"#,
};

/// The same thin rim sits around dialogs, navigation flyouts and inspector cards.
pub fn surface(body: El, p: &Pal, radius: f32) -> El {
    body.radius(radius).box_shadow(Pal::ring_in(p.border_muted))
}

pub fn tool(p: &Pal, key: &'static str, glyph: &'static Icon, label: &'static str, selected: bool) -> El {
    use crate::focus::FocusExt;
    row().key(key).role("button").label_static(label).help(label)
        .size(30.0, 30.0).center().radius(CONTROL).focus_inset(p)
        .fill(if selected { p.layer3 } else { rune::Color::TRANSPARENT })
        .hover(p.hover).press(p.pressed).hover_group_focus()
        .child(icon(glyph, 16.0).color(p.muted).group_color(p.text))
}

pub static BACK: Icon = Icon {
    name: "vulcan-back", view: 20.0,
    body: r#"<path d="M9 4l-6 6 6 6M3 10h14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>"#,
};
pub static FORWARD: Icon = Icon {
    name: "vulcan-forward", view: 20.0,
    body: r#"<path d="M11 4l6 6-6 6M3 10h14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>"#,
};
pub static HOME: Icon = Icon {
    name: "vulcan-home", view: 20.0,
    body: r#"<path d="M3 9l7-6 7 6v8h-5v-5H3z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>"#,
};

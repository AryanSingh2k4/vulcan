use crate::palette::Pal;
use rune::{El, TextStyle, icon, row, text};

pub static MARK: rune::Icon = rune::Icon {
    name: "vulcan-mark",
    view: 512.0,
    body: r#"<path fill="currentColor" d="M70 136h103l63 119-51 98z M194 371 325 121h112L286 404h-75z M198 136h73l-36 69z"/>"#,
};

pub fn wordmark(k: f32, p: &Pal) -> El {
    let size = (17.0 * k).min(38.0);
    row()
        .size(234.0 * k, 42.0 * k)
        .dir(rune::Direction::Ltr)
        .center()
        .gap(size * 0.12)
        .child(icon(&MARK, size * 1.6).color(p.text))
        .child(text("Vulcan").font(TextStyle::new(size, 530.0).lh(size * 1.25).tracking(-size * 0.04)).color(p.text))
}

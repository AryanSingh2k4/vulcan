//! Session navigation uses the same projected prompt IDs and panel launchers as the command menus.
use crate::{
    App,
    message_nav::{Cursor, MESSAGE_NAV, Seek},
    panels::SessionPane,
};
use opencode_feature_history::message_nav::{jump_to, row_prompt_id};
use opencode_kit::model::Message;
use opencode_ui::{
    focus::FocusExt,
    palette::Pal,
    style::{UI, UI_MED, UI_SMALL},
    vulcan::surface,
};
use rune::{El, Tx, col, el, icon, row, text};
use rune_theme_opencode::icons as ic;

pub(super) fn rail(s: &App, p: &Pal, id: &str) -> Option<El> {
    if s.narrow() || opencode_ui::style::hover_none() {
        return None;
    }
    let t = rune::Tracked::untracked(&s.transcripts).get(id)?;
    let nav = s.kernel.slots.get(&MESSAGE_NAV);
    let open = nav.rail.as_deref() == Some(id);
    let height = rune::memo::layout_with("timeline-stack", |r| r[3]).unwrap_or(500.0);
    if height < 128.0 {
        return None;
    }
    let limit = ((height - 96.0) / 30.0).clamp(1.0, 9.0) as usize;
    let selected = match &nav.cursor {
        Cursor::Selected {
            session, prompt, seek, ..
        } if session == id && *seek != Seek::Stale => Some(prompt.as_str()),
        _ => None,
    };
    let rows = session_view::timeline::rows(s, t);
    let inputs = (
        id,
        s.own_transcript_summary_version(id),
        rows.len(),
        rows.is_partial(),
        t.structural_rev(),
        p.theme,
        p.dark,
        p.generation,
        selected,
        limit,
        open,
    );
    Some(rune::memo("vulcan-prompts", inputs, || {
        // The projection omits reverted prompts. A user image can precede its text with the same ID.
        let mut recent = Vec::with_capacity(limit);
        for spec in rows.iter().rev() {
            let Some(mid) = row_prompt_id(t, &spec.content) else {
                continue;
            };
            if recent.last() == Some(&mid) {
                continue;
            }
            recent.push(mid);
            if recent.len() == limit {
                break;
            }
        }
        if recent.is_empty() {
            return el().size(0.0, 0.0);
        }
        let sid = id.to_owned();
        let mut dots = col().key("prompt-rail").w(24.0);
        let mut labels = surface(
            col().key("prompt-previews").w(280.0).padding(5.0).fill(p.layer1),
            p,
            13.0,
        );
        let mut messages = t.messages.iter().rev();
        let mut items = Vec::with_capacity(recent.len());
        for mid in recent.iter().copied() {
            let label = messages
                .find_map(|m| match m {
                    Message::User { id, text } if id == mid => {
                        Some(text.with_prefix_str(240, |v| v.split_whitespace().collect::<Vec<_>>().join(" ")))
                    }
                    _ => None,
                })
                .filter(|v| !v.is_empty())
                .unwrap_or_else(|| "Attachment".into());
            items.push((mid, label));
        }
        for (mid, label) in items.into_iter().rev() {
            let current = mid == selected.unwrap_or(recent[0]);
            let (session, target) = (id.to_owned(), mid.to_owned());
            let go = move |s: &mut App, tx: &mut Tx| {
                if s.active_session_id() == Some(session.as_str()) {
                    s.kernel.slots.get_mut(&MESSAGE_NAV).rail = None;
                    jump_to(s, &session, &target, tx);
                }
            };
            let dot = el()
                .size(6.0, 6.0)
                .radius(3.0)
                .fill(if current { p.text } else { p.muted.alpha(0.30) });
            dots = dots.child(
                row()
                    .key(format!("prompt-{mid}"))
                    .role("button")
                    .label(label.clone())
                    .w(24.0)
                    .h(12.0)
                    .center()
                    .radius(6.0)
                    .hover(p.hover)
                    .press(p.pressed)
                    .focus_inset(p)
                    .preserve_focus_on_press(true)
                    .on_press(go.clone())
                    .child(dot),
            );
            if open {
                labels = labels.child(
                    row()
                        .key(format!("preview-{mid}"))
                        .role("button")
                        .label(label.clone())
                        .w_full()
                        .h(30.0)
                        .px(10.0)
                        .center_y()
                        .radius(8.0)
                        .hover_group_focus()
                        .hover(p.hover)
                        .press(p.pressed)
                        .focus_inset(p)
                        .preserve_focus_on_press(true)
                        .on_press(go)
                        .child(
                            text(label)
                                .font(UI)
                                .color(if current { p.text } else { p.muted })
                                .group_color(p.text)
                                .grow(1.0)
                                .shrink()
                                .min_w(0.0)
                                .truncate(),
                        ),
                );
            }
        }
        let body = row()
            .key("prompt-track")
            .center_y()
            .role("group")
            .label_static("Recent prompts")
            .on_hover_change(move |s: &mut App, inside, tx: &mut Tx| {
                let state = &mut s.kernel.slots.get_mut(&MESSAGE_NAV).rail;
                if inside {
                    *state = Some(sid.clone());
                } else if state.as_deref() == Some(sid.as_str()) {
                    *state = None;
                }
                tx.instant();
            })
            .child(dots)
            .children(open.then_some(labels));
        col()
            .pin(Some(2.0), Some(48.0), None, Some(32.0))
            .justify_center()
            .paint_order(2)
            .child(body)
    }))
}

fn action(p: &Pal, key: String, glyph: El, title: String) -> El {
    row()
        .key(key)
        .role("button")
        .label(title.clone())
        .h(34.0)
        .w_full()
        .center_y()
        .px(9.0)
        .gap(9.0)
        .radius(9.0)
        .hover(p.hover)
        .press(p.pressed)
        .focus_inset(p)
        .hover_group_focus()
        .child(glyph.color(p.muted).group_color(p.text))
        .child(
            text(title)
                .font(UI)
                .color(p.muted)
                .group_color(p.text)
                .shrink()
                .min_w(0.0)
                .truncate(),
        )
}

pub(super) fn with_overview(s: &App, p: &Pal, id: &str, page: El) -> El {
    let Some([w, h]) = rune::memo::layout_with("panel", |r| [r[2], r[3]]) else {
        return page;
    };
    if s.side_mounted() || s.settings_open() || w < 1060.0 || h < 480.0 || s.displayed_session(id) != Some(id) {
        return page;
    }
    let width = (w * 0.25).clamp(236.0, 320.0);
    let mut card = surface(
        col().key("session-overview").w(width).padding(6.0).fill(p.layer1),
        p,
        14.0,
    )
    .child(text("Overview").font(UI_MED).color(p.faint).mx(9.0).my(7.0));
    if let Some(reg) = s.resolve_side_region() {
        for &(plugin, ref desc, launch) in reg.launchers.iter().filter(|(_, d, _)| !d.opened).take(5) {
            let entry = desc.id;
            card = card.child(
                action(
                    p,
                    format!("overview-{plugin}-{entry}"),
                    icon(&desc.icon, 16.0),
                    desc.title.clone(),
                )
                .on_press(move |s: &mut App, tx: &mut Tx| launch.run(s, entry, SessionPane::Side, tx)),
            );
        }
    }
    card = card.child(
        action(
            p,
            "overview-plugins".into(),
            icon(&ic::EXTENSIONS, 16.0),
            opencode_i18n::t!("settings.extensions.tab.plugins").to_owned(),
        )
        .on_press(App::open_plugins_page),
    );
    let agents = s
        .sessions
        .iter()
        .filter(|info| info.parent.as_deref() == Some(id) && !info.is_archived())
        .take(3)
        .collect::<Vec<_>>();
    if !agents.is_empty() {
        card = card
            .child(el().w_full().h(1.0).my(5.0).fill(p.border_muted))
            .child(text("Subagents").font(UI_SMALL).color(p.faint).mx(9.0).my(4.0));
        for child in agents {
            let (parent, target, title, agent) = (
                id.to_owned(),
                child.id.to_string(),
                child.title.to_string(),
                child.agent.as_str().to_owned(),
            );
            card = card.child(
                action(
                    p,
                    format!("overview-agent-{target}"),
                    el().size(6.0, 6.0).radius(3.0).fill(p.muted),
                    title.clone(),
                )
                .on_press(move |s: &mut App, tx: &mut Tx| s.open_child(&parent, &target, &title, &agent, tx)),
            );
        }
    }
    row()
        .key("vulcan-workspace")
        .w_full()
        .grow(1.0)
        .shrink()
        .min_h(0.0)
        .child(page)
        .child(col().pt(12.0).pr(12.0).child(card))
}

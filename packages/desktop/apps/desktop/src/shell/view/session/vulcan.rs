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
    vulcan::{surface, tool},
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
    let limit = ((height - 126.0) / 30.0).clamp(1.0, 9.0) as usize;
    let selected = match &nav.cursor {
        Cursor::Selected {
            session, prompt, seek, ..
        } if session == id && *seek != Seek::Stale => Some(prompt.as_str()),
        _ => None,
    };
    let rows = session_view::timeline::rows(s, t);
    // Anchor to the rows drawn by the virtualizer. Never interpret an index from an
    // older projection after a revert, prepend or session switch.
    let anchor = if s.timeline_fx.ends.at_end(id) {
        None
    } else {
        s.timeline_fx.ends.recall.marks(id).drawn_rows()
            .filter(|(source, range)| std::rc::Rc::ptr_eq(source, &rows) && !range.is_empty())
            .map(|(_, range)| range.start)
    };
    let inputs = (
        id,
        s.own_transcript_summary_version(id),
        rows.len(),
        rows.is_partial(),
        t.structural_rev(),
        p.theme,
        p.dark,
        p.generation,
        (selected, anchor),
        limit,
        open,
    );
    Some(rune::memo("vulcan-prompts", inputs, || {
        // The projection omits reverted prompts. A user image can precede its text with the same ID.
        let mut recent = Vec::with_capacity(limit);
        let end = anchor.map_or(rows.len(), |index| (index + 1).min(rows.len()));
        let mut current = selected;
        if let Some(index) = anchor {
            let shown = (0..end).rev().filter_map(|i| rows.get(i)).find_map(|spec| row_prompt_id(t, &spec.content));
            current = current.or(shown);
            // Include a few later prompts when scrolling up, keeping the viewport in context.
            for spec in (index + 1..rows.len()).filter_map(|i| rows.get(i)) {
                if recent.len() >= limit / 2 { break; }
                if let Some(mid) = row_prompt_id(t, &spec.content)
                    && shown != Some(mid) && recent.last() != Some(&mid)
                {
                    recent.push(mid);
                }
            }
            recent.reverse();
        }
        for spec in (0..end).rev().filter_map(|i| rows.get(i)) {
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
            let current = mid == current.unwrap_or(recent[0]);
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
                let time = opencode_kit::model::user_created(mid)
                    .filter(|t| *t > 0)
                    .map(|t| format!("{:02}:{:02} UTC", t / 3600000 % 24, t / 60000 % 60));
                labels = labels.child(
                    row()
                        .key(format!("preview-{mid}"))
                        .role("button")
                        .label(label.clone())
                        .help(label.clone())
                        .gap(6.0)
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
                        )
                        .children(time.map(|time| text(time).font(UI_SMALL).color(p.faint))),
                );
            }
        }
        if open {
            labels = labels.child(
                action(p, "all-prompts".into(), icon(&ic::MAGNIFYING_GLASS, 14.0), "Search all messages".into())
                    .on_press(|s: &mut App, tx: &mut Tx| {
                        s.kernel.slots.get_mut(&MESSAGE_NAV).rail = None;
                        s.open_jump_dialog(tx);
                    }),
            );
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

fn section(p: &Pal, key: &'static str, title: String, bit: u8, folds: u8) -> El {
    let collapsed = folds & bit != 0;
    row().key(key).w_full().h(30.0).px(9.0).radius(8.0).center_y().gap(7.0)
        .role("button").label(title.clone()).focus_inset(p).hover(p.hover).press(p.pressed)
        .help(if collapsed { "Expand section" } else { "Collapse section" })
        .child(icon(&ic::CHEVRON_DOWN, 14.0).color(p.muted)
            .icon_rotation(if collapsed { -std::f32::consts::FRAC_PI_2 } else { 0.0 }))
        .child(text(title).font(UI_SMALL).color(p.muted))
        .on_press(move |s: &mut App, _: &mut Tx| s.change_settings(|settings| settings.overview_folds ^= bit))
}

pub(super) fn with_overview(s: &App, p: &Pal, id: &str, page: El) -> El {
    let Some([w, h]) = rune::memo::layout_with("panel", |r| [r[2], r[3]]) else {
        return page;
    };
    if s.settings_open() || w < 720.0 || h < 320.0 || s.displayed_session(id) != Some(id) {
        return page;
    }
    let hidden = s.settings.overview_hidden;
    let toggle = tool(p, "toggle-overview", &ic::LAYOUT_RIGHT, if hidden { "Show overview" } else { "Hide overview" }, false)
        .on_press(|s: &mut App, _: &mut Tx| s.change_settings(|settings| settings.overview_hidden = !settings.overview_hidden));
    let mut workspace = row().key("vulcan-workspace").w_full().grow(1.0).shrink().min_h(0.0);
    // Keep session shortcuts reachable after collapsing the full project sidebar.
    if !*s.sidebar_open && s.shows_sidebar() && !s.narrow() && w >= 720.0 {
        let rail = col().key("compact-navigation").w(44.0).pt(54.0).pb(12.0).gap(6.0).items_center()
            .child(tool(p, "compact-new", &ic::PLUS, opencode_i18n::t!("command.session.new"), false)
                .on_press(|s: &mut App, tx: &mut Tx| { s.new_session(tx); }))
            .child(tool(p, "compact-commands", &opencode_ui::vulcan::COMMANDS, "Command palette", false)
                .help_keys(crate::keymap::Bind::Palette.keycaps())
                .on_press(App::open_command_search))
            .child(tool(p, "compact-automations", &crate::automations::CLOCK, opencode_i18n::t!("automations.title"), false)
                .on_press(|s: &mut App, tx: &mut Tx| crate::automations::toggle(s, tx)))
            .child(tool(p, "compact-plugins", &ic::EXTENSIONS, opencode_i18n::t!("settings.extensions.tab.plugins"), false)
                .on_press(App::open_plugins_page))
            .child(el().grow(1.0))
            .child(tool(p, "compact-settings", &ic::SLIDERS, "Settings", false)
                .on_press(|s: &mut App, _: &mut Tx| s.open_settings()));
        workspace = workspace.child(rail);
    }
    let workspace = workspace.child(page);
    if s.side_mounted() || w < 1060.0 || h < 480.0 { return workspace; }
    if hidden {
        return workspace.child(col().pt(12.0).pr(8.0).child(toggle));
    }
    let folds = s.settings.overview_folds;
    let width = match s.settings.overview_width {
        0 => (w * 0.25).clamp(236.0, 320.0),
        width => f32::from(width).clamp(236.0, 400.0).min(w * 0.34),
    };
    let resize = tool(p, "resize-overview", &opencode_ui::vulcan::WIDTH, "Cycle overview width", false)
        .on_press(|s: &mut App, _: &mut Tx| s.change_settings(|settings| {
            settings.overview_width = match settings.overview_width { 0 => 360, 360 => 236, _ => 0 };
        }));
    let mut card = surface(
        col().key("session-overview").w(width).padding(6.0).fill(p.layer1),
        p,
        14.0,
    )
    .child(row().w_full().center_y().pl(9.0)
        .child(text("Overview").font(UI_MED).color(p.text).grow(1.0))
        .child(resize).child(toggle));
    let changes = crate::files::split::ready_module(s).map(|m| (m.diff_totals)(s, id));
    let tools = match changes {
        Some((files, add, del)) if files > 0 => format!("{files} files  +{add}  −{del}"),
        _ => "Workspace".into(),
    };
    card = card.child(section(p, "overview-tools", tools, 1, folds));
    if folds & 1 == 0 {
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
    }
    let agents = s
        .sessions
        .iter()
        .filter(|info| info.parent.as_deref() == Some(id) && !info.is_archived())
        .collect::<Vec<_>>();
    if !agents.is_empty() {
        card = card
            .child(el().w_full().h(1.0).my(5.0).fill(p.border_muted))
            .child(section(p, "overview-agents", format!("Subagents  {}", agents.len()), 2, folds));
        if folds & 2 == 0 {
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
                    el().size(6.0, 6.0).radius(3.0).fill(if s.session_busy(child.id.as_str()) { p.accent } else { p.faint })
                        .help(if s.session_busy(child.id.as_str()) { "Running" } else { "Idle" }),
                    title.clone(),
                )
                .on_press(move |s: &mut App, tx: &mut Tx| s.open_child(&parent, &target, &title, &agent, tx)),
            );
        }
    }
    }
    let todos = s.shown_todos(id);
    if !todos.is_empty() {
        use crate::todos::Status;
        let done = todos.iter().filter(|t| t.status == Status::Completed).count();
        let total = todos.iter().filter(|t| t.status != Status::Cancelled).count();
        card = card.child(el().w_full().h(1.0).my(5.0).fill(p.border_muted))
            .child(section(p, "overview-tasks", format!("Tasks  {done}/{total}"), 4, folds));
        if folds & 4 == 0 {
            for todo in todos {
                let (mark, ink) = match todo.status {
                    Status::Completed => ("✓", p.muted),
                    Status::Cancelled => ("×", p.faint),
                    Status::InProgress => ("◐", p.text),
                    Status::Pending => ("○", p.muted),
                };
                card = card.child(row().w_full().px(10.0).py(5.0).gap(9.0)
                    .child(text(mark).font(UI).color(ink))
                    .child(text(todo.content).font(UI).color(ink).shrink().min_w(0.0).wrap()));
            }
        }
    }
    let shell = col().w(width).max_h(h - 26.0).min_h(0.0).shrink();
    let scroll = session_view::scroller::scroller("overview-scroll").build::<App>(p, shell, card);
    workspace.child(col().pt(12.0).pr(12.0).child(scroll))
}

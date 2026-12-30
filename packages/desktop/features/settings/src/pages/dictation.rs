//! Smallest.ai settings. Only the selected mode and status return from the OS store.
use std::sync::Arc;

use crate::{SettingsJob, host::SettingsHost};
use opencode_ui::{
    focus::FocusExt,
    palette::Pal,
    popup::PopupHost,
    style::{UI, UI_MED, UI_SMALL},
    vulcan::{VOICE_MODES, VOICE_SERVICE},
};
use rune::{El, SecretInput, Tx, col, credentials::Credentials, edit::SecretString, row, secret_input, text};

#[derive(Default)]
pub struct State {
    pub(super) input: SecretInput,
    words: rune::TextEdit,
    mode: usize,
    saved: Option<usize>,
    phase: Phase,
}

#[derive(Default)]
enum Phase {
    #[default]
    Idle,
    Busy,
    Notice(&'static str),
    Error(&'static str),
}

#[derive(Clone, Debug)]
enum Operation {
    Load,
    Save(usize, Arc<SecretString>),
    Remove,
}

#[derive(Clone, Debug)]
pub struct Request {
    store: Credentials,
    op: Operation,
}

const STORE_ERROR: &str = "Windows Credential Manager is unavailable. Check your Windows account and try again.";
const KEY_ERROR: &str = "Paste just your Smallest.ai API key, without spaces or a Bearer prefix.";

impl Request {
    /// Runs on a worker. A mode-only change reuses the stored key without exposing it in the UI.
    pub fn execute(self) -> Result<(Option<usize>, &'static str), &'static str> {
        if !self.store.is_persistent() {
            return Err(STORE_ERROR);
        }
        let read = || self.store.read(VOICE_SERVICE).map_err(|_| STORE_ERROR);
        match self.op {
            Operation::Load => match read()? {
                Some(item) => {
                    let index = opencode_ui::vulcan::voice_index(item.account());
                    Ok((Some(index), "Smallest.ai is enabled. Remove the key to return to Hex."))
                }
                None => Ok((None, "Using Hex if installed. Save a key to enable cloud dictation.")),
            },
            Operation::Remove => {
                self.store.delete(VOICE_SERVICE).map_err(|_| STORE_ERROR)?;
                Ok((None, "Key removed. Hex is available again if installed."))
            }
            Operation::Save(index, key) => {
                let write = |bytes: &[u8]| {
                    self.store
                        .write(VOICE_SERVICE, VOICE_MODES[index].0, bytes)
                        .map_err(|_| STORE_ERROR)
                };
                if key.is_empty() {
                    let old = read()?.ok_or(KEY_ERROR)?;
                    write(old.secret())?;
                } else {
                    key.expose_secret(|value| {
                        let key = value.trim();
                        if key.is_empty() || key.len() > 2560 || !key.bytes().all(|c| c.is_ascii_graphic()) {
                            return Err(KEY_ERROR);
                        }
                        write(key.as_bytes())
                    })?;
                }
                Ok((
                    Some(index),
                    "Saved in Windows Credential Manager. Use the microphone to dictate.",
                ))
            }
        }
    }
}

impl State {
    pub fn complete(&mut self, result: Result<(Option<usize>, &'static str), &'static str>) {
        self.phase = match result {
            Ok((index, message)) => {
                self.saved = index;
                self.mode = index.unwrap_or_default();
                Phase::Notice(message)
            }
            Err(why) => Phase::Error(why),
        };
    }
}

fn dispatch(host: &mut dyn SettingsHost, op: Operation) {
    let state = &mut host.settings_pages_mut().dictation;
    if matches!(state.phase, Phase::Busy) {
        return;
    }
    state.phase = Phase::Busy;
    host.spawn_job(SettingsJob::Dictation(Request {
        store: Credentials::system(),
        op,
    }));
}

pub(super) fn load(host: &mut dyn SettingsHost) {
    let words = rune::TextEdit::new(&host.settings().voice_input.1);
    host.settings_pages_mut().dictation.words = words;
    dispatch(host, Operation::Load);
}

fn save(host: &mut dyn SettingsHost) {
    let state = &mut host.settings_pages_mut().dictation;
    let op = Operation::Save(state.mode, Arc::new(state.input.take_secret()));
    dispatch(host, op);
}

fn vocabulary(host: &mut dyn SettingsHost, _: &mut Tx) {
    let state = &mut host.settings_pages_mut().dictation;
    let words = state.words.text.trim().to_owned();
    let entries = words.split(',').map(str::trim).filter(|w| !w.is_empty());
    if entries.clone().count() > 12 || entries.clone().any(|word| {
        word.len() > 32 || !word.bytes().all(|c| c.is_ascii_alphanumeric() || b" ._+-".contains(&c))
    }) {
        state.phase = Phase::Error("Use up to 12 English terms, each up to 32 letters, numbers, spaces or . _ + -");
        return;
    }
    let words = entries.collect::<Vec<_>>().join(", ");
    state.words = rune::TextEdit::new(&words);
    state.phase = Phase::Notice("Vocabulary saved for Coding and Live.");
    crate::change_settings(host, |s| s.voice_input.1 = words);
}

fn pick(host: &mut dyn SettingsHost, id: &str, _: &mut Tx) {
    let state = &mut host.settings_pages_mut().dictation;
    if let Some(index) = VOICE_MODES.iter().position(|item| item.0 == id) {
        state.mode = index;
        state.phase = Phase::Notice("Choose Save to use this mode.");
    }
}

pub(super) fn section<H: SettingsHost + PopupHost + 'static>(s: &H, p: &Pal) -> El {
    let state = &s.settings_pages().dictation;
    let busy = matches!(state.phase, Phase::Busy);
    let (message, ink) = match state.phase {
        Phase::Idle => ("Choose a mode and enter a Smallest.ai API key.", p.muted),
        Phase::Busy => ("Accessing Windows Credential Manager…", p.muted),
        Phase::Notice(msg) => (msg, p.muted),
        Phase::Error(msg) => (msg, p.danger),
    };
    let mode = super::select(
        s,
        p,
        "voice-mode",
        "Dictation mode",
        VOICE_MODES
            .iter()
            .map(|&(key, title)| (key.to_owned(), title.to_owned()))
            .collect(),
        VOICE_MODES[state.mode].0,
        pick,
    )
    .disabled(busy);
    let hint = if state.saved.is_some() {
        "Key saved · paste to replace"
    } else {
        "Smallest.ai API key"
    };
    let input = secret_input(&state.input, UI)
        .key("voice-key")
        .label_static("Smallest.ai API key")
        .single_line()
        .color(p.text)
        .placeholder(hint, p.faint)
        .caret(p.text, p.selection)
        .selection_style(p.field_selection)
        .grow(1.0)
        .shrink()
        .min_w(0.0)
        .h(30.0)
        .disabled(busy)
        .on_secret_edit(|host: &mut H| &mut host.settings_pages_mut().dictation.input)
        .on_submit(|host: &mut H, _: &mut Tx| save(host));
    let field = row()
        .key("voice-secret")
        .h(36.0)
        .px(10.0)
        .grow(1.0)
        .shrink()
        .min_w(0.0)
        .center_y()
        .radius(8.0)
        .fill(p.bg_base)
        .box_shadow(Pal::ring_in(if state.input.is_focused() {
            p.v2.border_focus
        } else {
            p.border
        }))
        .child(input);
    let button = |key: &'static str, label: &'static str| {
        row()
            .key(key)
            .role("button")
            .label_static(label)
            .h(34.0)
            .px(12.0)
            .center()
            .radius(8.0)
            .fill(p.layer3)
            .hover(p.hover)
            .press(p.pressed)
            .focus_inset(p)
            .disabled(busy)
            .child(text(label).font(UI_MED).color(p.text))
    };
    let actions = row()
        .w_full()
        .gap(8.0)
        .center_y()
        .flex_wrap()
        .child(field)
        .child(button("voice-save", "Save").on_press(|host: &mut H, _: &mut Tx| save(host)))
        .children(state.saved.map(|_| {
            button("voice-remove", "Remove").on_press(|host: &mut H, _: &mut Tx| {
                host.settings_pages_mut().dictation.input.clear_and_hide();
                dispatch(host, Operation::Remove);
            })
        }));
    let microphone = super::select(
        s, p, "voice-input-device", "Microphone",
        vec![("default".into(), "Windows default".into()), ("calls".into(), "Communications device".into())],
        if s.settings().voice_input.0 { "calls" } else { "default" },
        |host, id, _| crate::change_settings(host, |s| s.voice_input.0 = id == "calls"),
    );
    let words = super::filter_input_face(p, "voice-words", "Comma-separated terms", &state.words)
        .on_edit(|host: &mut H| &mut host.settings_pages_mut().dictation.words)
        .on_submit(|host: &mut H, tx: &mut Tx| vocabulary(host, tx));
    let card = col().w_full().padding(16.0).gap(12.0).radius(14.0).fill(p.layer1).box_shadow(Pal::ring_in(p.border_muted))
        .child(text("Pulse Pro and Coding send audio to Smallest.ai when you finish. Live sends audio as you speak. Esc cancels but cannot recall audio already sent. Limit 5 minutes.").font(UI).color(p.muted).wrap())
        .child(row().w_full().center_y().justify_between().flex_wrap().gap(8.0)
            .child(text("English transcription").font(UI_MED).color(p.text)).child(mode))
        .child(text("Use Pulse Pro for accuracy, Coding for developer vocabulary or Live for immediate previews. Click Stop to edit before sending.").font(UI_SMALL).color(p.muted).wrap())
        .child(row().w_full().center_y().justify_between().flex_wrap().gap(8.0)
            .child(text("Microphone").font(UI_MED).color(p.text)).child(microphone))
        .child(actions)
        .children((state.mode != 0).then(|| col().w_full().gap(6.0)
            .child(text("Optional vocabulary · Sent to Smallest.ai with every Coding and Live request. Leave out secrets.").font(UI_SMALL).color(p.muted).wrap())
            .child(row().w_full().gap(8.0).center_y()
                .child(row().grow(1.0).shrink().min_w(0.0).h(36.0).px(10.0).center_y().radius(9.0).fill(p.bg_base)
                    .box_shadow(Pal::ring_in(if state.words.focused { p.v2.border_focus } else { p.border })).child(words))
                .child(button("voice-vocabulary", "Save terms").on_press(|h: &mut H, tx: &mut Tx| vocabulary(h, tx))))))

        .child(text(message).font(UI).color(ink).wrap().role("status"));
    super::section(p, "settings-dictation", Some("Dictation · Smallest.ai"), card)
}

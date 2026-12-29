//! Smallest.ai settings. Only the selected language and status return from the OS store.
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
    /// Runs on a worker. A language-only change reuses the stored key without exposing it in the UI.
    pub fn execute(self) -> Result<(Option<usize>, &'static str), &'static str> {
        if !self.store.is_persistent() {
            return Err(STORE_ERROR);
        }
        let read = || self.store.read(VOICE_SERVICE).map_err(|_| STORE_ERROR);
        match self.op {
            Operation::Load => match read()? {
                Some(item) => {
                    let index = VOICE_MODES
                        .iter()
                        .position(|m| m.0 == item.account())
                        .ok_or("Unknown language. Save your key again.")?;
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
    dispatch(host, Operation::Load);
}

fn save(host: &mut dyn SettingsHost) {
    let state = &mut host.settings_pages_mut().dictation;
    let op = Operation::Save(state.mode, Arc::new(state.input.take_secret()));
    dispatch(host, op);
}

fn pick(host: &mut dyn SettingsHost, id: &str, _: &mut Tx) {
    let state = &mut host.settings_pages_mut().dictation;
    if let Some(index) = VOICE_MODES.iter().position(|item| item.0 == id) {
        state.mode = index;
        state.phase = Phase::Notice("Choose Save to use this language.");
    }
}

pub(super) fn section<H: SettingsHost + PopupHost + 'static>(s: &H, p: &Pal) -> El {
    let state = &s.settings_pages().dictation;
    let busy = matches!(state.phase, Phase::Busy);
    let (message, ink) = match state.phase {
        Phase::Idle => ("Choose a language and enter a Smallest.ai API key.", p.muted),
        Phase::Busy => ("Accessing Windows Credential Manager…", p.muted),
        Phase::Notice(msg) => (msg, p.muted),
        Phase::Error(msg) => (msg, p.danger),
    };
    let mode = super::select(
        s,
        p,
        "voice-mode",
        "Dictation language",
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
    let card = col().w_full().padding(16.0).gap(12.0).radius(14.0).fill(p.layer1).box_shadow(Pal::ring_in(p.border_muted))
        .child(text("With a saved key, stopping sends audio to Smallest.ai. Press Esc while recording to discard it. The mic stops after 5 minutes. Choose Stop to transcribe.").font(UI).color(p.muted).wrap())
        .child(row().w_full().center_y().justify_between().flex_wrap().gap(8.0)
            .child(text("Language").font(UI_MED).color(p.text)).child(mode))
        .child(text("Pulse Pro for general English. Coding boosts names like GitHub, TypeScript and Vulcan.").font(UI_SMALL).color(p.muted).wrap())
        .child(actions)
        .child(text(message).font(UI).color(ink).wrap().role("status"));
    super::section(p, "settings-dictation", Some("Dictation · Smallest.ai"), card)
}

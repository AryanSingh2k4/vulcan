//! Resolve credentials on the existing recording worker. Only an absent key selects Hex.
use hex_client::{Cmd, Heard, Problem};
use opencode_ui::vulcan::{VOICE_MODES, VOICE_SERVICE};
use rune::credentials::Credentials;
use std::sync::mpsc::Receiver;

pub(super) fn run(store: &Credentials, input: (bool, String), commands: &Receiver<Cmd>, heard: &mut dyn FnMut(Heard)) -> bool {
    let item = match store.read(VOICE_SERVICE) {
        Ok(None) => return false,
        Ok(Some(item)) => item,
        Err(_) => {
            heard(Heard::Failed(Problem::of("Could not read Windows Credential Manager.")));
            return true;
        }
    };
    let mode = VOICE_MODES[opencode_ui::vulcan::voice_index(item.account())].0;
    let key = std::str::from_utf8(item.secret())
        .ok()
        .filter(|s| !s.is_empty() && s.bytes().all(|c| c.is_ascii_graphic()));
    if let Some(key) = key {
        hex_client::smallest::dictate(key, mode, input.0, &input.1, commands, heard);
    } else {
        heard(Heard::Failed(Problem::of(
            "Save your Smallest.ai key again in Preferences.",
        )));
    }
    true
}

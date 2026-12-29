//! One bounded, in-memory take. No WebSocket, disk recording, model, or idle worker.
//! https://docs.smallest.ai/models/speech-to-text/pre-recorded/quickstart
use crate::{Problem, STREAM_RATE};
use std::time::Duration;

const HEADER: usize = 44;
const MAX_BYTES: usize = STREAM_RATE as usize * 2 * 300;
const SILENCE: &str = "No speech detected. Check the default microphone and try again.";

#[cfg(windows)]
pub fn dictate(
    key: &str,
    language: &str,
    commands: &std::sync::mpsc::Receiver<crate::Cmd>,
    heard: &mut dyn FnMut(crate::Heard),
) {
    use crate::{Cmd, Heard, mic::Mic};
    use std::sync::mpsc::{RecvTimeoutError, TryRecvError};
    use std::time::Instant;

    if !matches!(commands.try_recv(), Err(TryRecvError::Empty)) {
        return heard(Heard::Failed(Problem::of(
            "Recording ended before the microphone was ready.",
        )));
    }
    let mic = match Mic::open() {
        Ok(mic) => mic,
        Err(problem) => return heard(Heard::Failed(problem)),
    };
    let started = Instant::now();
    let mut wav = vec![0u8; HEADER];
    heard(Heard::Ready);
    let mut stop = None;
    loop {
        let tick = Duration::from_millis(100);
        let wait = stop.map_or(tick, |at: Instant| {
            at.saturating_duration_since(Instant::now()).min(tick)
        });
        match commands.recv_timeout(wait) {
            Ok(Cmd::Cancel) | Err(RecvTimeoutError::Disconnected) => return,
            Ok(Cmd::Stop) => {
                stop.get_or_insert(Instant::now() + crate::TAIL);
            }
            Err(RecvTimeoutError::Timeout) => {}
        }
        if let Some(why) = mic.failure() {
            return heard(Heard::Failed(Problem::of(why)));
        }
        let samples = mic.take();
        if started.elapsed().as_secs() >= 300 || wav.len() + samples.len() * 2 > HEADER + MAX_BYTES {
            return heard(Heard::Failed(Problem::of(
                "Five-minute dictation limit reached. Recording discarded.",
            )));
        }
        for sample in samples {
            let pcm = (sample.clamp(-1.0, 1.0) * 32767.0).round() as i16;
            wav.extend_from_slice(&pcm.to_le_bytes());
        }
        if stop.is_some_and(|deadline| Instant::now() >= deadline) {
            break;
        }
    }
    drop(mic);
    if !matches!(commands.try_recv(), Err(TryRecvError::Empty)) {
        return;
    }
    let result = transcribe(key, language, &mut wav);
    // The UI also discards results belonging to a cancelled attempt or an old editor.
    if matches!(commands.try_recv(), Err(TryRecvError::Empty)) {
        heard(match result {
            Ok(words) => Heard::Words(words),
            Err(problem) => Heard::Failed(problem),
        });
    }
}

fn finish_wav(wav: &mut [u8]) -> Result<(), Problem> {
    let bytes = wav.len().saturating_sub(HEADER);
    if bytes > MAX_BYTES || bytes < STREAM_RATE as usize / 5 || !wav[HEADER..].iter().any(|&v| v != 0) {
        return Err(Problem::of(SILENCE));
    }
    let data = bytes as u32;
    wav[0..4].copy_from_slice(b"RIFF");
    wav[4..8].copy_from_slice(&(data + 36).to_le_bytes());
    wav[8..16].copy_from_slice(b"WAVEfmt ");
    wav[16..20].copy_from_slice(&16u32.to_le_bytes());
    wav[20..22].copy_from_slice(&1u16.to_le_bytes()); // signed PCM
    wav[22..24].copy_from_slice(&1u16.to_le_bytes()); // mono
    wav[24..28].copy_from_slice(&STREAM_RATE.to_le_bytes());
    wav[28..32].copy_from_slice(&(STREAM_RATE * 2).to_le_bytes());
    wav[32..34].copy_from_slice(&2u16.to_le_bytes());
    wav[34..36].copy_from_slice(&16u16.to_le_bytes());
    wav[36..40].copy_from_slice(b"data");
    wav[40..44].copy_from_slice(&data.to_le_bytes());
    Ok(())
}

fn transcribe(key: &str, language: &str, wav: &mut [u8]) -> Result<String, Problem> {
    finish_wav(wav)?;
    let model = if language == "en" { "pulse-pro" } else { "pulse" };
    let base = match language {
        "north_indic" | "multi-indic" | "multi-south-indic" | "bn" | "gu" | "kn" | "ml" | "mr" | "or" | "ta" | "te" => {
            "https://api.india.smallest.ai"
        }
        _ => "https://api.smallest.ai",
    };
    let agent = net_trust::build_agent(
        net_trust::agent_config_for(base)
            .max_redirects(0)
            .http_status_as_error(false)
            .timeout_global(Some(Duration::from_secs(25)))
            .build(),
    );
    let mut response = agent
        .post(format!("{base}/waves/v1/stt/?model={model}&language={language}"))
        .header("Authorization", &format!("Bearer {key}"))
        .header("Content-Type", "application/octet-stream")
        .send(&*wav)
        .map_err(|_| Problem::of("Could not reach Smallest.ai. Check the connection and try again."))?;
    let why = match response.status().as_u16() {
        200..=299 => None,
        401 | 403 => Some("Smallest.ai rejected the key or model. Check Dictation in Preferences."),
        402 => Some("Check the credit balance on your Smallest.ai account."),
        429 => Some("Smallest.ai rate limit reached. Try again later."),
        400 | 422 => Some("Smallest.ai rejected the recording. Check the language in Preferences."),
        413 => Some("Audio too long. Try a shorter recording."),
        _ => Some("Smallest.ai could not transcribe this recording. Try again later."),
    };
    if let Some(message) = why {
        return Err(Problem::of(message));
    }
    // Never show provider response bodies or transport diagnostics in the composer.
    let invalid = || Problem::of("Invalid transcription response from Smallest.ai.");
    let body = response
        .body_mut()
        .with_config()
        .limit(256 * 1024)
        .read_to_vec()
        .map_err(|_| invalid())?;
    let result: serde_json::Value = serde_json::from_slice(&body).map_err(|_| invalid())?;
    if result["status"].as_str().is_some_and(|status| status != "success") {
        return Err(invalid());
    }
    let words = result["transcription"].as_str().ok_or_else(invalid)?.trim();
    if words.is_empty() {
        return Err(Problem::of(SILENCE));
    }
    Ok(words.to_owned())
}

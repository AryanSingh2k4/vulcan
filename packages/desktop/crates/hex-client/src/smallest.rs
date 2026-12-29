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
    let mut previous = 0.0_f32;
    let mut filtered = 0.0_f32;
    let mut meter = None;
    let mut capped = false;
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
        let seconds = started.elapsed().as_secs();
        let remaining = (MAX_BYTES + HEADER - wav.len()) / 2;
        let count = samples.len().min(remaining);
        let mut energy = 0.0_f32;
        for &sample in &samples[..count] {
            // A one-pole high pass near 70 Hz at 16 kHz removes DC and microphone rumble.
            filtered = 0.973 * (filtered + sample - previous);
            previous = sample;
            energy += filtered * filtered;
            let pcm = (filtered.clamp(-1.0, 1.0) * 32767.0).round() as i16;
            wav.extend_from_slice(&pcm.to_le_bytes());
        }
        if seconds >= 300 || count == remaining {
            capped = true;
            break;
        }
        let rms = (energy / count.max(1) as f32).sqrt();
        let bars = ((rms.max(1e-6).log10() + 3.2) * 3.0).clamp(0.0, 8.0) as u8;
        if meter != Some((seconds, bars)) && stop.is_none() {
            meter = Some((seconds, bars));
            heard(Heard::Level {
                seconds: seconds as u16,
                bars,
            });
        }
        if stop.is_some_and(|deadline| Instant::now() >= deadline) {
            break;
        }
    }
    drop(mic);
    if capped && stop.is_none() {
        // Keep the take private until the user chooses Stop or Cancel.
        heard(Heard::Level { seconds: 300, bars: 0 });
        if !matches!(commands.recv(), Ok(Cmd::Stop)) {
            return;
        }
    }
    if !matches!(commands.try_recv(), Err(TryRecvError::Empty)) {
        return;
    }
    let result = match prepare(&mut wav) {
        Err(problem) => Err(problem),
        Ok(()) if !matches!(commands.try_recv(), Err(TryRecvError::Empty)) => return,
        Ok(()) => transcribe(key, language, &mut wav),
    };
    // The UI also discards results belonging to a cancelled attempt or an old editor.
    if matches!(commands.try_recv(), Err(TryRecvError::Empty)) {
        heard(match result {
            Ok(words) => Heard::Words(words),
            Err(problem) => Heard::Failed(problem),
        });
    }
}

/// Trim only the edges of the take. Preserve pauses and keep 250 ms around speech.
/// Gain is fixed for the entire clip so the background does not surge between words.
fn prepare(wav: &mut Vec<u8>) -> Result<(), Problem> {
    const FRAME: usize = STREAM_RATE as usize / 50 * 2;
    let mut first = None;
    let mut end = 0;
    let mut peak = 0_i32;
    for (i, frame) in wav[HEADER..].chunks(FRAME).enumerate() {
        let mut power = 0_i64;
        for pair in frame.chunks_exact(2) {
            let value = i32::from(i16::from_le_bytes([pair[0], pair[1]]));
            power += i64::from(value * value);
            peak = peak.max(value.abs());
        }
        // Reject near-digital silence without a speech gate on individual words.
        if power > 16 * 16 * (frame.len() / 2) as i64 {
            first.get_or_insert(i * FRAME);
            end = i * FRAME + frame.len();
        }
    }
    let pad = STREAM_RATE as usize / 2;
    let start = first.ok_or_else(|| Problem::of(SILENCE))?.saturating_sub(pad);
    let stop = (HEADER + end + pad).min(wav.len());
    wav.copy_within(HEADER + start..stop, HEADER);
    wav.truncate(stop - start);
    if peak < 16384 {
        let gain = (24576.0 / peak as f32).min(4.0);
        for pair in wav[HEADER..].chunks_exact_mut(2) {
            let value = i16::from_le_bytes([pair[0], pair[1]]);
            pair.copy_from_slice(&((value as f32 * gain).round() as i16).to_le_bytes());
        }
    }
    Ok(())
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
    // Pulse supports keyword boosting. Pulse Pro uses its own English decoder.
    let (language, model, hints) = match language {
        "en" => ("en", "pulse-pro", ""),
        "en-code" => (
            "en",
            "pulse",
            "&keywords=Vulcan:1,OpenCode:1,GitHub:1,TypeScript:1,JavaScript:1,Python:1,Rust:1,API:1,CLI:1,JSON:1,React:1,localhost:1,frontend:1,backend:1",
        ),
        other => (other, "pulse", ""),
    };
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
        .post(format!("{base}/waves/v1/stt/?model={model}&language={language}{hints}"))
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

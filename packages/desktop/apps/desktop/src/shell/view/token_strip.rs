//! Native session telemetry. The tracked second clock only ticks for visible views.
use std::cell::RefCell;

use rune::{El, Tracked, Tx, el, row, text};
use sysinfo::System;

use super::{App, Pal, UI_SMALL};
use crate::plugin_host::services::session::last_usage_for;

#[derive(Default)]
enum Sample {
    #[default]
    Waiting,
    Ready {
        at: i64,
        system: System,
        cpu: Option<f32>,
    },
}

impl Sample {
    fn read(&mut self, now: i64) -> (Option<f32>, Option<f32>) {
        if matches!(self, Self::Waiting) {
            let Ok(mut system) = System::new() else {
                return (None, None);
            };
            system.refresh_cpu_usage();
            system.refresh_memory();
            *self = Self::Ready {
                at: now,
                system,
                cpu: None,
            };
        }
        let Self::Ready { at, system, cpu } = self else {
            return (None, None);
        };
        if *at != now {
            system.refresh_cpu_usage();
            system.refresh_memory();
            *cpu = (!system.cpus().is_empty()).then(|| system.global_cpu_usage());
            *at = now;
        }
        let total = system.total_memory();
        (
            *cpu,
            (total > 0).then(|| 100.0 * system.used_memory() as f32 / total as f32),
        )
    }
}

thread_local! {
    static SAMPLE: RefCell<Sample> = const { RefCell::new(Sample::Waiting) };
}

fn meter(p: &Pal, name: &str, value: Option<f32>, compact: bool) -> El {
    let label = value.map_or_else(|| format!("{name} —"), |v| format!("{name} {v:.0}%"));
    let item = row()
        .gap(5.0)
        .center_y()
        .child(text(label).font(UI_SMALL).color(p.muted));
    if compact {
        return item;
    }
    item.child(track(p, value.unwrap_or_default()))
}

fn track(p: &Pal, percent: f32) -> El {
    let w = 36.0 * percent.clamp(0.0, 100.0) / 100.0;
    row()
        .size(36.0, 4.0)
        .radius(2.0)
        .fill(p.border_muted)
        .children((w > 0.0).then(|| el().size(w, 4.0).radius(2.0).fill(p.icon_muted)))
}

pub(super) fn view(s: &App, p: &Pal, id: Option<&str>) -> El {
    let now = s.now_second_ms();
    // Split panes can leave a phone-sized composer in a wide desktop window.
    let compact = s.narrow() || rune::memo::layout_with("token-strip", |r| r[2] < 580.0).unwrap_or(true);
    let (cpu, ram) = SAMPLE.with(|slot| slot.borrow_mut().read(now));
    let usage = id.and_then(|id| {
        let info = s.session_untracked(id)?;
        last_usage_for(s, info, Tracked::untracked(&s.transcripts).get(id)).and_then(|(step, _)| step.tokens().map(|counts| (step, counts)))
    });
    let mut strip = row()
        .key("token-strip")
        .w_full()
        .min_h(28.0)
        .flex_wrap()
        .center()
        .gap(if compact { 6.0 } else { 14.0 })
        .role("button")
        .help("Open token history · Cache lifetime is estimated from the last prompt")
        .on_press(|s: &mut App, tx: &mut Tx| {
            s.run_command("usage.tokens", tx);
        });
    let total = usage.map(|(_, k)| k.input + k.output + k.reasoning + k.cache_read + k.cache_write);
    let title = total.map_or_else(|| "Tokens".to_owned(), |n| format!("Last step · {n} tokens"));
    let mut count = text(title).font(UI_SMALL).color(p.accent);
    if let Some((_, k)) = usage {
        count = count.help(format!(
            "Latest step\nUncached input  {}\nCache read  {}\nCache write  {}\nOutput  {}\nReasoning  {}",
            k.input, k.cache_read, k.cache_write, k.output, k.reasoning
        ));
    }
    strip = strip.child(count);
    if let Some((a, k)) = usage {
        let evidence = a.cold.as_ref().and_then(|cold| cold.cache);
        let (fresh, read, write) = evidence.map_or((k.input, k.cache_read, k.cache_write), |e| (e.input, e.read, e.write));
        let input = fresh.saturating_add(read).saturating_add(write);
        let rate = (input > 0 && (evidence.is_some() || read > 0 || write > 0))
            .then(|| 100.0 * read as f32 / input as f32);
        let key = a.model.as_ref().map(|m| format!("{}:{}", m.provider, m.id));
        let mut detail = format!(
            "{}\nLatest request · {} fresh · {} read · {} written",
            key.as_deref().unwrap_or("Unknown model"), fresh, read, write
        );
        if let Some(e) = evidence {
            if let Some(delta) = e.savings {
                let label = if delta < 0.0 { "extra cost" } else { "savings" };
                detail.push_str(&format!("\nEstimated {label} at catalog rates  ${:.5}", delta.abs()));
            }
            if e.requested_ms > 0 {
                detail.push_str(&format!("\nRequested lifetime  {}s", e.requested_ms / 1000));
            }
        } else if rate.is_none() {
            detail.push_str("\nNo cache counters available for this step.");
        }
        let age = now.saturating_sub(a.created).max(0) as u64;
        let mut tiers = [0u64; 4];
        if let Some(e) = evidence {
            tiers = e.tiers;
        }
        let mut observed = None;
        let mut partial = false;
        for (count, ms) in tiers.into_iter().zip([300_000_u64, 3_600_000, 1_800_000, 43_200_000]) {
            if count == 0 { continue; }
            let left = ms.saturating_sub(age).div_ceil(1000);
            detail.push_str(&format!("\nReported {} min tier · {} tokens", ms / 60000, count));
            if a.created > 0 {
                detail.push_str(&format!(" · ~{}:{:02} left", left / 60, left % 60));
            }
            if age < ms {
                observed = Some(observed.map_or(ms, |old: u64| old.min(ms)));
            } else {
                partial = true;
            }
        }
        let ttl = if tiers.iter().any(|n| *n > 0) {
            observed.or(Some(0))
        } else if let Some(e) = evidence.filter(|e| e.requested_ms > 0) {
            Some(e.requested_ms)
        } else {
            let configured = key.as_ref().and_then(|key| s.composer_ext.pickers.catalog_untracked().models.cache_ms(key));
            if configured.is_some() {
                detail.push_str("\nLifetime from model settings");
                configured
            } else if a.model.as_ref().is_some_and(|m| m.provider.as_str() == "anthropic") {
                detail.push_str("\nAssuming Anthropic's default 5 min lifetime");
                Some(300_000)
            } else {
                None
            }
        };
        let (label, remaining) = match ttl {
            _ if read == 0 && write == 0 && rate.is_none() => ("Unknown".into(), None),
            _ if read == 0 && write == 0 => ("No hit".into(), None),
            Some(ms) if a.created > 0 && now >= a.created && age < ms => {
                let left = (ms - age).div_ceil(1000);
                let state = if partial { "Partial" } else { "Warm" };
                (format!("~{state} {}:{:02}", left / 60, left % 60), Some(100.0 * (ms - age) as f32 / ms as f32))
            }
            Some(_) if a.created > 0 && now >= a.created => ("~Cold".into(), Some(0.0)),
            _ if read > 0 => ("Hit · TTL ?".into(), None),
            _ => ("Write · TTL ?".into(), None),
        };
        detail.push_str("\nTiming is estimated from step start. Providers can evict or refresh prefixes.");
        strip = strip.child(meter(p, "Cache", rate, compact).help(detail.clone()))
            .child(text(label).font(UI_SMALL).color(p.muted).help(detail));
        if let Some(value) = remaining
            && !compact
        {
            strip = strip.child(track(p, value));
        }
    }
    strip
        .child(meter(p, "CPU", cpu, compact))
        .child(meter(p, "RAM", ram, compact))
}

// Token volume is independent of account spending limits. All views use the same UTC days.
const ui = require("@opencode/ui");
const DAY = 86400000;
/** @type {Color[]} */
const colors = ["surface-3", "#b4e7cd", "#69ce99", "#2ca870", "#137349"];
const monthsShort = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function history(end, rows) {
    const byDate = new Map();
    for (const item of rows) byDate.set(item.date, item.tokens);
    const days = [];
    for (let i = end - 364; i <= end; i++) {
        const date = new Date(i * DAY).toISOString().slice(0, 10);
        days.push({ date, value: byDate.get(date) || 0 });
    }
    return days;
}

function caption(label) {
    return ui.text(label, { size: 12, color: "text-muted" });
}

function button(key, label, active, onPress) {
    return ui.button({ key, text: label, size: "small", variant: active ? "contrast" : "neutral", onPress });
}

function tiles(days, first, label, narrow) {
    const peak = days.reduce((n, d) => Math.max(n, d.value), 0);
    const weeks = Math.ceil((days.length + first) / 7);
    const gap = narrow ? 1 : 3;
    const size = narrow ? (weeks > 14 ? 4 : 10) : (weeks > 14 ? 12 : 20);
    const rows = [];
    if (!narrow) {
        const headings = [ui.box({ w: 32 })];
        for (let w = 0; w < weeks;) {
            const day = days[Math.max(0, w * 7 - first)];
            const month = day.date.slice(5, 7);
            let span = 1;
            while (w + span < weeks && days[(w + span) * 7 - first].date.slice(5, 7) === month) span++;
            const name = span > 2 ? monthsShort[Number(month) - 1] : "";
            headings.push(ui.box({ w: span * (size + gap) - gap }, [caption(name)]));
            w += span;
        }
        rows.push(ui.row({ gap }, headings));
    }
    for (let r = 0; r < 7; r++) {
        const cells = [ui.box({ w: 32 }, [caption(["Mon", "", "Wed", "", "Fri", "", "Sun"][r])])];
        for (let i = r - first; i < weeks * 7 - first; i += 7) {
            const day = days[i];
            if (!day) {
                cells.push(ui.box({ w: size, h: Math.max(10, size) }));
                continue;
            }
            const level = day.value > 0 ? Math.ceil(4 * Math.sqrt(day.value / peak)) : 0;
            const help = label(day);
            cells.push(ui.box({ key: day.date, w: size, h: Math.max(10, size), radius: 2, fill: colors[level], help, label: help }));
        }
        rows.push(ui.row({ gap, h: Math.max(16, size), align: "center" }, cells));
    }
    rows.push(ui.row({ gap: 5, align: "center" }, [
        caption("Less"),
        ...colors.map(fill => ui.box({ w: 10, h: 10, radius: 2, fill })),
        caption("More"),
    ]));
    return ui.col({ key: "calendar-" + days.length, gap: 4 }, rows);
}

function register(ctx, { I18n, Server, Servers, Dialog, System }) {
    const Layout = ctx.GetService("Layout");
    const changed = ctx.CreateSignal();
    let state = { phase: "closed" };

    function update(next) {
        state = next;
        changed.Fire();
    }

    function load() {
        const end = Math.floor(System.Now() / DAY);
        const pending = { phase: "loading", server: Servers.Current() };
        update(pending);
        task.spawn(async () => {
            const from = (end - 364) * DAY;
            const path = "/api/experimental/session/stats?timezone=UTC&tools=none&from=" + from;
            let data;
            try {
                const res = await Server.RequestAsync("GET", path, null, { timeout: 45 });
                if (res.ok && res.json) data = res.json.data || res.json;
            } catch (_) {
                // The dialog keeps a retry action for transport failures.
            }
            if (state !== pending || pending.server !== Servers.Current()) return;
            if (!data || !Array.isArray(data.dailyTokens)) {
                update({ phase: "error", message: data ? "Update the server to load daily token history." : "Could not load token history." });
                return;
            }
            update({ phase: "ready", end, days: history(end, data.dailyTokens), range: 365, mode: "Tiles", hover: null });
        });
    }

    function render(s, narrow) {
        if (s.phase === "loading") return ui.row({ key: "loading", gap: 10 }, [ui.loader({}), caption("Loading token history…")]);
        if (s.phase !== "ready") return ui.row({ key: "error", gap: 12 }, [caption(s.message || "History unavailable"), button("retry", "Try again", false, load)]);
        const days = s.days.slice(365 - s.range);
        const total = days.reduce((n, d) => n + d.value, 0);
        const label = d => d.date + "   ·   " + I18n.Number(d.value) + " tokens";
        const active = days.filter(d => d.value > 0).length;
        const peak = days.reduce((best, d) => d.value > best.value ? d : best, days[0]);
        const metric = (title, value) => ui.col({ grow: 1, gap: 6 }, [
            caption(title),
            ui.text(value, { size: 16, weight: "medium" }),
        ]);
        const controls = [];
        for (const mode of ["Tiles", "Line", "Bars"]) {
            controls.push(button(mode, mode, mode === s.mode, () => update({ ...s, mode, hover: null })));
        }
        const ranges = [];
        for (const range of [30, 90, 365]) {
            ranges.push(button("range-" + range, range + "d", range === s.range, () => update({ ...s, range, hover: null })));
        }
        const chart = s.mode === "Tiles" ? tiles(days, (s.end - s.range + 4) % 7, label, narrow) : ui.chart({
            key: s.mode + s.range,
            kind: s.mode === "Line" ? "line" : "bar",
            w: "full", height: 194,
            hoveredIndex: s.hover,
            labels: days.map(d => d.date.slice(5)),
            series: [{ name: "Tokens", values: days.map(d => d.value), color: "#2ca870" }],
            onHover: e => {
                const hover = e && typeof e.index === "number" ? e.index : null;
                if (state === s && hover !== s.hover) update({ ...s, hover });
            },
        });
        return ui.col({ key: "history", w: "full", gap: 18 }, [
            (narrow ? ui.col : ui.row)({ w: "full", gap: 8 }, [
                ui.row({ gap: 6 }, controls),
                ui.spacer({ grow: 1 }),
                ui.row({ gap: 6 }, ranges),
            ]),
            ui.col({ gap: 4 }, [
                ui.text(I18n.Number(total) + " tokens", { size: 26, weight: "medium" }),
                caption(days[0].date + "   –   " + days[days.length - 1].date + " UTC   ·   All projects"),
            ]),
            !narrow && ui.row({ w: "full", gap: 16, px: 16, py: 12, radius: 8, fill: "surface-3" }, [
                metric("Active days", active + " / " + s.range),
                metric("Daily average", I18n.Number(Math.round(total / s.range))),
                metric(peak.value ? "Peak · " + peak.date : "Peak day", I18n.Number(peak.value)),
            ]),
            chart,
            caption(s.hover != null && days[s.hover] ? label(days[s.hover]) : "Today   ·   " + label(days[days.length - 1])),
            caption("Includes input, output, reasoning, cache reads and cache writes."),
            ui.row({ w: "full", align: "center", gap: 12 }, [
                caption(total ? "Hover to inspect a day." : "No token usage recorded in this period."),
                ui.spacer({ grow: 1 }),
                button("refresh", "Refresh", false, load),
            ]),
        ]);
    }

    ctx.AddCommand({
        id: "tokens", title: "Token history", group: "View", slash: { name: "tokens" },
        run() { Dialog.Open("tokens"); load(); },
    });
    ctx.AddDialog({
        id: "tokens", title: "Token history", size: "x-large",
        render(v) {
            const narrow = Layout.Narrow();
            return v.Memo("tokens-report", changed.Version() + ":" + narrow, () => ui.col({ w: "full", gap: 16 }, [
                ui.dialogHeader({ title: "Token history", closeLabel: I18n.T("ui.common.close") }),
                ui.col({ w: "full", px: 24, pb: 24 }, [render(state, narrow)]),
            ]));
        },
        onDismiss() { state = { phase: "closed" }; },
    });
    Server.Connected.Connect(() => {
        if (state.phase !== "closed") load();
    });
}

module.exports = { register };

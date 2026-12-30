// Token volume is independent of account spending limits. All views use the same UTC days.
const ui = require("@opencode/ui");
const DAY = 86400000;
/** @type {Color[]} */
const colors = ["surface-3", "accent", "accent", "accent", "accent"];
const intensity = [1, .3, .52, .76, 1];
const monthsShort = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const categories = ["Uncached input", "Cache read", "Cache write", "Output", "Reasoning"];
/** @type {Color[]} */
const palette = ["#38b985", "#6398ed", "#ac82eb", "#edac49", "#e27884", "#8593a6"];

function bucket() {
    return { cost: 0, value: 0, parts: [0, 0, 0, 0, 0] };
}

function add(target, tokens, cost) {
    target.cost = target.cost !== null && typeof cost === "number" ? target.cost + cost : null;
    const parts = [tokens.input, tokens.cache.read, tokens.cache.write, tokens.output, tokens.reasoning];
    parts.forEach((n, i) => {
        target.parts[i] += n;
        target.value += n;
    });
}

function report(s, model) {
    const byDate = new Map();
    const groups = new Map();
    const total = bucket();
    for (let i = s.start; i <= s.end; i++) {
        const date = new Date(i * DAY).toISOString().slice(0, 10);
        byDate.set(date, { date, ...bucket() });
    }
    for (const row of s.rows) {
        const day = byDate.get(row.date);
        if (!day) continue;
        const id = row.modelID ? row.providerID + "/" + row.modelID : "Unattributed";
        if (s.provider && s.provider !== row.providerID) continue;
        if (!groups.has(id)) groups.set(id, { id, ...bucket() });
        add(groups.get(id), row.tokens, row.cost);
        if (model && id !== model) continue;
        add(day, row.tokens, row.cost);
        add(total, row.tokens, row.cost);
    }
    const models = Array.from(groups.values()).filter(m => m.value > 0).sort((a, b) => b.value - a.value);
    const days = Array.from(byDate.values());
    // Reuse the daily buckets instead of a second server scan on every filter change.
    const span = days.length >= 60 ? 30 : days.length >= 14 ? 7 : 1;
    let comparison = "";
    if (days.length >= span * 2) {
        const sum = part => part.reduce((n, d) => n + d.value, 0);
        const previous = sum(days.slice(-span * 2, -span));
        const latest = sum(days.slice(-span));
        if (previous) {
            const delta = 100 * (latest - previous) / previous;
            comparison = "Last " + (span === 1 ? "day" : span + " days") + " vs prior " + (delta > 0 ? "+" : "") + delta.toFixed(1) + "%";
        }
    }
    return { ...s, model, models, total, days, comparison, hover: null };
}

function donut(models, number, details, narrow) {
    const sum = models.reduce((n, m) => n + m.value, 0);
    if (!sum) return caption("No model usage recorded in this period.");
    const slices = models.slice(0, palette.length);
    if (models.length > palette.length) {
        const rest = models.slice(palette.length - 1);
        slices[palette.length - 1] = {
            id: "Other (" + rest.length + ")",
            value: rest.reduce((n, m) => n + m.value, 0),
            parts: categories.map((_, i) => rest.reduce((n, m) => n + m.parts[i], 0)),
        };
    }
    let angle = -Math.PI / 2;
    const shapes = slices.map((m, i) => {
        const startAngle = angle;
        angle += 2 * Math.PI * m.value / sum;
        return { kind: "arc", center: [80, 80], radius: 60, startAngle, endAngle: angle, stroke: palette[i], strokeWidth: 24 };
    });
    return (narrow ? ui.col : ui.row)({ w: "full", gap: 16, align: "center" }, [
        ui.canvas({ w: 160, h: 160, viewBox: [160, 160], shapes }),
        ui.col({ grow: 1, gap: 8 }, [
            caption("Model split  ·  " + number(sum) + " tokens"),
            ...slices.map((m, i) => ui.row({ gap: 8, align: "center", help: m.id + "\n" + details(m) }, [
                ui.box({ w: 10, h: 10, fill: palette[i], radius: 3 }),
                ui.text(m.id, { grow: 1, size: 12, truncate: true }),
                caption(number(m.value)),
                ui.text((100 * m.value / sum).toFixed(1) + "%", { size: 12, weight: "medium" }),
            ])),
        ]),
    ]);
}

function caption(label) {
    return ui.text(label, { size: 12, color: "text-muted" });
}

function button(key, label, active, onPress) {
    return ui.button({ key, text: label, size: "small", variant: active ? "contrast" : "neutral", onPress });
}

function tiles(days, first, label, narrow, settings, inspect) {
    const peak = days.reduce((n, d) => Math.max(n, d.value), 0);
    const weeks = Math.ceil((days.length + first) / 7);
    const gap = narrow ? 1 : settings ? 2 : 3;
    const size = narrow ? (weeks > 14 ? 4 : 10) : (weeks > 14 ? (settings ? 8 : 12) : 20);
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
            const height = Math.max(10, size);
            cells.push(ui.tooltip({ key: day.date, side: "top", w: size, h: height }, [
                ui.box({
                    key: "cell-" + day.date, w: size, h: height, radius: 2,
                    fill: colors[level], opacity: intensity[level], label: help,
                    onHover: e => { if (e.entered) inspect(i); },
                    onPress: () => inspect(i),
                }),
                ui.text(help, { size: 12 }),
            ]));
        }
        rows.push(ui.row({ gap, h: Math.max(16, size), align: "center" }, cells));
    }
    rows.push(ui.row({ gap: 5, align: "center" }, [
        caption("Less"),
        ...colors.map((fill, i) => ui.box({ opacity: intensity[i], w: 10, h: 10, radius: 2, fill })),
        caption("More"),
    ]));
    return ui.col({ key: "calendar-" + days.length, gap: 4 }, rows);
}

function register(ctx, { I18n, Server, Servers, Dialog, System }) {
    const Layout = ctx.GetService("Layout");
    const Sessions = ctx.GetService("Sessions");
    const Workspace = ctx.GetService("Workspace");
    function exportDays(s) {
        const csv = ["UTC date,Tokens,Uncached input,Cache read,Cache write,Output,Reasoning,Recorded USD"];
        for (const d of s.days) {
            csv.push([d.date, d.value, ...d.parts, d.cost === null || !d.value ? "" : d.cost.toFixed(6)].join(","));
        }
        task.spawn(async () => {
            try {
                await Workspace.SaveFileAsAsync("Vulcan-" + s.days[0].date + "-" + s.days[s.days.length - 1].date + ".csv", csv.join("\r\n"));
            } catch (_) {
                if (state === s) update({ ...s, exportError: true });
            }
        });
    }
    const changed = ctx.CreateSignal();
    let state = { phase: "closed" };

    function update(next) {
        state = next;
        changed.Fire();
    }

    function load(range = "365", mode = "Tiles", model = "", scope = "all", provider = "", context = null) {
        const session = context || Sessions.Routed();
        const filter = scope === "session" ? session && session.id : scope === "project" ? session && session.projectId : "";
        const today = Math.floor(System.Now() / DAY);
        const year = Number(range);
        const start = year > 365 ? Date.UTC(year, 0, 1) / DAY : today - year + 1;
        const end = year > 365 ? Math.min(today, Date.UTC(year + 1, 0, 1) / DAY - 1) : today;
        const pending = { phase: "loading", server: Servers.Current(), range, mode, scope, provider, context: session, model };
        update(pending);
        task.spawn(async () => {
            const path = "/api/experimental/session/stats?timezone=UTC&tools=none&from=" + start * DAY + "&to=" + (end + 1) * DAY + (filter ? "&" + scope + "=" + encodeURIComponent(filter) : "");
            let data;
            try {
                const res = await Server.RequestAsync("GET", path, null, { timeout: 45 });
                if (res.ok && res.json) data = res.json.data || res.json;
            } catch (_) {
                // Keep a retry action for transport failures.
            }
            if (state !== pending || pending.server !== Servers.Current()) return;
            if (!data || !Array.isArray(data.dailyUsage)) {
                update({ ...pending, phase: "error", message: data ? "Update the server to load model history." : "Could not load token history." });
                return;
            }
            if (scope !== "all" && (!filter || data[scope + "ID"] !== filter)) {
                update({ ...pending, scope: "all", phase: "error", message: "Server cannot verify this filter. Retry for all projects." });
                return;
            }
            const providers = Array.from(new Set(data.dailyUsage.map(row => row.providerID).filter(Boolean))).sort();
            const next = report({ ...pending, provider: providers.includes(provider) ? provider : "", providers, phase: "ready", start, end, rows: data.dailyUsage }, model);
            update(model && !next.models.some(m => m.id === model) ? report(next, "") : next);
        });
    }

    function render(s, narrow, settings = false) {
        if (s.phase === "loading" || s.phase === "closed") return ui.row({ key: "loading", gap: 10 }, [ui.loader({}), caption("Loading token history…")]);
        const refresh = () => load(s.range, s.mode, s.model, s.scope, s.provider, s.context);
        if (s.phase !== "ready") return ui.row({ key: "error", gap: 12 }, [caption(s.message), button("retry", "Try again", false, refresh)]);
        const { days, total } = s;
        const number = n => I18n.Number(n);
        const details = d => categories.map((name, i) => name + "  " + number(d.parts[i])).join("\n") +
            (typeof d.cost === "number" && d.value ? "\nRecorded USD  " + d.cost.toFixed(5) : "");
        const label = d => d.date + "   ·   " + number(d.value) + " tokens";
        const controls = ["Tiles", "Line", "Bars", "Models"].map(mode =>
            button(mode, mode, mode === s.mode, () => update({ ...s, mode, hover: null })));
        const periods = [1, 7, 30, 90, 365].map(n => ({ value: String(n), label: n === 1 ? "Today" : "Last " + n + " days" }));
        for (let y = new Date(System.Now()).getUTCFullYear(); y >= 2025; y--) periods.push({ value: String(y), label: String(y) });
        const chart = s.mode === "Models" ? donut(s.model ? s.models.filter(m => m.id === s.model) : s.models, number, details, narrow)
            : s.mode === "Tiles" ? tiles(days, (s.start + 3) % 7, d => label(d) + "\n" + details(d), narrow, settings, i => {
                if (state && state.days === days && state.hover !== i) update({ ...state, hover: i });
            }) : ui.chart({
            key: s.mode + s.range + s.model,
            kind: s.mode === "Line" && days.length > 1 ? "line" : "bar",
            w: "full", height: 194,
            hoveredIndex: s.hover,
            labels: days.map(d => d.date.slice(5)),
            series: [{ name: "Tokens", values: days.map(d => d.value), color: "accent" }],
            onHover: e => {
                const hover = e && typeof e.index === "number" ? e.index : null;
                if (state === s && hover !== s.hover) update({ ...s, hover });
            },
        });
        const day = days[s.hover] || days[days.length - 1];
        const active = days.filter(d => d.value > 0).length;
        const peak = days.reduce((best, d) => d.value > best.value ? d : best, days[0]);
        const prompt = total.parts[0] + total.parts[1] + total.parts[2];
        const hits = prompt ? "   ·   " + (100 * total.parts[1] / prompt).toFixed(1) + "% cached" : "";
        const spend = total.value && total.cost !== null ? "   ·   $" + total.cost.toFixed(4) + " recorded" : "";
        const scopes = [{ value: "all", label: "All projects" }];
        if (s.context && s.context.projectId) scopes.push({ value: "project", label: "This project" });
        if (s.context) scopes.push({ value: "session", label: "Current conversation" });
        return ui.col({ key: "history", w: "full", gap: 14 }, [
            (narrow ? ui.col : ui.row)({ w: "full", gap: 8 }, [
                ui.select({ key: "period", label: "Time period", value: s.range, options: periods, onChange: e => load(e.value, s.mode, s.model, s.scope, s.provider, s.context) }),
                ui.select({ key: "model", label: "Model", shrink: true, minW: 0, value: s.model || "*", options: [
                    { value: "*", label: "All models" },
                    ...s.models.map(m => ({ value: m.id, label: m.id })),
                ], onChange: e => update(report(s, e.value === "*" ? "" : e.value)) }),
                ui.spacer({ grow: 1 }),
                button("refresh", "Refresh", false, refresh),
            ]),
            (narrow ? ui.col : ui.row)({ w: "full", gap: 8 }, [
                ui.select({ key: "scope", label: "Scope", value: s.scope, options: scopes, onChange: e => load(s.range, s.mode, s.model, e.value, s.provider, s.context) }),
                ui.select({ key: "provider", label: "Provider", value: s.provider || "*", options: [
                    { value: "*", label: "All providers" },
                    ...s.providers.map(provider => ({ value: provider, label: provider })),
                ], onChange: e => update(report({ ...s, provider: e.value === "*" ? "" : e.value }, "")) }),
                ui.spacer({ grow: 1 }),
                button("export-days", "Export CSV", false, () => exportDays(s)),
            ]),
            s.exportError && caption("Could not save CSV. Check file permissions."),
            ui.col({ gap: 4 }, [
                ui.text(number(total.value) + " tokens", { size: 26, weight: "medium", help: details(total) }),
                caption(days[0].date + "   –   " + days[days.length - 1].date + " UTC" + hits + spend),
                !!s.comparison && caption(s.comparison),
            ]),
            !narrow && ui.row({ w: "full", gap: 10, px: 12, py: 10, radius: 8, fill: "surface-3" },
                categories.map((title, i) => ui.col({ grow: 1, gap: 4 }, [
                    caption(title), ui.text(number(total.parts[i]), { size: 14, weight: "medium" }),
                ]))),
            ui.row({ gap: 6 }, controls),
            chart,
            s.mode !== "Models" && ui.row({ gap: 8, w: "full" }, [
                ui.text(label(day), { size: 12, color: "text-muted", help: details(day) }),
                ui.spacer({ grow: 1 }),
                !narrow && caption(active ? active + (active === 1 ? " active day" : " active days") + "   ·   " + number(Math.round(total.value / days.length)) +
                    " / day   ·   Peak " + number(peak.value) + " on " + peak.date : "No usage this period"),
            ]),
        ]);
    }

    ctx.AddSettingsPage({
        id: "tokens", icon: "status", title: "Token history",
        description: "Review token usage by year and model across projects.",
        entries: [{ id: "tokens", title: "Token history", keywords: "cache usage models reasoning tokens year" }],
        render(v) {
            if (state.phase === "closed") task.defer(() => {
                if (state.phase === "closed") load("365", "Models");
            });
            const narrow = Layout.Narrow();
            return v.Memo("tokens-settings", changed.Version() + ":" + narrow, () => ui.col({ w: "full" }, [render(state, narrow, true)]));
        },
    });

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

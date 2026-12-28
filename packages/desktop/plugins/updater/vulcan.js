// Vulcan publishes only complete Windows builds. A manual download is always available.
const repo = "AryanSingh2k4/vulcan";
const releases = "https://github.com/" + repo + "/releases";

function create(ctx, build, enabled) {
    const Http = ctx.GetService("Http");
    const Toast = ctx.GetService("Toast");
    const current = build.split(".").map(Number);
    let offered = "";
    async function check(manual) {
        try {
            const r = await Http.FetchAsync({
                url: "https://api.github.com/repos/" + repo + "/releases/latest",
                headers: { "User-Agent": "Vulcan-Desktop" },
                timeout: 20,
            });
            const tag = r.ok && r.json && r.json.tag_name;
            const version = tag && /^v(\d+\.\d+\.\d+)(?:-vulcan\.\d+\.\d+)?$/.exec(tag);
            const match = version && /^Vulcan build (\d+)\.(\d+) /.exec(r.json.body || "");
            if (!match) throw new Error("Release not available");
            const newer = Number(match[1]) > current[0] ||
                (Number(match[1]) === current[0] && Number(match[2]) > current[1]);
            if (!newer) {
                if (manual) Toast.Info("Vulcan is up to date", "Build " + build);
                return;
            }
            if (!manual && offered === tag) return;
            offered = tag;
            Toast.Show({
                title: "Vulcan update available",
                description: r.json.name || tag,
                persistent: true,
                actions: [
                    { label: "Download", openUrl: releases + "/download/" + tag + "/Vulcan-" + version[1] + "-windows-x64-setup.exe" },
                    { label: "Release notes", openUrl: releases + "/tag/" + tag, variant: "secondary" },
                ],
            });
        } catch (_) {
            if (manual) Toast.Error("Could not check Vulcan releases", "Try again later.");
        }
    }
    function tick() {
        if (enabled()) task.spawn(() => check(false));
        task.delay(600, tick);
    }
    task.delay(15, tick);
    return () => task.spawn(() => check(true));
}

module.exports = { create };

<img src="packages/desktop/apps/desktop/assets/vulcan/wordmark.svg" width="280" alt="Vulcan">

# Vulcan

An independent Windows desktop build of OpenCode with [token history](packages/desktop/docs/token-history.md), model breakdowns, cache estimates and CPU and memory meters.

**[Download Vulcan for Windows x64](https://github.com/AryanSingh2k4/vulcan/releases/latest)** · [Builds](https://github.com/AryanSingh2k4/vulcan/actions/workflows/token-windows.yml)

Choose the installer or extract the entire portable ZIP. Both use the Vulcan profile. The builds have GitHub provenance attestations and no Windows Authenticode signature.

[![Vulcan desktop with project sidebar and chat](packages/desktop/docs/vulcan-session.png)](packages/desktop/docs/vulcan-draft.png)

Desktop previews using OpenCode’s sample data · [Recent prompts](packages/desktop/docs/vulcan-prompts.png) · [New conversation](packages/desktop/docs/vulcan-draft.png) · [Home](packages/desktop/docs/vulcan-home.png)


- **Navigation.** Conversations are grouped by project in the left sidebar. Use Home at the top of the sidebar to browse history or the folder button to open a project. An empty conversation is labeled Draft until you type. Switch back to top tabs in Settings → Preferences → Layout.
- **Versions.** Vulcan uses the stable OpenCode version for the app, release and downloads. Additional builds of the same version get a separate Vulcan build number. If you have build 2.1, run the new installer once to switch to the new release tags.
- **Side by side.** Starting with build 2.1, Vulcan has its own Start menu entry, installer, `vulcan://` links, background service and profile under `%APPDATA%\Vulcan`. It leaves the older OpenCode Dev installation alone. Sign in again to use paid providers. Project files, project configuration and system environment variables can still be shared.
- **Models.** Open the model picker and choose an available free model from OpenCode. Availability and limits are set by the provider.
- **Updates.** GitHub checks for stable upstream releases every six hours. A conflict or failure stops publication. For optional verified updates on quit, use the installer and sign in to the latest GitHub CLI installed in Program Files. Enable automatic checks and install on quit in Settings.
- **History.** Click the strip below the composer or open Settings → Token history. Counts come from the connected backend. A fresh Vulcan profile starts with empty history.

## Desktop navigation

Hover over the dots at the left of a conversation to preview up to nine recent prompts. Select a dot or a preview to jump to that message. The keyboard shortcuts **Ctrl+Alt+[** and **Ctrl+Alt+]** move between messages.

On wide windows, Overview shows available panel shortcuts and up to three direct subagents. It makes room for a panel when one opens. The project sidebar includes quick access to plugin settings, back, forward, search and Home.

## Voice dictation on Windows

1. Open **Settings → Preferences → Dictation · Smallest.ai**. Choose a language, paste your Smallest.ai API key and select **Save**. Vulcan stores it in Windows Credential Manager for this Windows account. The first transcription checks whether the service accepts the key.
2. Click the composer microphone to start. Click again to insert the transcript at the cursor. You can also hold **Ctrl+Shift+M** to talk and release to finish. Press **Esc** while recording to discard audio before upload. Pressing **Enter** while recording requests transcription and sends the prompt.
3. To switch languages, choose another and save with the key field blank. **Remove** deletes the stored credential and restores Hex if installed.

Vulcan uses [Pulse Pro for English and Pulse for multilingual speech](https://docs.smallest.ai/models/speech-to-text/quickstart). For developer vocabulary, choose **English · Coding (Pulse)**. This mode uses [keyword boosting](https://docs.smallest.ai/models/speech-to-text/features/keyword-boosting) with a fixed list of technical terms. It sends no project or prompt text. For Hindi mixed with English, choose **Hindi + English & North Indian**. Options marked **India** use Smallest’s India endpoint. Other options use its default endpoint.

Audio stays in memory until you finish. A level meter and timer show microphone activity. At five minutes, the mic stops and the recording waits for you to press Stop to transcribe or Esc to discard. Before upload Vulcan filters low-frequency rumble, trims near-silent edges and raises quiet levels by up to 12 dB. Vulcan sends one 16 kHz mono WAV directly to Smallest.ai for transcription. Text appears after the request completes. Cancelling after upload cannot retract audio. Internet access and Smallest.ai credits may be required. There is no local speech model or always-on audio stream.

## Upstream OpenCode documentation

The links and installation commands below are for the upstream project.

<p align="center">
  <a href="https://opencode.ai">
    <picture>
      <source srcset=".github/assets/logo-ornate-dark.svg" media="(prefers-color-scheme: dark)">
      <source srcset=".github/assets/logo-ornate-light.svg" media="(prefers-color-scheme: light)">
      <img src=".github/assets/logo-ornate-light.svg" alt="OpenCode logo">
    </picture>
  </a>
</p>
<p align="center">The open source AI coding agent.</p>
<p align="center">
  <a href="https://opencode.ai/discord"><img alt="Discord" src="https://img.shields.io/discord/1391832426048651334?style=flat-square&label=discord" /></a>
  <a href="https://www.npmjs.com/package/@opencode/cli"><img alt="npm" src="https://img.shields.io/npm/v/@opencode/cli?style=flat-square" /></a>
  <a href="https://github.com/anomalyco/opencode/actions/workflows/release.yml"><img alt="Build status" src="https://img.shields.io/github/actions/workflow/status/anomalyco/opencode/release.yml?style=flat-square&branch=dev" /></a>
</p>

<p align="center">
  <a href="README.md">English</a> |
  <a href="README.zh.md">简体中文</a> |
  <a href="README.zht.md">繁體中文</a> |
  <a href="README.ko.md">한국어</a> |
  <a href="README.de.md">Deutsch</a> |
  <a href="README.es.md">Español</a> |
  <a href="README.fr.md">Français</a> |
  <a href="README.it.md">Italiano</a> |
  <a href="README.da.md">Dansk</a> |
  <a href="README.ja.md">日本語</a> |
  <a href="README.pl.md">Polski</a> |
  <a href="README.ru.md">Русский</a> |
  <a href="README.bs.md">Bosanski</a> |
  <a href="README.ar.md">العربية</a> |
  <a href="README.no.md">Norsk</a> |
  <a href="README.br.md">Português (Brasil)</a> |
  <a href="README.th.md">ไทย</a> |
  <a href="README.tr.md">Türkçe</a> |
  <a href="README.uk.md">Українська</a> |
  <a href="README.bn.md">বাংলা</a> |
  <a href="README.gr.md">Ελληνικά</a> |
  <a href="README.vi.md">Tiếng Việt</a>
</p>

[![OpenCode Terminal UI](services/site/public/v1/docs/assets/lander/screenshot.png)](https://opencode.ai)

---

### Installation

```bash
# YOLO
curl -fsSL https://opencode.ai/v2/install | bash

# Package managers
npm i -g @opencode/cli@latest      # or bun/pnpm/yarn
brew install anomalyco/tap/opencode-v2 # macOS and Linux (recommended, always up to date)
brew install opencode              # macOS and Linux (official brew formula, updated less)
sudo pacman -S opencode            # Arch Linux (Stable)
paru -S opencode-beta              # Arch Linux (Latest from AUR)
mise use -g opencode               # Any OS
nix run github:anomalyco/opencode  # Nix
```

> [!TIP]
> Remove versions older than 0.1.x before installing.

### Desktop App (BETA)

OpenCode is also available as a desktop application. Download it from [opencode.ai/download](https://opencode.ai/download).

| Platform              | Download                           |
| --------------------- | ---------------------------------- |
| macOS (Apple Silicon) | `opencode-desktop-mac-arm64.dmg`   |
| macOS (Intel)         | `opencode-desktop-mac-x64.dmg`     |
| Windows               | `opencode-desktop-win-x64.exe`     |
| Linux                 | `.deb`, `.rpm`, or `.AppImage`     |

```bash
# macOS (Homebrew)
brew install --cask opencode-desktop
```

To build OpenCode (Rune) from source or try `dev` desktop builds, see [`packages/desktop`](./packages/desktop).

#### Installation Directory

The install script installs OpenCode to `$HOME/.opencode/bin`.

### Agents

OpenCode includes two built-in agents you can switch between with the `Tab` key.

- **build** - Default, full-access agent for development work
- **plan** - Read-only agent for analysis and code exploration
  - Denies file edits by default
  - Asks permission before running bash commands
  - Ideal for exploring unfamiliar codebases or planning changes

Also included is a **general** subagent for complex searches and multistep tasks.
This is used internally and can be invoked using `@general` in messages.

Learn more about [agents](https://opencode.ai/docs/agents).

### Documentation

For more info on how to configure OpenCode, [**head over to our docs**](https://opencode.ai/docs).

### Contributing

If you're interested in contributing to OpenCode, please read our [contributing docs](./CONTRIBUTING.md) before submitting a pull request.

### Building on OpenCode

If you are working on a project that's related to OpenCode and is using "opencode" as part of its name, for example "opencode-dashboard" or "opencode-mobile", please add a note to your README to clarify that it is not built by the OpenCode team and is not affiliated with us in any way.

---

**Join our community** [Discord](https://discord.gg/opencode) | [X.com](https://x.com/opencode)

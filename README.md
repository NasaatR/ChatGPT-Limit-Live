# ChatGPT Limit Live — 2.1.0

[![CI](https://github.com/NasaatR/ChatGPT-Limit-Live/actions/workflows/check.yml/badge.svg)](https://github.com/NasaatR/ChatGPT-Limit-Live/actions/workflows/check.yml)
![Release v2.1.0](https://img.shields.io/badge/release-v2.1.0-181818?style=flat-square&labelColor=353535)
![Chrome MV3](https://img.shields.io/badge/Chrome-Manifest%20V3-181818?style=flat-square&labelColor=353535)
![Dependencies Zero](https://img.shields.io/badge/dependencies-0-181818?style=flat-square&labelColor=353535)
![License MIT](https://img.shields.io/badge/license-MIT-181818?style=flat-square&labelColor=353535)

Track the **Work / Codex / Excel** allowance in the Chrome toolbar, popup and on-page widget. Compare accounts, see how long the remaining allowance might last and check when a **Full reset** expires. The extension reads the percentages supplied by ChatGPT. It never counts prompts, sends messages or uses a reset.

**[Download v2.1.0 ZIP](https://github.com/NasaatR/ChatGPT-Limit-Live/raw/refs/heads/main/downloads/ChatGPT-Limit-Live-v2.1.0.zip)** · [Install & Update](#install--update) · [Русская инструкция](README.ru.md) · [Round 2 verification](ASTRA_CHANGES_R2.md) · [Changelog](CHANGELOG.md) · [Research notes](RESEARCH.md)

## Compare profiles

1. Open ChatGPT and wait for the first reading. Switch accounts or workspaces in ChatGPT and wait for another reading. The popup compares profiles observed within the same Chrome session.
2. **Selected** marks the account supplying the detailed meters. **Live** identifies another fresh open tab. **Cached** shows the last reading and check time. If a window has already refreshed, the comparison shows a dash until a new reading arrives. The summary shortcut copies only the selected account.
3. **Settings → App → Compare profiles** clears the list when turned off. This switch applies to this browser session. Re-enabling it rebuilds comparisons from open tabs. Incognito tabs are excluded. Sign-out clears comparisons.

Each card uses a generic label such as **Personal**, **Work**, or **Profile**. A number distinguishes accounts in the same category. Up to six readings are retained in session storage for less than 48 hours. A cached profile can still show a ticking deadline while its percentage stays unchanged. Check the selected workspace before using a reset.

## Read the meters

- **Weekly** and **5 hours** are separate limits on the same pool. The short meter appears only when the server reports it. Additional limits stay separate. A toolbar badge can follow the weekly, five-hour or lowest remaining window. A question mark flags stale data.
- **GPT-6.3 Astra** and the **Fast 1.5x** speed indicator appear when recognized metadata is present. Speed never multiplies a percentage or a forecast. **Instant** is marked as zero usage of the shared pool. The displayed pool balance can reflect other work.
- **Recent** is the measured decline in percentage points per hour over the last 5–60 minutes. **Avg** uses the elapsed part of this window when there is enough data. A forecast shows approximate time to exhaustion or the time to the next automatic refresh if it comes first. Flat or stale samples do not produce a speculative ETA.
- **Saved resets** shows the server count, local **Use by** dates and a live countdown. The nearest upcoming full reset gains a clock and outline below 48 hours, then high contrast below 24 hours. An unknown deadline stays unknown. The advisor compares the deadline with each window’s projected exhaustion and automatic refresh. Choose **Settings → Widget → Burn rate and reset advice** to hide forecasts and hints.
- **Open Usage** opens [ChatGPT Usage](https://chatgpt.com/settings/usage). Review the workspace and confirm any action directly in ChatGPT. The read-only integration relies on undocumented response formats.
- **Light, dark and automatic themes** use equal RGB channels, full borders and non-color warning cues. RGB overrides remain editable and round-trip through backups.

---

## Controls & Shortcuts

| Where | Keys or Gesture | Action |
|---|---|---|
| Popup Overview | `C` / `R` | Copy status summary or request a refresh (5 s cooldown, physical keys on EN/RU layouts) |
| Popup Settings | `1` – `5` (top row or keypad) | Switch between **Widget**, **Colors**, **Hover**, **App**, and **Backup** |
| Tabs & Segmented Controls | `Arrows` / `Home` / `End` | Move selection and focus together |
| Any Slider | `Double-click`, `Delete`, or `Backspace` | Reset just that setting or RGB channel without disturbing sibling bounds |
| Exact Numeric Input | `Enter` or `Tab` · `Escape` | Commit exact value or restore previous value |
| Focused Page Widget | `Arrows`, `Shift + Arrows`, `Home` | Move by 10 px, move by 40 px, or dock to the default corner |
| Circle & Pill | `Enter` or `Space` · `Esc` | Pin hover details or expand a pill (`Tab` reaches Usage link, `Esc` dismisses & returns focus) |

Global shortcuts are automatically suspended while typing in inputs, composing text (IME), repeating keys, or holding modifiers. Animations honor `prefers-reduced-motion`.

---

## Settings & Numeric Bounds

Choose **Circle**, **Pill**, or **Toolbar only** in Overview. Sliders provide convenient rails, while exact numeric inputs dynamically expand beyond preset stops. Widgets and cards automatically fit within the visible viewport while retaining saved values.

| Setting | Default | Slider Rail | Exact Input Limits |
|---|---:|---|---|
| **Circle diameter** | `50 px` | `32–150 px` | `20 px` or larger |
| **Arc width** | `5 px` | `1–12 px` | `0.5 px` up to `floor(diameter / 4) / 2` |
| **Number size** | `34%` | `22–48%` | `10%` or larger (auto-fitted inside ring) |
| **Background opacity** | `100%` | `0–100%` | `0–100%` |
| **Warning / Critical** | `30%` / `10%` | `10–60%` / `5–30%` | `0–95%` / `0–90%` (`Critical <= Warning`, `0` disables) |
| **Hover text / width** | `14 px` / `300 px` | `12–20 px` / `240–420 px` | From `9 px` / `160 px` |
| **Hover delay** | `250 ms` | `0–1500 ms` | `0–2,147,483,647 ms` |
| **Refresh interval** | `30 s` | `30–300 s` | `30–2,147,483 s` (hidden tabs `>= 120 s`) |

---

## Backups & Privacy

**Settings → Backup** supports **Copy appearance**, **Copy all JSON**, **Paste clipboard**, **Paste / Edit JSON** (live pre-flight validation), **Export file** / **Import file** (up to 64 KB), **Undo**, and a **Personal default preset**. Appearance imports preserve language, corner, drag coordinates, badge source, and polling interval. Full backward compatibility with `v4`, `v5`, and `v6` backups inside the v1 envelope.

The manifest requests `storage` and `alarms`. Scripts run on `https://chatgpt.com/*`. Tokens stay in memory. A separate local polling cache holds readings and recent numeric samples keyed by a digest of the user and workspace. Writes retain up to eight entries from the last hour. Settings backups exclude usage, tokens, profile keys and identifiers. There is no external telemetry.

---

## Install & Update

1. Download and extract **[ChatGPT-Limit-Live-v2.1.0.zip](https://github.com/NasaatR/ChatGPT-Limit-Live/raw/refs/heads/main/downloads/ChatGPT-Limit-Live-v2.1.0.zip)** to a permanent folder.
2. Open `chrome://extensions` in Chrome 111+, enable **Developer mode**, click **Load unpacked**, and select the **`extension`** subfolder containing `manifest.json`.
3. Reload open `chatgpt.com` tabs and pin **ChatGPT Limit Live** in Chrome's toolbar.
4. To keep your settings during an update, replace files inside the same `extension` folder, click **Reload** on the extension card, and refresh open ChatGPT tabs. *(Export a full backup beforehand if desired.)*

---

## Development & Verification

Use Node.js 20+ and Python 3. The extension requires no runtime dependencies or build step.

```sh
npm run check
npm test
python package.py
```

The headless suite requires Playwright and Chromium. Set `CHROMIUM_PATH` to select a custom binary.

```sh
npm run test:browser
```

Verification covered 10 runtime scripts, 266 unit and integration tests, 120 base popup views and 24 paired-profile views. Chromium used synthetic responses and simulated extension APIs. See [test details and limits](ASTRA_CHANGES_R2.md).

Maintained by [NasaatR](https://github.com/NasaatR) · [Repository](https://github.com/NasaatR/ChatGPT-Limit-Live) · [MIT License](LICENSE). Unofficial, not affiliated with OpenAI.

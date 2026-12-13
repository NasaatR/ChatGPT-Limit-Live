# ChatGPT Limit Live — 2.3.1

[![CI](https://github.com/NasaatR/ChatGPT-Limit-Live/actions/workflows/check.yml/badge.svg)](https://github.com/NasaatR/ChatGPT-Limit-Live/actions/workflows/check.yml)
![Release v2.3.1](https://img.shields.io/badge/release-v2.3.1-181818?style=flat-square&labelColor=353535)
![Chrome MV3](https://img.shields.io/badge/Chrome-Manifest%20V3-181818?style=flat-square&labelColor=353535)
![Dependencies Zero](https://img.shields.io/badge/dependencies-0-181818?style=flat-square&labelColor=353535)
![License MIT](https://img.shields.io/badge/license-MIT-181818?style=flat-square&labelColor=353535)

Track the **Work / Codex / Excel** allowance in the Chrome toolbar, popup and on-page widget. Compare accounts, see how long the remaining allowance might last and check when a **Full reset** expires. The extension reads the percentages supplied by ChatGPT. It never counts prompts, sends messages or uses a reset.

**[Version 2.3.1](CHANGELOG.md)** · [Install & Update](#install--update) · [Русская инструкция](README.ru.md) · [Changelog](CHANGELOG.md) · [Research notes](RESEARCH.md)

## Compare profiles

1. Open ChatGPT and wait for the first reading. Switch accounts or workspaces in ChatGPT and wait for another reading. The popup compares profiles observed within the same Chrome session.
2. **Selected** marks the account supplying the detailed meters. **Live** identifies another fresh open tab. **Cached** shows the last reading and check time. If a window has already refreshed, the comparison shows a dash until a new reading arrives. The summary shortcut copies only the selected account.
3. **Settings → App → Compare profiles** clears the list when turned off. This switch applies to this browser session. Re-enabling it rebuilds comparisons from open tabs. Incognito tabs are excluded. Sign-out clears comparisons.

Each card uses a generic label such as **Personal**, **Work**, or **Profile**. A number distinguishes accounts in the same category. Up to six readings are retained in session storage for less than 48 hours. A cached profile can still show a ticking deadline while its percentage stays unchanged. Check the selected workspace before using a reset.

## Read the meters

- **Weekly** and **5 hours** are separate limits on the same pool. The short meter appears only when the server reports it. Additional limits stay separate. A toolbar badge can follow the weekly, five-hour or lowest remaining window. A question mark flags stale data.
- **Effort and speed.** Low, Medium, High, Max and Ultra use one to five dots. The cyan lightning badge denotes 1.5x speed. No cost multiplier is inferred. The extension recognizes usage metadata and visible composer controls. Missing or unknown values stay hidden.
- **Recent** is the measured decline in percentage points per hour over the last 5–60 minutes. **Avg** uses the elapsed part of this window when there is enough data. A forecast shows approximate time to exhaustion or the time to the next automatic refresh if it comes first. Flat or stale samples do not produce a speculative ETA. High, Max and Ultra need five minutes each at the same model and speed within the past hour. Gaps over ten minutes are excluded. The comparison uses the first limiting window. The ≥ mark indicates enough balance until refresh, and a dash indicates insufficient evidence. Concurrent tasks may affect the estimates.
- **Saved resets.** Each profile shows a live countdown. An amber deadline marks less than 48 hours, red marks less than 24 hours. The advisor checks the credit type and suggests a 15-to-5-minute lead before projected depletion or, if needed, expiry. If automatic renewal comes first, wait. Cached or stale profiles receive no recommendations. Use Settings → Widget to disable these estimates.
- **Open Usage** opens [ChatGPT Usage](https://chatgpt.com/settings/usage). Review the workspace and confirm any action directly in ChatGPT. The read-only integration relies on undocumented response formats.
- Neutral `R=G=B` surfaces, borders, and healthy rings. Purposeful accents activate when allowance drops low (amber warning, coral-red critical), on expiring saved resets, and on compact indicator dots/icons (Work/Personal dots, Ultra dots, 1.5x lightning). Optional **Low-limit glow** stays off by default and can be toggled in **Settings → Widget**. Custom ring and alert colors are preserved.

---

## Controls & Shortcuts

| Where | Keys or Gesture | Action |
|---|---|---|
| Popup | `S` / `O` | Settings / Overview in both layouts |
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

**Settings → Backup** supports **Copy appearance**, **Copy all JSON**, **Paste clipboard**, **Paste / Edit JSON** (live pre-flight validation), **Export file** / **Import file** (up to 64 KB), **Undo**, and a **Personal default preset**. Appearance imports preserve language, corner, drag coordinates, badge source, and polling interval. Full backward compatibility with `v4`, `v5`, and `v6` backups inside the v1 envelope. Clipboard access depends on browser policy. If access fails, use the JSON field.

The manifest requests `storage` and `alarms`. Scripts run on `https://chatgpt.com/*`. Tokens stay in memory. A separate local polling cache holds readings and recent numeric samples keyed by a digest of the user and workspace. Writes retain up to eight entries from the last hour. Settings backups exclude usage, tokens, profile keys and identifiers. There is no external telemetry.

---

## Install & Update

1. Extract the ZIP to a permanent folder and open the project directory.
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

See [verification, build details and limitations](ASTRA_CHANGES.md).

Maintained by [NasaatR](https://github.com/NasaatR) · [Repository](https://github.com/NasaatR/ChatGPT-Limit-Live) · [MIT License](LICENSE). Unofficial, not affiliated with OpenAI.

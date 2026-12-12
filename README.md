# ChatGPT Limit Live

[![CI](https://github.com/NasaatR/ChatGPT-Limit-Live/actions/workflows/check.yml/badge.svg)](https://github.com/NasaatR/ChatGPT-Limit-Live/actions/workflows/check.yml)
![Release v2.0.0](https://img.shields.io/badge/release-v2.0.0-181818?style=flat-square&labelColor=353535)
![Chrome MV3](https://img.shields.io/badge/Chrome-Manifest%20V3-181818?style=flat-square&labelColor=353535)
![Dependencies Zero](https://img.shields.io/badge/dependencies-0-181818?style=flat-square&labelColor=353535)
![License MIT](https://img.shields.io/badge/license-MIT-181818?style=flat-square&labelColor=353535)

Chrome MV3 extension displaying the shared **Work / Codex / Excel** allowance on ChatGPT — in the Chrome toolbar, popup, and floating on-page widget — with **Weekly** and **5-hour** windows, **GPT-6.3 Astra** / **Fast 1.5x** context, expiring **Saved resets** countdowns, strict pure `R=G=B` monochrome rendering, and account isolation.

**[Download v2.0.0 ZIP](https://github.com/NasaatR/ChatGPT-Limit-Live/raw/refs/heads/main/downloads/ChatGPT-Limit-Live-v2.0.0.zip)** · [Русская инструкция](README.ru.md) · [Round 1 verification](ASTRA_CHANGES.md) · [Changelog](CHANGELOG.md) · [Research notes](RESEARCH.md)

> **Scope:** Displays server-reported percentages for the selected account's shared **Work / Codex / Excel** pool (`/backend-api/wham/usage`, `/backend-api/wham/rate-limit-reset-credits`). Plain Chat and Instant do not draw from this pool. No prompts are counted locally. Unofficial, MIT-licensed, unpacked ZIP install.

---

## Preview

| Popup Overview | Settings & Live Preview | On-Page Dual Circles & Hover Card |
|---|---|---|
| ![Popup Overview](assets/popup-overview.png) | ![Settings Live Preview](assets/popup-settings.png) | ![On-Page Dual Circles & Hover Card](assets/widget-hover.png) |

---

## Read the Meters

- **Unified Work / Codex / Excel Pool:** **Weekly** and **5 hours** show separate windows on the same shared pool. The 5-hour mini widget appears only when the server reports an explicit 5-hour window; weekly-only accounts stay on a single meter. Separate additional limits remain separate.
- **GPT-6.3 Astra & Fast 1.5x Context:** Displayed when allowlisted metadata is present in the usage payload. **Fast 1.5x** describes response speed only — percentages, thresholds, and pacing are never rescaled locally.
- **Saved Resets & Expiry Urgency:** Shows the server count, nearest deadlines first, local **Use by** timestamp, and countdown. Recognized full resets localize as **Full reset (Weekly + 5 hr)** / **Полный сброс (неделя + 5 ч)**. Below **48 hours** a clock icon and subtle highlight appear; below **24 hours** the countdown switches to high-contrast urgency. Expired and unknown dates have explicit labels, and the toolbar picks the nearest upcoming deadline.
- **Open Usage:** Opens [ChatGPT Usage](https://chatgpt.com/settings/usage) to verify your workspace and confirm any reset directly in ChatGPT. The extension is strictly read-only and never consumes resets.
- **Pure `R=G=B` Monochrome:** Dark, Light, and Auto themes render strictly neutral monochrome surfaces, full borders (zero colored left accent bars), grayscale badges, and non-color warning cues (`!` / `!!`, underline/dashed indicators). Custom RGB values stay editable and survive export/import losslessly.
- **Pace Marker & Toolbar Badge:** Linear time marker and steady-rate forecast on meters, plus configurable **Toolbar badge** (`Weekly (7d)` / `5-hour (5h)` / `Lowest`). A `?` badge indicates stale data.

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

Choose **Circle**, **Pill**, or **Toolbar only** in Overview. Sliders provide convenient rails, while exact numeric inputs dynamically expand beyond preset stops; widgets and cards automatically fit within the visible viewport while retaining saved values.

| Setting | Default | Slider Rail | Exact Input Limits |
|---|---:|---|---|
| **Circle diameter** | `50 px` | `32–150 px` | `20 px` or larger |
| **Arc width** | `5 px` | `1–12 px` | `0.5 px` up to `floor(diameter / 4) / 2` |
| **Number size** | `34%` | `22–48%` | `10%` or larger (auto-fitted inside ring) |
| **Background opacity** | `100%` | `0–100%` | `0–100%` |
| **Warning / Critical** | `30%` / `10%` | `10–60%` / `5–30%` | `0–95%` / `0–90%` (`Critical <= Warning`; `0` disables) |
| **Hover text / width** | `14 px` / `300 px` | `12–20 px` / `240–420 px` | From `9 px` / `160 px` |
| **Hover delay** | `250 ms` | `0–1500 ms` | `0–2,147,483,647 ms` |
| **Refresh interval** | `30 s` | `30–300 s` | `30–2,147,483 s` (hidden tabs `>= 120 s`) |

---

## Backups & Privacy

- **Settings → Backup:** Supports **Copy appearance**, **Copy all JSON**, **Paste clipboard**, **Paste / Edit JSON** (live pre-flight validation), **Export file** / **Import file** (up to 64 KB), **Undo**, and a **Personal default preset**. Appearance imports preserve language, corner, drag coordinates, badge source, and polling interval. Full backward compatibility with `v4`, `v5`, and `v6` backups inside the v1 envelope.
- **Minimal Permissions:** Requests only `storage` and `alarms`, scoped exclusively to `https://chatgpt.com/*`. Session tokens stay in memory, local cache uses hashed account/workspace keys, settings exports contain zero credentials or usage data, and the page bridge observes lifecycle signals without inspecting request or response bodies. Zero external telemetry or dependencies.

---

## Install & Update

1. Download and extract **[ChatGPT-Limit-Live-v2.0.0.zip](https://github.com/NasaatR/ChatGPT-Limit-Live/raw/refs/heads/main/downloads/ChatGPT-Limit-Live-v2.0.0.zip)** into a permanent folder.
2. Open `chrome://extensions` in Chrome 111+, enable **Developer mode**, click **Load unpacked**, and select the **`extension`** subfolder containing `manifest.json`.
3. Reload open `chatgpt.com` tabs and pin **ChatGPT Limit Live** in Chrome's toolbar.
4. To update an existing unpacked install without losing settings: replace files inside the same `extension` folder, click **Reload** on the extension card, and refresh open ChatGPT tabs. *(Export a full backup beforehand if desired.)*

---

## Development & Verification

Requires Node.js 20+ and Python 3 (zero runtime dependencies or build step):

```sh
npm run check
npm test
python package.py
```

Optional headless Chromium suite (requires Playwright and Chromium; set `CHROMIUM_PATH` to target a custom binary):

```sh
npm run test:browser
```

- **Automated Checks:** `npm run check` passes all 10 runtime scripts; `npm test` passes **232/232** unit and integration tests (`0` warnings/deprecations) including 24 Astra Round 1 regression tests; `npm run test:browser` verifies **120** popup views across `320–400 px`, EN/RU, Light/Dark, WCAG 1.4.12 text spacing, reduced motion, physical shortcuts, exact inputs, widget focus/tooltips, and exact pixel-level `R=G=B` monochrome rendering. See [ASTRA_CHANGES.md](ASTRA_CHANGES.md) for verification details and limits.

Maintained by [NasaatR](https://github.com/NasaatR) · [Repository](https://github.com/NasaatR/ChatGPT-Limit-Live) · [MIT License](LICENSE). Unofficial, not affiliated with OpenAI.

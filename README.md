# ChatGPT Limit Live

[![CI](https://github.com/NasaatR/ChatGPT-Limit-Live/actions/workflows/check.yml/badge.svg)](https://github.com/NasaatR/ChatGPT-Limit-Live/actions/workflows/check.yml)
![Release v1.9.6](https://img.shields.io/badge/release-v1.9.6-181818?style=flat-square&labelColor=353535)
![Chrome MV3](https://img.shields.io/badge/Chrome-Manifest%20V3-181818?style=flat-square&labelColor=353535)
![Dependencies Zero](https://img.shields.io/badge/dependencies-0-181818?style=flat-square&labelColor=353535)
![License MIT](https://img.shields.io/badge/license-MIT-181818?style=flat-square&labelColor=353535)

Chrome MV3 extension displaying server-reported **Work / Codex** allowance on ChatGPT — both **Weekly** and **5-hour** windows when present, with pure `R=G=B` neutral monochrome design and strict account isolation.

**[Download v1.9.6 ZIP](https://github.com/NasaatR/ChatGPT-Limit-Live/raw/refs/heads/main/downloads/ChatGPT-Limit-Live-v1.9.6.zip)** · [Русская инструкция](README.ru.md) · [Changelog](CHANGELOG.md) · [Research notes](RESEARCH.md)

> **Scope:** Reads internal ChatGPT endpoints (`/backend-api/wham/usage`, `/backend-api/wham/rate-limit-reset-credits`) for shared Work / Codex allowance — never counts prompts or estimates tokens. Unofficial, MIT-licensed, manual unpacked ZIP install.

---

## Preview

| Popup Overview | Settings & Live Preview | On-Page Dual Circles & Hover Card |
|---|---|---|
| ![Popup Overview](assets/popup-overview.png) | ![Settings Live Preview](assets/popup-settings.png) | ![On-Page Dual Circles & Hover Card](assets/widget-hover.png) |

---

## Key Features

- **Dual Widgets, Toolbar Badge Focus & Remaining / Used Metric:** Primary **50 px** Weekly circle plus an automatic **5-hour mini widget** (when returned by the account) with `7d` / `5h` micro-tags, **Side by side / Stacked** layout, **Circle / Pill / Toolbar only** modes, **Display: Remaining | Used**, and **Toolbar badge: Weekly (7d) | 5-hour (5h) | Lowest** so Chrome's icon can track the tightest active quota automatically.
- **Quota Pacing & Custom Alert Thresholds:** Linear time marker on progress bars plus burn-rate forecast (`+N% pace buffer` or `At this pace ~Xh left`), paired with configurable **Warning at** (`0–95%`, default `30%`) and **Critical at** (`0–90%`, default `10%`, `0` = off) alerts.
- **Pure `R=G=B` Monochrome & Inline Color Editor:** **Dark**, **Light**, and **Auto** themes with zero native `<select>` dropdowns, per-color swatches, `#RGB`/`#RRGGBB`/`rgb(r,g,b)` input, `0–255` RGB sliders/inputs, eyedropper (when supported), per-color reset chips, and `Custom` preset badge.
- **Double-Click Slider Reset & Extended Numeric Bounds:** Double-clicking any slider resets that setting cleanly without save races (while numeric fields preserve normal text selection) and expands rails dynamically within physical domain limits.
- **WCAG 2.2 AA Accessible & Account-Isolated:** Logical `h1–h3` hierarchy, `>= 24×24 px` interactive targets, >= 4.5:1 default text contrast, `320 px` responsive reflow (`max-height: min(600px, 100dvh)`) with sticky-nav clearance, keyboard-reachable hover details (`Tab` into `Open Usage` + `Escape` focus return), reduced-motion & forced-colors support, and strict account/workspace isolation.

---

## Display Modes & Settings Reference

| Category | Key Controls & Options |
|---|---|
| **Overview** | Dual quota cards (`Weekly`, `5 hours`), pace marker & burn-rate line, **Saved resets** (`Open Usage →`), **Other limits**, **Floating widget** (`Circle` / `Pill` / `Toolbar only`), **Circle size**, **Copy status** (`C`), **Refresh now** (`R`) |
| **Widget** | **Circle size**, **Arc width**, **Number size**, **Number weight** (`400–700`), **Decimal places** (`0 / 1 / 2`), **Pair layout** (`Side by side` / `Stacked`), **Display** (`Remaining` / `Used`), **5-hour mini widget**, **7d / 5h labels**, **Pace forecast**, **Round arc ends**, **Show track** + **Track color**, **Soft shadow**, **Background opacity** |
| **Colors** | Presets (**ChatGPT Dark** / **Light** / `Custom`), inline RGB/HEX/swatch editor + eyedropper for **Widget** (`Percentage`, `Arc`, `Circle background`, `Pill background`, `Pill text`), **Hover** (`Tooltip background`, `Tooltip text`, `Tooltip border`), **Alerts** (`Warning`, `Critical`), **Color alerts** toggle, **Warning at** / **Critical at** |
| **Hover** | **Hover details** toggle, **Text size**, **Tooltip width**, **Tooltip delay** |
| **App** | **Language** (`English` / `Русский` / `Browser`), **Theme** (`Dark` / `Light` / `Auto`), **Default corner** (`Left` / `Right`), **Toolbar badge** (`Weekly (7d)` / `5-hour (5h)` / `Lowest`), **Refresh** interval, **Dock to corner** |
| **Backup** | **Copy appearance**, **Copy all JSON**, **Paste clipboard**, **Paste / Edit JSON** (live pre-flight summary), **Personal default preset**, **Export file** / **Import file**, **Undo**, **Reset appearance** |

### Numeric Defaults & Bounds

| Parameter | Default | Slider Rail | Exact Input Limits | Notes |
|---|---:|---|---|---|
| **Circle size** | `50 px` | `32–150 px` | `20–400 px` | Auto-scales 5h mini ring (`24–140 px`) |
| **Arc width** | `5 px` | `1–12 px` | `0.5–40 px` | Clamped to `floor(diameter / 4) / 2` |
| **Number size** | `34%` | `22–48%` | `10–75%` | Ratio of circle diameter |
| **Background opacity** | `100%` | `0–100%` | `0–100%` | Transparent to solid circle fill |
| **Warning at / Critical at** | `30%` / `10%` | `10–60%` / `5–30%` | `0–95%` / `0–90%` | `0` disables alert; `Critical <= Warning` |
| **Tooltip text / width / delay** | `14 px` / `300 px` / `250 ms` | `12–20 px` / `240–420 px` / `0–1500 ms` | `9–36 px` / `160–720 px` / `0–10000 ms` | Viewport-clamped on all sides |
| **Refresh interval** | `30 s` | `30–300 s` | `30–3600 s` | Hidden tabs honor longer intervals (`>= 120 s`) |

---

## Settings Snapshot Copy / Paste Workflow

Open **Settings → Backup** for portable, zero-secret JSON transfer (no auth tokens, account IDs, usage data, or local paths):

1. **Copy:** Click **Copy appearance** (`chatgpt-limit-live-appearance` with `units` and `saveState`) to share visual style, colors, metric, and alert thresholds — or **Copy all JSON** (`chatgpt-limit-live-settings`) to include language, default corner, drag coordinates, widget mode, toolbar badge source, and polling interval. *(If clipboard access is blocked, **Paste / Edit JSON** opens and selects the JSON box automatically.)*
2. **Paste & Pre-flight:** Click **Paste clipboard** for instant import, or open **Paste / Edit JSON** to inspect or edit JSON with a live pre-flight summary (`Ready: Appearance · 124 px · Dark · Used`) and `aria-invalid` validation.
3. **Preserve Non-Visual Settings:** Applying an **Appearance** snapshot updates visuals without overwriting polling interval, language, toolbar badge source, corner, or saved drag position; **Undo** restores the previous state until your next manual edit.
4. **Promote to Personal Default:** Click **Save as default** to store your current configuration as a local preset (**Apply default** / **Clear**) independently from factory **Reset appearance**.
5. **File Backup:** **Export file** / **Import file** downloads or loads JSON backups up to 64 KB (`v4`–`v6` schemas backward compatible).

---

## Keyboard & Pointer Shortcuts

| Context | Shortcut | Action |
|---|---|---|
| Popup Overview | `C` / `R` | Copy concise status summary (`Copy status`) or trigger refresh (5 s cooldown, layout-independent EN/RU) |
| Popup Settings | `1` – `5` | Jump directly between **Widget**, **Colors**, **Hover**, **App**, and **Backup** tabs (layout-independent) |
| Any Slider | `Double-click` | Reset that parameter (or RGB channel) to default without interrupting numeric selection |
| Tabs / Segmented | `Arrows` / `Home` / `End` | Switch views, categories, and WAI-ARIA `radiogroup` options |
| Page Widget | `Arrows` / `Home` | Move focused circle or pill (`Shift` = 40 px step); `Home` docks to default corner |
| Page Circle / Tooltip | `Enter` / `Space` · `Esc` | Pin/unpin hover details (`Enter`/`Space`), `Tab` into `Open Usage`, `Esc` closes & returns focus |

---

## Install & Update

1. Download and extract **[ChatGPT-Limit-Live-v1.9.6.zip](https://github.com/NasaatR/ChatGPT-Limit-Live/raw/refs/heads/main/downloads/ChatGPT-Limit-Live-v1.9.6.zip)** into a permanent folder.
2. Open `chrome://extensions`, enable **Developer mode**, click **Load unpacked**, and select the **`extension`** subfolder containing `manifest.json`.
3. Reload open `chatgpt.com` tabs once and pin **ChatGPT Limit Live** from Chrome's puzzle menu.
4. To update without losing settings: overwrite files inside the same `extension` folder, click Reload on the extension card, then reload ChatGPT tabs.

---

## Privacy & Permissions

- **Permissions:** `storage` and `alarms` only; content access restricted to `https://chatgpt.com/*`.
- **Zero External Telemetry:** No third-party dependencies, remote servers, analytics, or prompt/response inspection. Only hashed user/workspace cache keys and allowlisted snapshots are stored locally.

---

## Development & Verified Checks

Requires Node.js 20+ and Python 3 (zero npm dependencies or build steps):

```sh
npm run check
npm test
python package.py
```

- **Automated Checks (verified after final edit):** `npm run check` passes all 10 scripts; `npm test` passes **202/202** tests (`0` warnings/deprecations under `--trace-warnings --throw-deprecation`) across core parsing, account races, polling/backoff, background tab cleanup, toolbar badge source (`Weekly` / `5-hour` / `Lowest`), metric modes, coupled alert thresholds, pacing math, double-click slider resets, settings snapshots, layout-independent shortcuts, WCAG semantics/focus, and mocked popup/content-script flows; `python package.py` builds a deterministic ZIP + LF `.sha256` checksum in `downloads/`.
- **Live Headless Chromium QA (`320×568`, `390×600`, `400×600`, `1440×900`, Dark/Light, EN/RU & WCAG 1.4.12 Text Spacing):** Verified **96** popup states (including header pin check on `320×568` with open color editor, JSON panel, and `<details>`) and **12** on-page widget states (Circle/Pill, hover tooltips, real mouse `dblclick` slider resets) with `0` console errors, `0` page exceptions, `0 px` horizontal overflow, `0` clipped labels, and `0` targets `< 24×24 px`.
- **Target Boundary:** Live signed-in `https://chatgpt.com` endpoint responses and Chrome toolbar pinning remain unexercised in this automated environment; compare against ChatGPT **Settings → Usage** after loading unpacked.

Maintained by [NasaatR](https://github.com/NasaatR) · [Repository](https://github.com/NasaatR/ChatGPT-Limit-Live) · MIT License. Unofficial, not affiliated with OpenAI.

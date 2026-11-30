# ChatGPT Limit Live

Chrome MV3 extension displaying server-reported **Work / Codex** allowance on ChatGPT — both **Weekly** and **5-hour** windows when present, with pure `R=G=B` neutral monochrome design and strict account isolation.

**[Download v1.9.5 ZIP](https://github.com/NasaatR/ChatGPT-Limit-Live/raw/refs/heads/main/downloads/ChatGPT-Limit-Live-v1.9.5.zip)** · [Русская инструкция](README.ru.md) · [Changelog](CHANGELOG.md) · [Research notes](RESEARCH.md)

> **Scope:** Reads internal ChatGPT endpoints (`/backend-api/wham/usage`, `/backend-api/wham/rate-limit-reset-credits`) for shared Work / Codex allowance — never counts prompts or estimates tokens. Unofficial, MIT-licensed, manual unpacked ZIP install.

---

## Key Features

- **Dual Widgets, Toolbar Badge Focus & Remaining / Used Metric:** Primary **50 px** Weekly circle plus an automatic **5-hour mini widget** (when returned by the account) with `7d` / `5h` micro-tags, **Side by side / Stacked** layout, **Circle / Pill / Toolbar only** modes, **Display: Remaining | Used**, and **Toolbar badge: Weekly (7d) | 5-hour (5h) | Lowest** (so Chrome's icon badge can track the tightest active quota automatically).
- **Quota Pacing & Custom Alert Thresholds:** Linear time marker on progress bars plus burn-rate forecast (`+N% pace buffer` or `At this pace ~Xh left`), paired with configurable **Warning at** (`0–95%`, default `30%`) and **Critical at** (`0–90%`, default `10%`, `0` = off) alerts.
- **Pure `R=G=B` Monochrome & Inline Color Editor:** Light, Dark, and Auto themes with zero native `<select>` dropdowns, per-color swatches, `#RGB`/`#RRGGBB`/`rgb(r,g,b)` input, `0–255` RGB sliders/inputs, eyedropper (when supported), per-color reset chips, and `Custom` preset badge.
- **Double-Click Slider Reset & Extended Numeric Bounds:** Double-clicking any slider thumb/track resets that setting cleanly without save races (while numeric fields keep normal text selection) and extends rails dynamically within domain limits (diameter `20–400 px`, refresh `30–3600 s`, delay `0–10000 ms`).
- **WCAG 2.2 AA Accessible & Account-Isolated:** Logical `h1–h3` hierarchy, `>= 24×24 px` interactive targets, >= 4.5:1 default text contrast, `320 px` responsive reflow with sticky-nav focus clearance, keyboard-reachable hover details (`Tab` into tooltip + `Escape` focus return), reduced-motion support, and strict account/workspace isolation.

---

## Settings Snapshot Copy / Paste Workflow

Open **Settings → Backup** for portable, zero-secret JSON transfer (no auth tokens, account IDs, or local paths):

1. **Copy:** Click **Copy appearance** (`chatgpt-limit-live-appearance` with units and save state) to share visual style, colors, metric, and thresholds — or **Copy all JSON** (`chatgpt-limit-live-settings`) to include language, corner, drag coordinates, mode, and polling interval. *(If clipboard access is blocked, the selectable JSON box opens and focuses automatically.)*
2. **Paste & Pre-flight:** Click **Paste clipboard** for instant import, or open **Paste / Edit JSON** to inspect or edit JSON with a live pre-flight summary (`Ready: Appearance · 124 px · Dark · Used`) and `aria-invalid` validation.
3. **Preserve Non-Visual Settings:** Applying an **Appearance** snapshot updates visuals without overwriting your polling interval, language, corner, or saved drag position; **Undo** restores the previous state until your next manual edit.
4. **Promote to Personal Default:** Click **Save as default** to store your current configuration as a local default preset (**Apply default** / **Clear**) independently from factory **Reset appearance**.
5. **File Backup:** **Export file** / **Import file** downloads or loads JSON backups up to 64 KB (`v4`–`v6` backward compatible).

---

## Keyboard & Pointer Shortcuts

| Context | Shortcut | Action |
|---|---|---|
| Popup Overview | `C` / `R` | Copy concise status summary (`Copy status`) or trigger refresh (5 s cooldown, layout-independent EN/RU) |
| Popup Settings | `1` – `5` | Jump directly between **Widget**, **Colors**, **Hover**, **App**, and **Backup** tabs |
| Any Slider | `Double-click` | Reset that parameter (or RGB channel) to default without interrupting numeric selection |
| Tabs / Segmented | `Arrows` / `Home` / `End` | Switch views, categories, and WAI-ARIA `radiogroup` options |
| Page Widget | `Arrows` / `Home` | Move focused circle or pill (`Shift` = 40 px step); `Home` docks to default corner |
| Page Circle / Tooltip | `Enter` / `Space` · `Esc` | Pin/unpin hover details (`Enter`/`Space`), `Tab` into `Open Usage`, `Esc` closes & returns focus |

---

## Install & Update

1. Download and extract **[ChatGPT-Limit-Live-v1.9.5.zip](https://github.com/NasaatR/ChatGPT-Limit-Live/raw/refs/heads/main/downloads/ChatGPT-Limit-Live-v1.9.5.zip)** into a permanent folder.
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

- **Automated Checks (verified after final edit):** `npm run check` passes all 10 scripts; `npm test` passes **201/201** tests across core parsing, account races, polling/backoff, background tab cleanup, toolbar badge source (`Weekly` / `5-hour` / `Lowest`), metric modes, coupled alert thresholds, pacing math, double-click slider resets, settings snapshots, layout-independent shortcuts, WCAG semantics/focus, and mocked popup/content-script flows; `python package.py` builds a deterministic ZIP + SHA-256 checksum in `downloads/`.
- **Live Headless Chromium QA (`320×568`, `390×600`, `400×600`, `1440×900`, Dark/Light, EN/RU & WCAG 1.4.12 Text Spacing):** Verified **96** popup states (including open color editor, JSON panel, and `<details>`) and **12** on-page widget states (Circle/Pill, tooltips, oversized `220 px` dual orb wrapping, real mouse `dblclick` slider resets, Copy/Paste JSON, `KeyboardEvent.code` shortcuts, and `Tab`/`Escape` tooltip focus return) with `0` console errors, `0` page exceptions, `0 px` horizontal overflow, `0` clipped labels, and `0` targets `< 24×24 px`.
- **Target Boundary:** Live signed-in `https://chatgpt.com` endpoint responses and Chrome toolbar pinning remain unexercised in this automated environment; compare against ChatGPT **Settings → Usage** after loading unpacked.

Maintained by [NasaatR](https://github.com/NasaatR) · [Repository](https://github.com/NasaatR/ChatGPT-Limit-Live) · MIT License. Unofficial, not affiliated with OpenAI.

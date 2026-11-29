# ChatGPT Limit Live

Chrome MV3 extension displaying server-reported **Work / Codex** allowance on ChatGPT — both **Weekly** and **5-hour** windows when present, with pure `R=G=B` neutral monochrome design and strict account isolation.

**[Download v1.9.3 ZIP](https://github.com/NasaatR/ChatGPT-Limit-Live/raw/refs/heads/main/downloads/ChatGPT-Limit-Live-v1.9.3.zip)** · [Русская инструкция](README.ru.md) · [Changelog](CHANGELOG.md) · [Research notes](RESEARCH.md)

> **Scope:** Reads internal ChatGPT endpoints (`/backend-api/wham/usage`, `/backend-api/wham/rate-limit-reset-credits`) for shared Work / Codex allowance — never counts prompts or estimates tokens. Unofficial, MIT-licensed, manual unpacked ZIP install.

---

## Key Features

- **Dual Floating Widgets & Display Metric:** Primary **50 px** Weekly circle plus an automatic **5-hour mini widget** (when returned by the account) with `7d` / `5h` micro-tags, side-by-side or stacked layout, capsule **Pill** or **Toolbar only** modes, and a **Display: Remaining | Used** toggle across widgets, tooltips, and toolbar badge.
- **Quota Pacing & Burn-Rate Insight:** Deterministic linear time marker on every progress bar plus pace forecast (`+N% pace buffer` or `At this pace ~Xh left`) in Overview cards and Hover Tooltip (toggleable in Settings → Widget).
- **Custom Alert Thresholds & Inline Color Editor:** Configurable warning (`0–95%`, default `30%`) and critical (`0–90%`, default `10%`, `0` = off) alert thresholds with live labels, per-color swatches, `#RGB`/`#RRGGBB`/`rgb(r,g,b)` input, `0–255` RGB sliders/inputs, eyedropper (when supported), per-color reset chips, and `Custom` preset indicator.
- **Zero Native `<select>` Chrome & Responsive Layout:** All discrete choices (mode, theme, language, corner, layout, metric, weight, decimals) use WAI-ARIA `radiogroup` segmented controls in pure `R=G=B` Light/Dark monochrome, verified down to `320 px` reflow.
- **Double-Click Slider Reset & Extended Numeric Entry:** Double-clicking any slider thumb/track resets that setting cleanly without debounce/save races, paired with accessible Reset (`↺`) buttons and exact numeric inputs that extend slider rails dynamically within physical domain limits (diameter `20–400 px`, refresh `30–3600 s`, delay `0–10000 ms`).
- **Banked Resets & Account Isolation:** Grouped expiration dates (48 h warning highlight), direct `https://chatgpt.com/settings/usage` links, and strict session/account verification so hidden tabs or switched workspaces never leak old percentages.

---

## Settings Snapshot & Shortcuts

Open **Settings → Backup** for portable, zero-secret JSON transfer:

| Action | Behavior |
|---|---|
| **Copy appearance** / **Copy all JSON** | Copies allowlisted versioned JSON (with units, save state, zero tokens/IDs/paths) to clipboard with inline selectable textarea fallback. |
| **Paste clipboard** / **Paste / Edit JSON** | Shows a live pre-flight summary and validates schema, bounds, and colors before applying live; supports full backups and appearance-only snapshots with **Undo**. |
| **Personal default preset** | Save, apply, or clear a local default preset independently from factory appearance reset (**Reset appearance**). |
| **Export / Import file** | Downloads or loads up to 64 KB JSON files (`v4`–`v6` backward compatible). |

**Keyboard & Pointer Shortcuts:**
- **`C`** / **`R`** in Popup Overview: Copy concise quota status summary (`Copy status`) or trigger manual refresh (5 s cooldown, respects 429 backoff).
- **`1`–`5`** in Popup Settings: Jump directly between **Widget**, **Colors**, **Hover**, **App**, and **Backup** tabs.
- **`Double-click`** on any slider track/thumb: Reset that single setting to default (numeric inputs keep normal text selection).
- **`Arrow keys` / `Home` / `End`**: Navigate Popup tabs, Settings categories, segmented radio groups, or move/dock (`Home`) the focused page widget (`Shift` = 40 px step).
- **`Enter` / `Space`** on focused page circle: Pin/unpin Hover Details; **`Esc`**: Close inline Color Editor (flushing pending edits) or dismiss tooltip.

---

## Install & Update

1. Download and extract **[ChatGPT-Limit-Live-v1.9.3.zip](https://github.com/NasaatR/ChatGPT-Limit-Live/raw/refs/heads/main/downloads/ChatGPT-Limit-Live-v1.9.3.zip)** into a permanent folder.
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

- **Automated Checks (verified after final edit):** `npm run check` passes all 10 scripts; `npm test` passes **193/193** tests across core parsing, account races, polling/backoff, metric modes, coupled alert thresholds, pacing math, double-click slider resets, unbounded numeric bounds, settings snapshots, and mocked popup/content-script flows; `python package.py` builds a deterministic ZIP + SHA-256 checksum in `downloads/`.
- **Live Headless Chromium QA (`400×600` & `320×568`):** Verified real `popup.js` + `ui.js` + `color-editor.js` rendering across Dark/Light and EN/RU states (`0` `<select>` tags, `0 px` horizontal overflow even at `320 px` RU, `R=G=B` surfaces, `C` status copy, `1–5` tab shortcuts, `rgb(...)` color input, out-of-rail `260 px` / `200 px` rail extension & pointer `dblclick` reset, JSON live summary, and personal preset promotion).
- **Target Boundary:** Live signed-in `https://chatgpt.com` endpoint responses and toolbar pinning remain unexercised in this automated environment; compare against ChatGPT **Settings → Usage** after loading unpacked.

Maintained by [NasaatR](https://github.com/NasaatR) · [Repository](https://github.com/NasaatR/ChatGPT-Limit-Live) · MIT License. Unofficial, not affiliated with OpenAI.

# Changelog

## 2.3.2 · 2026-12-14

- **Restored strict R=G=B monochrome card & tooltip chrome:** Removed colored warning/danger outer borders on `.quota` cards, colored `.preview-tag` labels inside Settings preview, and colored `.tip-line strong` overrides in `#orbTooltip` (preserving contrast against custom tooltip backgrounds while keeping semantic status marks, progress bars, pace lines, and expiry badges colored). Restores 100% green `browser-smoke.cjs` and `browser-ultra.cjs` Chromium pixel verification.
- **Hardened LIFO `Escape` recovery in Settings & Color Editor:** Pressing `Escape` inside a dirty or invalid numeric input (`#warningAt`, `#criticalAt`, etc.), HEX field, or RGB channel input now reverts only that field and clears its `aria-invalid` / validation error without closing `#colorEditor`; a second `Escape` on a clean field closes `#colorEditor` cleanly, and closing `#colorEditor` restores stale invalid channel drafts without wiping active storage-save errors.

## 2.3.1 · 2026-12-13

- **Human-readable reset expiry & duration scale:** Replaced raw multi-hundred-hour countdowns (e.g. `360h 00m 00s`, `38h 00m 00s`, `92.5 h`) with automatic unit scaling across popup reset cards, profile cards, hover tooltips, pace projections, and the Chrome toolbar tooltip: months + days (`>= 60d`), days + hours (`>= 24h`, omitting zero units like `15d` / `1d 14h`), and live `H:MM:SS` seconds countdown strictly in the final 24 hours.

## 2.3.0 · 2026-12-13

- **Fixed Chrome popup clipping / tiny-window bug:** Removed the `100vw` / `100dvh` auto-resize deadlock from the popup container, added static frame-0 dimensions (`400 × 596`) in `popup.html`, and adapted narrow/short viewports cleanly without shrinking Chrome's initial popup pass.
- **Removed widget glow by default (+ opt-in Settings toggle):** Added a **Low-limit glow** (`glow`) toggle under **Settings → Widget → Arc and background** (off by default, preserved across JSON snapshots and reset to off on appearance reset).
- **Refined monochrome chrome + purposeful low-limit accents:** Healthy quotas stay calm neutral monochrome across the on-page widget, popup bars, and Chrome toolbar badge — shifting cleanly to warm amber (warning) and coral-red (critical) only when limits drop low or reset deadlines approach.
- **Cleaner popup & tooltip hierarchy:** Pinned a single-row Overview footer (`Live sync`, timestamp, Copy, Refresh, ChatGPT link), unified the `GPT-6.3 Astra` / `High | Max | Ultra` hairline-divided runtime strip, matched Settings sub-tabs to the primary tab surface, replaced loud colored profile headers with subtle Work/Personal indicator dots, and put quota meters first in the on-page hover tooltip.
- **Verification:** `npm run check`, **323/323** unit/integration tests, live Chromium QA across `96` responsive views (`320×256`..`400×600`, EN/RU, Dark/Light) + Chrome AutoResize bootstrap checks, and real unpacked extension load verification.

## 2.2.0 · 2026-12-12

- Added active effort, a five-dot Ultra indicator and separate Fast speed badges in the popup and HUD.
- Added per-account, model and speed observations for High / Max / Ultra runtime estimates.
- Added scoped saved-reset guidance and distinct Personal and Work labels with live countdowns.
- Restored purposeful gauge and alert colors while keeping surfaces neutral.
- Refined live previews, keyboard navigation, setting transfers and recovery after storage errors.
- Restored missing manifest artwork and extended unit, DOM and browser regression coverage.


## 2.1.0 — 2026-12-12 · Astra Round 2

- Compare anonymous Personal and Work snapshots in the popup. Keep account windows, freshness, deadlines and selection separate. Clear comparisons from Settings → App.
- Measure usage in percentage points per hour and compare projected time left with each automatic refresh and full reset deadline.
- Recognize more combined Work / Codex / Excel formats and model metadata. Show Astra speed only when reported. Mark Instant as zero shared usage.
- Add live countdowns, weekly-only reset labels, neutral urgency cues and focus-preserving timer updates. Accept exact diameter values beyond the old slider limit.
- Extend unit, integration, and headless Chromium checks (`266` tests + `144` Chromium popup/profile views), localize partial reset labels in Russian, and harden incognito/clock view switches. See [Round 2 verification](ASTRA_CHANGES_R2.md).

## 2.0.0 — 2026-12-12 · Astra Round 1

- Show one shared Work / Codex / Excel allowance. Display reported GPT-6.3 Astra and Fast 1.5x context alongside unchanged server percentages.
- Show full reset deadlines, localized countdowns and two urgency levels. Keep weekly-only accounts on a single meter.
- Improve narrow layouts, focus, reduced motion and grayscale rendering. Preserve original RGB values and v4–v6 settings backups.
- Extend numeric inputs beyond their rails and preserve related settings during double-click resets. Support physical EN/RU shortcuts and keypad digits.
- Restore missing manifest icons. Add offline parser, migration, rendering and browser checks. See [Round 1 verification](ASTRA_CHANGES.md).

## 1.9.6 — 2026-11-30

- **Viewport Height Clamping & Toolbar Title Polish:** Clamped popup root (`body` / `#app`) height with `max-height: min(600px, 100dvh)` so constrained viewports (`<= 568 px` height, e.g. `320×568`) keep `.popup-header` pinned when `#colorEditor.scrollIntoView()` runs, and omitted trailing `· ` in Chrome's toolbar tooltip title when `updatedAt` is absent (`0`).
- **Cross-Platform Deterministic Packaging & Test Hardening:** Normalized `package.py` ZIP entries (`create_system = 3`) and `.sha256` writes (`newline='\n'` LF), parameterized manifest version lookup in `tests/popup.test.cjs`, widened debounce waits from `160–180 ms` to `220 ms` against CI timer jitter, and added toolbar-title & height-clamp assertions.
- **README & Visual Previews:** Refreshed `README.md` and `README.ru.md` with live CI/version badges, Chromium-captured UI previews (`assets/popup-overview.png`, `assets/popup-settings.png`, `assets/widget-hover.png`), display-mode & Settings bounds tables, and updated `v1.9.6` verification notes.

## 1.9.5 — 2026-11-30

- **Toolbar Badge Source (`Weekly` / `5-hour` / `Lowest`):** Added a segmented **Toolbar badge** (`badgeSource`) selector in **Settings → App** (inspired by CodexMeter's lowest-remaining fallback). Choosing **Lowest** automatically drives the Chrome toolbar badge percentage, alert color (`Warning at` / `Critical at`), and tooltip title from whichever active quota (`7d` or `5h`) is lower — while **5-hour** pins the short window (falling back cleanly on weekly-only accounts) and **Weekly** keeps the classic default. Persisted in `limitLiveSettings` and settings JSON backups without breaking `v4`–`v6` compatibility.
- **Live Headless Chromium Reflow & Responsive Fixes:** Fixed `320 px` Russian RGB channel label clipping (`Красный` / `Зелёный` / `Синий` widened from `44 px` to `54 px`), added clean wrapping on `.segments` (for WCAG 1.4.12 Text Spacing), `.backup-subactions`, `.preset-bar`, and `.orb-cluster` (preventing oversized dual orbs from overflowing `320 px` viewports), and added `@media(forced-colors:active)` high-contrast boundaries.
- **Power-User Input & Shortcut Polish:** Made global popup hotkeys (`C`, `R`, `1–5`) layout-independent via `KeyboardEvent.code` so shortcuts work seamlessly on Russian/Cyrillic keyboard layouts, prevented wheel-scroll value hijacking on focused numeric inputs (`{ passive: true }`), and cleared stale validation errors on color-preset/reset actions.
- **Verification:** `npm run check`, **201/201** automated tests, `python package.py` deterministic archive, and full Wave 4 headless Chromium QA (`96` popup states across `320×568`, `390×600`, `400×600`, `1440×900` in Dark/Light & EN/RU + `12` widget states + WCAG 1.4.12 text spacing + real mouse `dblclick` resets, `0` console errors, `0 px` horizontal overflow).

## 1.9.4 — 2026-11-30

- **WCAG 2.2 AA Accessibility & Contrast:** Added logical `<h1>` popup brand title and `<h2>` additional-pool headings (zero skipped levels), removed invalid `aria-expanded` from `role="tab"`, added `aria-keyshortcuts` (`C`, `R`, `1–5`), dynamic `aria-label` / `aria-valuetext` (`Off` / `%`) for custom alert thresholds, `aria-describedby` + live `aria-invalid` validation on the JSON editor, and removed opacity dimming on `.reset-date` and `.color-rgb-readout` to keep >= 4.5:1 text contrast across themes.
- **Target Size, Reflow & Sticky Focus Clearance:** Raised all interactive controls (`.field-range` sliders to `25 px`, `.open-link` and `.maker-credit` to `26 px`, footer icon buttons to `26×26 px`, `.tip-usage` to `24 px`) to meet WCAG 2.5.8 `>= 24×24 px`, and increased `<= 360 px` `scroll-padding-top` / `scroll-margin-top` to `84 px` so controls never scroll under the wrapped 74 px sticky Settings nav.
- **On-Page Tooltip Keyboard & Focus Lifecycle:** Tabbing from the orb/pill into the hover tooltip (`Open Usage →`) keeps it open, pressing `Escape` inside the tooltip restores focus to the active widget handle (even inside closed Shadow DOM), popup `#resets` / `#additional` ticks preserve child link focus, and clipboard fallback explicitly focuses `#settingsJsonBox`.
- **Listener & Background Efficiency:** Guarded `chrome.tabs.onRemoved` against untracked non-ChatGPT tabs (avoiding redundant session storage writes and badge repaints), synced popup `system` theme changes via `matchMedia` with `pagehide` cleanup, and stopped content-script timers/observers cleanly on non-persisted `pagehide`.
- **Docs & Verification:** Refreshed `README.md` / `README.ru.md` with the step-by-step Settings Snapshot Copy/Paste workflow and shortcut table; verified with `npm run check`, **197** automated tests, `package.py` deterministic archive, and Headless Chromium live QA across `400×600`, `320×568` (EN/RU), and `200%` text scaling.

## 1.9.3 — 2026-11-30

- **Remaining vs Used display mode (`metric`):** Added a segmented **Display** control (`Remaining` / `Used`, or `Остаток` / `Расход`) in **Settings → Widget** that updates Overview cards, progress bars, pacing markers, on-page orbs & pills, hover tooltips, live preview, toolbar badge/title, and JSON snapshots while keeping warning/critical alert logic tied to remaining allowance.
- **Custom alert thresholds & live-updating color labels:** Added configurable **Warning at** (`0–95%`, default `30%`) and **Critical at** (`0–90%`, default `10%`, enforced `<= warningAt`, `0` = off) sliders with exact numeric inputs and double-click reset in **Settings → Colors**; color swatch labels dynamically show the active threshold (`Remaining ≤30%`, `Used ≥70%`, or `Off`).
- **One-click Copy status, keyboard shortcuts & JSON draft summary:** Added a **Copy status** button (`C` shortcut) in Overview footer to copy a concise zero-secret quota summary, `1–5` keys to jump between Settings tabs, `Enter`/`Space` on focused page circles to pin hover details, and a live pre-flight summary when editing or pasting JSON in **Settings → Backup**.
- **Color & responsive hardening:** Added `rgb(r, g, b)` parsing alongside `#RGB` / `#RRGGBB`, `Enter` commit on RGB channel inputs, automatic `aria-invalid` cleanup across resets/switches, and `320 px` responsive reflow across all English and Russian popup tabs.
- **Validation:** `npm run check`, **193** automated unit/integration tests, `package.py` deterministic archive, and headless Chromium live QA at `400×600` and `320×568` (Dark/Light, EN/RU, `0 px` horizontal overflow).

## 1.9.2 — 2026-11-30

- **Double-click slider reset & unbounded exact inputs:** Double-click any slider (Overview Circle size, Settings Geometry/Hover/App sliders, or RGB color channels) to snap it back to its default without debounce or `pointerup` save races, while preserving double-click text selection inside paired numeric fields and providing accessible per-parameter Reset (`↺`) buttons. Numeric fields now accept valid domain values beyond each slider rail's everyday range (e.g. diameter `20–400 px`, refresh `30–3600 s`, tooltip delay `0–10000 ms`) and dynamically extend the slider rail with an `Ext` indicator.
- **Segmented radio controls & strict monochrome overlays:** Replaced all 6 native `<select>` dropdowns (`fontWeight`, `decimals`, `widgetLayout`, `language`, `theme`, `position`) and mode buttons with WAI-ARIA `radiogroup` segmented controls, eliminating unstyled OS dropdown popups and keeping 100% pure `R=G=B` monochrome surfaces across Light and Dark themes (`>= 3:1` interactive border contrast, fixed sticky nav corner bleed, `491 px` fit in Overview with zero scrollbar).
- **One-click Copy Appearance / Settings, Paste JSON & Personal Default Preset:** Added **Copy appearance** (`chatgpt-limit-live-appearance` allowlisted snapshot with units/save state), **Copy all JSON**, **Paste clipboard**, inline selectable JSON editor fallback, and **Personal default preset** (`Save as default` / `Apply default` / `Clear`) alongside file export/import and factory reset. Added inline per-color reset buttons, exact RGB channel inputs, and a `Custom` preset badge.
- **Quota pacing insight & manual live refresh:** Added deterministic linear pacing markers and pace headroom / burn-rate forecasts (`+delta% pace buffer` vs `At this pace ~Xh left`) to Overview cards and Hover Tooltip (toggleable in Settings → Widget), synced `decimals` across all views, and added a rate-limit-respecting **Refresh now** button (`R` shortcut) in Overview.
- **Validation:** `npm run check`, **185** automated unit/integration tests, `package.py` deterministic archive, and headless Chromium `400×600` live popup/monochrome/interaction audit.

## 1.9.1 — 2026-11-29

- Move `7d` / `5h` (`7д` / `5ч`) period labels cleanly below the circular rings (4 px gap, zero arc overlap) and add a **7d / 5h labels** toggle in Settings → Widget.
- Anchor hover/click details to the unified dual-widget cluster (`orbCluster` / `pillCluster`) so one single shared tooltip opens without jumping or reopening between Weekly and 5-hour widgets.
- Switch all dark and light neutral backgrounds, panels, borders, tracks and badge neutrals to strictly neutral monochrome (`R=G=B`, zero blue/slate tint); reserve color strictly for functional accents and alerts.
- Replace raw number inputs across Settings (Circle size in Widget, Arc width, Number size, Background opacity, Tooltip text size, Tooltip width, Tooltip delay, Refresh interval) with smooth range sliders paired with compact exact inputs.
- Validation: 177 automated tests, JS syntax checks, and browser visual QA confirming 0 px ring overlap, pure R=G=B neutral tokens, and clean slider layout.

## 1.9.0 — 2026-11-29

- Add a companion **5-hour mini widget** right beside the primary Weekly circle (and a companion mini pill in Pill mode) whenever the server reports a secondary 5-hour window. Weekly-only accounts continue to show only the single weekly circle without fabricating a 5-hour meter.
- Add crisp micro-tags (`7d` / `5h` in English, `7д` / `5ч` in Russian) on dual widgets, plus **5-hour mini widget** toggle and **Pair layout** (`Side by side` / `Stacked`) in Settings → Widget.
- Enable **Color alerts** (`adaptiveColors`) by default (appearance schema v6, migrating former defaults cleanly while preserving explicit v6 overrides and backward-compatible v4/v5 JSON imports). Each limit evaluates ≤30% warning and ≤10% critical independently, with tinted rings, subtle ambient glow, matching micro-tags, and a gentle pulse at 0% (respecting reduced motion).
- Upgrade UX across widget, hover and popup: hairline rim for contrast on ChatGPT's dark/light surfaces, click-to-pin tooltip on orbs, inline tone-colored progress bars and a direct **Open Usage →** link in hover details, side-by-side 2-column quota cards in Popup Overview when both limits exist, dual-orb Settings Live Preview, non-wrapping Russian settings tabs, and dual percentages in the Chrome toolbar icon title.
- Validation: 174 automated tests + JS syntax checks + headless browser visual QA across Dark/Light themes, normal/warning/critical/zero/weekly-only states, dual pills, hover tooltip, and popup Overview/Settings.

## 1.8.0 — 2026-10-29

- Redesign Overview around allowance, saved resets and page-widget controls with a compact footer and clearer Refreshes in / Use by labels. Keep reset titles and exact expirations visible; move fallback/history explanations into History & help and remove unavailable-history clutter from hover.
- Replace the long settings surface with keyboard-accessible Widget, Colors, Hover, App and Backup categories. Keep navigation visible while scrolling, group color controls by purpose, and preview widget appearance using current allowance. Category changes flush/close the color editor; language changes preserve the selected category. Existing preference/import schemas stay compatible.
- Consolidate the shared stylesheet, removing superseded layouts and repeated overrides (about 29% less CSS); preserve circle/Pill geometry, dark neutrals, manual colors, drag bounds, tooltip bounds and reduced motion.
- Observe only the completion status of successful same-origin reset-consume requests. Emit a debounced refresh hint without reading/cloning bodies; bypass young usage/detail caches for an independent GET. Preserve backoff, account validation and normal polling. No reset is performed by the extension.
- Research: the native web-sidebar Work indicator was documented August 7, 2026. Inspect its rounded accessible percentage/menu and verify Manage usage reaches Settings → Usage in a signed-in browser. Do not infer decimal/server data from its ring or couple functionality to native labels.
- Validation: 157 automated cases and syntax checks. Built-in ChatGPT navigation was observed live; extension Chrome APIs/events remain mocked. Extension visual QA was blocked because the browser could not reach the local preview server; no live reset was consumed.

## 1.7.0 — 2026-10-23

- Replace the retired `/codex/settings/usage` destination with the current official `https://chatgpt.com/settings/usage`; label the action Open Usage and include a manual Settings → Usage fallback plus account/workspace guidance. Signed-in navigation remains unverified here.
- Compact hover details while preserving readable text, scheduled refresh countdown/date and freshness. Show banked-reset titles and full expiration dates directly on hover. Group identical offers, order by expiry, highlight deadlines within 48 hours and mark expired/missing/incomplete metadata.
- Show last account reset as unavailable: inspected schemas expose grant/expiration fields, not reset-use timestamps. Point to the desktop app’s banked-reset History; do not infer history from allowance changes.
- Recheck optional credit details once at a known expiry before the five-minute cache ends, without repeated expiry-triggered calls. Reuse bounded locale-specific date formatters.
- Align canonical repository links with the NasaatR account rename and add the small Made by Nasaat credit in Settings. Preserve existing settings and permissions.
- Validation: 151 automated cases plus syntax checks. DOM/Chrome/server boundaries are mocked; real Chrome visuals and live-account reset/navigation behavior remain unverified.

## 1.6.0 — 2026-10-17

- Show available-reset titles and expiration dates without a disclosure; include year/time zone and direct Usage links on reset cards and a compact Limits & resets button.
- Add a capsule-shaped remaining-allowance outline to Pill mode, with shared progress/track colors, stale/zero/full states and resize-aware geometry.
- Default number weight to Bold 700; migrate former standard weights while preserving explicit current choices. Keep v1.5 JSON imports compatible and restore their exact font weight.
- Move Track color directly below Show track, including inline editor autosave feedback, and slightly tighten popup spacing without reducing readable type.
- Reuse bounded Intl percentage formatters and sanitized snapshots; compare publication state/focus/badge instead of repeating payload serialization. Retain time-based freshness checks.
- Skip unchanged SVG writes; update Pill geometry only for size/stroke changes and disconnect its resize observer on shutdown.
- Validation: 143 automated cases plus syntax checks. Chrome visual/interaction and live-account reset integration remain unverified here.

## 1.5.0 — 2026-10-17

- Brighten percentage/progress defaults; use a 5 px arc, medium 500 weight, visible track and soft shadow. Migrate former standard values without losing manual colors or positions.
- Remove hide controls from both page circle and pill; keep visibility in the toolbar popup.
- Replace the compact dropdown with a 400 px Overview/Settings layout, larger controls, grouped paired fields, keyboard tabs and preserved section/scroll state on localization.
- Default to English; persist English/Russian/browser-language selection and apply it live to popup, percentage formatting and hover details.
- Redesign hover details with clearer hierarchy, larger text, explicit reset countdown/date and adjustable 12–20 px typography / 240–420 px width.
- Add versioned JSON export/import for all preferences, bounded strict validation, pending-edit flush, storage-error rollback and Undo import until the next manual edit. Backups exclude account/usage/session data.
- Dispose old color-editor key listeners during language changes and retain coalesced writes and in-place usage rendering.
- Validation: 129 automated cases plus syntax checks. Actual Chrome visual/interaction and native file download/import dialogs remain unverified here.

## 1.4.0 — 2026-10-17

- Default to 50 px with a 32–150 px range; migrate the previous default and clamp older custom sizes without resetting colors or placement.
- Darken the widget and popup with neutral ChatGPT-style grays and fit arc thickness to small circles.
- Replace the OS color picker with an inline editor: swatches, RGB, HEX, optional eyedropper, Done/Escape, per-color reset and visible autosave state.
- Autosave complete HEX input without blur; coalesce slider writes and flush the final edit on closing. Preserve rollback and visible errors on failed storage.
- Display server-provided banked reset counts and optional expiration details; distinguish unavailable data from zero.
- Cache optional reset details per account for five minutes, limit their request to three seconds, and preserve usage/counts when that request fails. Read-only: activation opens the official Usage page for review and confirmation.
- Validation: 113 automated cases plus syntax checks; actual Chrome UI/eyedropper and live-account reset integration remain unverified here.

## 1.3.0 — 2026-10-17

- Default to a 90 px dark percentage-only circle; move arc to the outer edge with no default track or shadow.
- Move window/reset/freshness details into a styled, bounded hover/focus tooltip with Escape dismissal and hover persistence.
- Add exact 48–320 px sizing, independent validated colors/HEX inputs, color presets, and separate color reset.
- Add manual arc width/caps, numeric scale/weight/decimals, background opacity, track/shadow/alerts, tooltip timing and 30–300 second polling.
- Replace the malformed settings glyph with a symmetric SVG cog.
- Migrate the former 148 px default while preserving other custom diameters; appearance reset preserves mode, placement, monitoring and usage.
- Render tooltip content only while open, retain in-place UI updates and coalesced pointer movement.
- Respect longer user-selected polling intervals in hidden tabs.
- Validation: 92 automated cases plus syntax checks. The redesigned UI is not target-verified in Chrome here.

## 1.2.0 — 2026-10-17

- Replace the floating card with a circular remaining-allowance meter.
- Drag from any free part of the circle or pill; keep buttons and keyboard controls usable.
- Add an immediately visible 96–240 px circle-size slider to the popup, with old-size migration.
- Update circle text and SVG attributes in place; coalesce pointer movement by animation frame and throttle generation-state DOM checks.
- Avoid unchanged toolbar repaint calls and serialize settings writes to prevent rapid-edit data loss.
- Preserve modes, themes, account isolation, polling, stale/error states and safe storage behavior.
- First publication to this repository, with a versioned ZIP and SHA-256 checksum in downloads/.
- Validation: 73 automated cases and syntax checks. New UI not target-verified in Chrome here.

## 1.1.0 — 2026-10-17

- Shared widget/popup design, persisted bounded dragging, panel/pill/icon-only modes.
- Per-tab and selected-source toolbar percentages, lifecycle-safe session snapshots and freshness checks.

## 1.0.0 — 2026-10-17

- Automatic server-backed Work/Codex allowance, duration-aware windows and account/workspace isolation.

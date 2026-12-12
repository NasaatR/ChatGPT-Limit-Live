# ChatGPT Limit Live 2.2.0

12 December 2026 · Manifest V3 · Made by Nasaat

## Source and installation

- W33_ChatGPT-Limit-Live_v22_Ultra.zip, v2.1.0, SHA-256 `ff762ba293fb8a21dc516b1a2a5133783356243928600ab60067b9eefbbc7fdf`.
- The W33 delivery omitted all three PNGs named in the manifest. The initial result was 265 passes and one missing-icon failure. Only the 16, 48 and 128 px PNGs were recovered from the earlier ChatGPT-Limit-Live-v2.1.0.zip build with SHA-256 `823149236957a8836596404db754679647b8a89f04a3e79f96645ecf3d963a1b`. This is a separate build from the historic v2.1.0 checksum in downloads. W33 remains the source of all existing scripts.
- Unpack the main ZIP and select `ChatGPT-Limit-Live/extension` under **Load unpacked** in `chrome://extensions`. To upgrade, back up the old folder and portable settings, replace the contents at the existing extension path and use **Reload**. Refresh ChatGPT tabs. Keeping the same path retains unpacked identity. Removing the extension can clear local settings.
- The permission list remains `storage` and `alarms`. Matches stay limited to `https://chatgpt.com/*`. No new runtime dependencies, clipboard grants, host grants, telemetry, automatic redemption or publishing.

## Reasoning and runtime

The selected model can arrive through a recognized usage field or visible, scoped composer controls. The model, five reasoning levels, dot indicator and speed are allowlisted. Model and speed changes invalidate incompatible estimates. Instant has no tier forecast. An unknown level stays unknown. The lightning badge indicates Fast 1.5x speed. No billing factor is inferred from this label.

Each account and limit window has its own bounded series of numeric observations. Rates are the sum of percentage-point declines divided by the summed hours of matching adjacent samples. Only intervals with the same model, speed and effort qualify. The history covers up to one hour, with at least five minutes of matching observations and no individual interval longer than ten minutes. Crossings, refunds and expired windows break continuity. The controller does not assign a change of active selection to a previous sample.

The popup compares High, Max and Ultra. The primary meters use the active level when measured, otherwise the pooled rate or elapsed-period average. A forecast is tied to the observation time. For a profile with two periods the earliest exhaustion before its own refresh limits the estimate. The ≥ mark means a refresh is expected first. An em dash means there is no usable positive rate or a period lacks sufficient evidence. Simultaneous tasks in the shared pool can influence these local estimates. They are planning aids.

See [ChatGPT Work and Codex](https://help.openai.com/en/articles/20001275-chatgpt-work-and-codex) for the picker and factors affecting usage. The scoped DOM and usage fields are compatibility adapters for an evolving interface.

## Profiles and saved resets

The profile switch in Settings → App controls session-only comparison. Labels use plan metadata. Only periods actually received are rendered. Work can show a single weekly balance and Personal can show both. Profile badges, selection text and cached timestamps remain distinct in either theme. A countdown uses the actual credit expiry. Unknown expiry is shown explicitly.

The advisor considers a confirmed, compatible full, weekly or five-hour credit under 48 hours from expiry. It checks active, fresh profile data and the next natural refresh. For a predicted shortfall it suggests reviewing redemption 15 to 5 minutes before depletion. When the credit will expire first, the corresponding pre-expiry window is optional for a planned task. Within the final margin the cue becomes “now”. A depleted quota can warrant immediate action. When a scheduled refresh is sufficient, wait for it. No time window is proposed on insufficient or stale evidence. Times use the browser's locale and time zone. The user must confirm the account, credit and eligibility in ChatGPT.

## Interface and transfer

- Neutral chrome and borders, green healthy meters, amber warnings, red critical readings, cyan Fast, violet Ultra. Personal and Work have separate label colors. Alerts also use words, symbols, and timing. Existing gauge overrides remain usable.
- The popup has an outer limit of 400 × 600 CSS px. Longer settings and secondary content scroll inside the panel. Controls wrap on narrow screens. Focus and open disclosures survive timer ticks.
- Settings support RU and EN, grouped controls, live preview, exact values, per-parameter reset and acknowledged saves. Use a double-click on a slider or Delete. S and O open settings and overview. Digits 1–5 switch groups. C and R copy status and refresh on Overview. The shortcuts follow physical key codes and ignore editing targets.
- Copy appearance or the full preference snapshot, then import from the clipboard. Clipboard access depends on browser policy. The JSON and file fallbacks remain available. Exports exclude usage, tokens and account identities. Appearance import preserves unrelated settings. Undo is available after a successful import.
- The earlier Round 1 notes are retained in ASTRA_CHANGES_R1.md. Round 2 notes and historical checksums are unchanged.

## Verification


- Node.js 24.24.0 ran all 322 unit, integration and simulated DOM cases, with 322 passes, zero failures, zero skips and zero cancellations. The full command used `node --test --test-isolation=none tests/*.test.cjs`. The 314 earlier cases also passed with normal process isolation and the 8 additional UI cases passed separately. All 10 runtime scripts passed JavaScript parsing.
- The previous exact version assertion now checks 2.2.0. The v2.1 all-gray tests now enforce neutral chrome outside specific semantic marks, with positive color checks and checks for left-edge stripes. The existing interaction and layout matrix remains in the suite. Optional `SMOKE_TIMEOUT_MS` extends waits on busy hosts.
- Chromium Headless Shell 143 rendered the RU 400 × 600 dark two-profile popup with fixture data, a five-dot Ultra label, a Fast badge, the redemption window and three estimates. The full `npm run test:browser` matrix is included but remained unverified due to Chromium launch and screenshot timeouts under host contention. No claim is made for unobserved combinations.
- Full Chromium 156 could not create the disposable profile socket in this environment. Native installation, an in-place Chrome upgrade, actual service worker lifecycle, production account responses and live redemption were not tested. No actual usage was consumed.
- `python package.py` validates manifest references, package version, permissions, per-file archive integrity and SHA-256. The delivery contains the ready-to-load extension folder, complete source, tests, notices and matching deterministic 2.2.0 ZIP under downloads.

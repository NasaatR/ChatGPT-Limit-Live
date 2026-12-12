# ChatGPT Limit Live 2.1.0 · Astra Round 2

12 December 2026 · Chrome Manifest V3 · NasaatR · MIT

## Install or update

**Existing v2.0.0 source.** Extract `W19_ChatGPT-Limit-Live_r2_astra.zip` over the project directory containing `package.json` and `extension`. The patch has no enclosing directory. It contains only the files changed or added against `W19_ChatGPT-Limit-Live_r2.zip`. Back up any local edits to those files first.

**Fresh install.** Extract `ChatGPT-Limit-Live-v2.1.0.zip` to a permanent folder. Enable Developer mode in `chrome://extensions`, choose **Load unpacked** and select the inner `extension` folder. No build is required.

**Update and recovery.** Keep the existing unpacked extension path to retain the Chrome identity. Export all settings from Backup, update the files in place, click **Reload** and refresh open ChatGPT tabs. To roll back, restore a working v2.0.0 copy including the three icons at the same path and reload. The patch preserves the settings schema and includes no delete operations.

## What users see

| Area | Behavior |
| --- | --- |
| Shared allowance | Work, Codex and Excel share one displayed allowance. One valid pool is selected. Weekly and five-hour windows remain independent. Missing windows stay absent. |
| Model and speed | Reported GPT-6.3 Astra and Fast 1.5x context is shown with a neutral lightning symbol. Instant is marked as zero shared usage. A speed label never multiplies a server percentage or burn rate. |
| Comparison | Open or switch between profiles in ChatGPT and wait for each reading. The popup shows anonymous side-by-side cards with check times. Closed profiles are labeled as cached. The selected account supplies detailed meters, status copy and refresh. |
| Deadlines | Each profile displays its nearest full reset deadline. The selected profile lists available credits with local Use by dates. A one-second timer uses absolute time. Below 48 hours it gains an outline and clock, below 24 hours it switches to high contrast. At zero it shows expiry. Unknown dates remain unknown. |
| Advisor | Under 48 hours, the earliest future full reset is compared with the projected shortage and automatic refresh of each window. If timing is uncertain, the hint asks for review. Users confirm any action on the Usage page. |
| Controls | **Settings → Widget** toggles the forecast and advice. **Settings → App** clears or re-enables comparison for the current browser session. **Settings → Backup** supports copying, inspecting, importing and undoing a settings snapshot. |
| Keyboard | Physical C and R work under English and Russian layouts. Digits 1–5 and their keypad equivalents switch settings sections. Double-click, Delete or Backspace resets the focused slider. Exact inputs can exceed slider stops within numeric, geometry, percentage and timer safety limits. |

## How the estimate works

Each verified account and each period has an independent history of up to 62 numeric samples. For observations 5–60 minutes apart the recent rate equals the decrease in remaining percentage points divided by the elapsed hours. Rising balances and period changes invalidate prior samples. Before a recent rate is available, a window average requires at least five elapsed minutes and 0.5 percentage points spent.

If 30% remains and the balance fell by 6 points in 30 minutes, the estimate is 2.5 hours at 12 points per hour. The ETA is anchored to the last reading. If the scheduled refresh arrives sooner the UI shows the time to refresh. Flat samples, stale data and unusable timestamps suppress speculative exhaustion times. The estimate can change with workload. No reset is automatically consumed.

## Data boundaries

- The parser accepts recognized named, nested or tagged shared pools and legacy `rate_limit` responses. It rejects conflicting percentages and excludes Chat-only and Instant-only meters. It prefers Use by fields over a generic expiration. A grant time never becomes a deadline.
- The content script checks the session again after polling and before committing. Raw tokens, names, email addresses, account IDs, arbitrary server labels and credit IDs are excluded from persisted usage and popup data. An internal SHA-256 digest of the user and workspace separates readings. It is a pseudonymous local key and stays out of the popup, status copy and settings exports.
- The worker compares at most six profiles in `chrome.storage.session`. It filters entries at 48 hours, clears the comparison on sign-out and excludes private tabs. The session switch does not disable normal monitoring. It is excluded from portable settings. Re-enabling comparison repopulates it from open tabs.
- The separate polling cache uses `chrome.storage.local`. A successful write keeps at most eight entries from the last hour. Without further writes older entries may remain on disk. A matching verified account can reuse a reading for under 20 seconds and reset details for under five minutes, with expiry and native reset checks. No closed account is polled in the background.
- The extension still requests only `storage` and `alarms` and runs on `https://chatgpt.com/*`. All monitoring calls are same-origin GET requests. The existing bridge uses request activity as refresh hints. No prompts or response bodies are read by that bridge. No telemetry or new runtime dependency was added.

## Verification and limits

The W19 source has SHA-256 `8ddeb2c78f45d1f04a030e75c2715cedb15243c47fd818b2a815a674fc6a3150`. It omitted the three PNGs named in the manifest. The supplied tree initially passed 231 of 232 tests. Restoring the 16, 48 and 128 px PNGs byte-for-byte from `ChatGPT-Limit-Live_astra_r1.zip` restored 232 of 232. All three icons have equal RGB channels.

| Check | Result |
| --- | --- |
| `npm run check` | All ten runtime scripts parsed. |
| `npm test` | 264 unit and integration tests passed. No skips. Includes a corrected legacy sizing assertion for direct 401 and 4096 px commits, plus invalid and unsafe input checks. |
| `npm run test:browser` | 120 base popup views and 24 two-profile views. EN/RU, light/dark, 320–400 CSS px, text spacing, reduced motion, narrow 320 × 256 focus and scrolling, on-page widgets, contrast cues, live deadline transitions, status copy, import and slider resets. RGB equality was checked on captured pixels across the tested surfaces. |
| `python3 package.py` | Generated the complete source and unpacked extension archive. The patch was applied to a clean copy of W19 and compared byte-for-byte with the working source. |

Test environment used Node.js 24.24.0, Python 3.12.16, Playwright 1.62.1 and Chrome for Testing Headless Shell 151.0.7922.34. Set `CHROMIUM_PATH` to select an installed Chromium binary for the optional browser suite. The sandbox emitted an npm configuration warning about `http-proxy`.

Chromium rendered the deployed scripts with simulated extension APIs and synthetic usage responses. The full desktop browser could not create its process singleton socket in the sandbox. Native installation, a real signed-in account, live server response variants and a comprehensive accessibility audit remain unverified. The reflow checks target WCAG 2.2 AA at 320 CSS px. This is an unofficial integration and response formats may change.

## Changed files

- Release and documentation include `package.json`, `extension/manifest.json`, `README.md`, `README.ru.md`, `CHANGELOG.md` and this file.
- Runtime changes are in `extension/core.js`, `content.js`, `background.js`, `ui.js` and `popup.js` under the same directory.
- Restored files are `extension/icons/16.png`, `48.png` and `128.png`.
- Tests under `tests/` include `astra-r2.test.cjs`, `mv3-edge-cases.test.cjs`, `runtime.test.cjs`, `popup.test.cjs` and `browser-smoke.cjs`.

The complete archive preserves the upstream license, repository attribution, packaging script and historical notes. No publication or changes to the upstream repository are included.

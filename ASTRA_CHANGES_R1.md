# ChatGPT Limit Live 2.0.0 · Astra Round 1

12 December 2026 · Chrome MV3 · Based on NasaatR’s 1.9.6 source archive

## Apply the patch

Extract the original `ChatGPT-Limit-Live.zip`, then extract `ChatGPT-Limit-Live_astra_r1.zip` at that repository root with replacement enabled. The archive has no outer folder. Keep the existing scripts, license and tests. Only changed and new files are included.

For an existing unpacked installation, keep the same folder and reload the extension in `chrome://extensions`. For a new installation, enable Developer mode, select **Load unpacked** and choose the merged `extension` directory. Refresh open ChatGPT tabs.

The source ZIP has SHA-256 `ca011cda53fa7fe6869deffcac67492f5c68094745e30ebdfdf5da2448f41537`.

## What changed

| Area | Behavior in 2.0 |
| --- | --- |
| Allowance | The popup, widget, copied summary and toolbar identify Work, Codex and Excel as one pool. Plain Chat and Instant are excluded. The extension takes percentages from the server. |
| Model and speed | GPT-6.3 Astra and Fast 1.5x appear when recognized metadata is present. The speed label is informational. Percentages, thresholds and pace calculations are unchanged by model or speed. |
| Saved resets | A recognized full reset reads “Full reset (Weekly + 5 hr)” or “Полный сброс (неделя + 5 ч)”. A local Use by timestamp and a time-left label are separate from regular window refreshes. Equivalent credits share a row. Earliest deadlines come first. |
| Urgency | Below 48 hours a clock and outline appear. Below 24 hours the label switches to higher contrast. At 48 hours the style is neutral. At 24 hours the outline remains. Expired and unknown deadlines have explicit labels. The toolbar chooses the nearest upcoming deadline. |
| Monochrome | Light, dark and automatic themes use neutral surfaces, full borders and text or shape cues. There are no colored left stripes. RGB source values remain editable and exportable. Grayscale conversion is applied at display time, including the toolbar badge. |
| Interaction | Responsive settings tabs, aligned meters, visible update and copy controls, keyboard focus restoration, and card scrolling at narrow widths. Motion responds to value changes and user actions. Reduced motion disables transitions and animated feedback. |
| Controls | Sliders expand around exact entries. Double-click or Delete resets one value, preserving coupled values where valid. Physical C and R shortcuts work under EN and RU layouts. Top-row and keypad digits 1–5 switch Settings sections. Composing, modified, repeated and editing keystrokes are ignored. |
| Packaging | The supplied ZIP omitted all three PNGs referenced by the manifest. New neutral gauge icons at 16, 48 and 128 pixels match the popup mark. The package and manifest both declare 2.0.0. |

## Compatibility and implementation

- `extension/core.js` tries an explicit unified or shared pool, then a tagged shared entry, then the legacy `rate_limit`. It selects a single valid source. Arrays, named windows and primary/secondary slots are supported. A duration takes precedence over a label. Repeated windows are deduplicated. Separate limits stay separate. An invalid response produces the unsupported state.
- The parser accepts reported `used_percent` or `remaining_percent` in the range 0–100. It understands weekly and five-hour durations of 604800 and 18000 seconds. The weekly-only preview uses the same selection logic as the live widget. No second window is invented.
- `saved_resets`, `banked_resets` and `rate_limit_reset_credits` can carry the count and available item details. The adapter checks `use_by`, `use_by_at` and `expires_at`. An unknown count remains unknown. Grant dates never become deadlines. The server count remains authoritative if details arrive late.
- `extension/content.js` retains account-scoped caching, skips redundant detail requests when inline deadlines are complete and rechecks after an expiry or native reset. The page bridge emits bounded refresh hints. It does not inspect request bodies or debit usage. Existing session and usage reads are GET-only. The Usage link takes the user to ChatGPT for confirmation. No code consumes a reset.
- The service worker keeps sanitized snapshots. Manifest permissions remain `storage` and `alarms`, with site access limited to `https://chatgpt.com/*`. Settings JSON excludes usage, session credentials and account identifiers.
- Both backup formats keep envelope version 1 and accept appearance versions 4, 5 and 6. Earlier snapshots can omit the later mini-widget options. Appearance imports retain unrelated app settings. Version 1.x exports still validate against their original bounds. Version 2 saves exact sizes beyond the former preset ceilings. Numeric safety, geometry, percentage domains and browser timer limits still apply. See [English](README.md) or [Russian](README.ru.md) for the controls.
- `extension/tooltip.js` and `extension/layout.js` fix re-opening after Escape, card placement, drag capture and focus after expanding a pill. The popup preserves selection through language changes. A double-click near the low end of a slider no longer accidentally shrinks the neighboring arc or critical threshold.

## Verification

| Check | Result |
| --- | --- |
| Original source | 208 of 208 tests passed before edits. The original 13 test files are unchanged. |
| `npm run check` | All ten runtime scripts parsed. |
| `npm test` | 232 passed, including 24 new regression cases in `tests/astra.test.cjs`. Zero failures and zero skipped. |
| `npm run test:browser` | 120 popup views in headless Chromium 141 across 320, 360, 375, 390 and 400 CSS px. Both languages, both themes, all six views, increased text spacing in half the combinations, reduced motion and target dimensions were checked. |
| Rendered color | Exact channel equality was checked on 48 popup screenshots, an edited RGB preview, circles, pills, hover cards and a stacked pair. All three PNG icons were checked separately. |
| Input and widget | Large typed values, fractional arc width, double-click and keyboard resets, Russian physical shortcuts, focus return, pointer and keyboard expansion, viewport fit and inline deadline handling were exercised on synthetic data. |
| `python3 package.py` | Validates manifest paths and generates a full local archive after the overlay. Generated bundles and checksums are excluded from this patch. |

Node 24.24.0 and Python 3.12.16 were used. The optional browser checks require Playwright, tested with 1.62.1. Supply `CHROMIUM_PATH` when using a separate Chromium executable. No dependencies are required for the extension or the Node test suite.

## Limits of verification

The browser tests load the real popup and isolated content scripts with simulated Chrome APIs and intercepted local responses. The service worker and bridge run in their own test harnesses. A signed-in session, actual MV3 installation, live toolbar pinning and reset consumption were outside these checks. Reflow checks cover specific WCAG 2.2 criteria and do not establish full conformance.

The internal usage service can change independently of the public product. The optional pool, model and reset field aliases are defensive mappings tested with fixtures. The public descriptions below explain product behavior and do not specify a stable wire schema. For release QA, compare a weekly-only and a dual-window account with ChatGPT Usage, verify the workspace, then confirm that a saved deadline matches local time without spending a reset.

- [Using Codex with your ChatGPT plan](https://help.openai.com/en/articles/11369540-using-codex-with-your-chatgpt-plan)
- [Agent speed settings](https://learn.chatgpt.com/docs/agent-configuration/speed)
- [Managing usage with Astra in Work and Codex](https://help.openai.com/en/articles/20001516-managing-usage-with-gpt-6-astra-in-work-and-codex)

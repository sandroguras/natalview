# NatalView workspace goal

Match Astrocogy SkyStudio across the agreed workflows in visual quality, functionality, interaction, accuracy and ease of use. Keep NatalView’s design and preserve three distinct surfaces — the main calculator, the standalone workspace and the separate detailed dashboard.

## How we work

1. Codex owns priorities, architecture, integration and final review. Pick the most important unresolved user workflow from the comparison. Define the expected outcome and a reproducible check before coding. Group related fixes into one milestone.
2. Claude leads research, design audits, implementation, debugging, testing and documentation. Divide independent tasks by file ownership and work in parallel. Use available weekly quota information to balance work. Prioritize Claude when it has more capacity. If Claude runs out, record the next action and pause development until its quota resets.
3. Share only relevant files, changes and test results. Run focused checks during development and full repository verification at milestone close. Keep passing logs quiet. Reuse evidence while it still applies. Repeat screenshots and browser checks when a change or an unresolved question warrants them.
4. Codex reviews the diff and verifies the affected workflows on desktop and phone, including keyboard, touch, accessibility, themes, localization and calculation checks where relevant. Preserve existing behavior and privacy. Use synthetic charts and exclude private data from logs and evidence.
5. Commit verified milestones locally. Never push, deploy or publish without explicit authorization. Continue autonomously between milestones. Report significant decisions, verified outcomes and blockers.

## Evidence and completion

Keep one short handoff linking to feature reviews. Record what changed, decisions, open issues and the next priority. For each agreed workflow, compare equivalent inputs and settings in both tools. Record the NatalView revision, SkyStudio observation date or version, steps, expected and observed results, and supporting evidence. Mark each dimension matched, partial, missing or unverified. A visual match alone establishes only appearance.

Finish when all agreed workflows have reproducible evidence of parity across applicable dimensions, the experience is consistent with NatalView and no critical issues remain. Keep unverified claims open.

## Current handoff

Codex and Claude · V121 · local only

- Keep the V89 main window as the visual reference. Serve it through `/workspace/`. Its left menu opens `/dashboard/` and `/workspace/timing/`. The chart's Dashboard button also opens the separate dashboard. The timing workspace contains the newer controls described in the [wheel review](wheel-review.md).
- The original English interface runs from the same prototype sources. New navigation labels and both companion pages use the site's locale. The generated explorer HTML is ignored by Git and rebuilt before development and production builds. Restart dev after editing the prototype.
- In Chrome at 320, 390, 1280 and 1605 CSS pixels, compare the original and hosted header, sidebars, heading, view switcher, canvas, playback and planet panel. All eight rectangles matched at each size. The left menu has one additional timing entry. The right menu retains the extra chart actions at the end.
- Verified an edited synthetic chart and saved custom layout on the separate dashboard round trip. Checked the dashboard's 17 cards, planet to wheel and back with the same clock, unknown birth time, both themes and all four original view controls. The [calendar](wheel-review.md) regression is fixed. Physical-device gestures, translation of the English prototype itself and direct SkyStudio parity remain unverified.

## V117 baseline

`/workspace/` runs independently. The main calculator links to it with a private chart fragment. Astrocogy evidence comes from the V113 layout comparison at 1605 × 1260 and [earlier notes](competition.md). It doesn't establish matching dates.

## Comparison

- Astrocogy shows a timing grid and two stacked circular views. NatalView has bands, a tunnel and paired wheels (V114).
- Both have tool rails. NatalView adds icon-only mode and digit shortcuts. Astrocogy shortcuts are unverified.
- Both keep AC/MC tracks visible.
- NatalView jumps to the next year or month ruler (V115). No equivalent was checked.

## Implemented

1. Open the exact chart and settings from the main page.
2. Fit the tunnel, both rails and clock without page overflow.
3. Label the synthetic example clearly and offer a route to the visitor's chart.

## Gaps and design risks

- Physical touch, Safari and native translation review remain open.
- Two expanded rails can squeeze the tunnel.
- Phones need the chart and scrubber together.

## Privacy risks

- The link fragment contains birth data. Keep it out of queries, analytics, logs, canonical and social URLs.
- Copied links and browser history can expose it.
- Store layout preferences only, never the chart or selected minute.

## Repeatable QA targets

- Valid, malformed and missing hashes, reload and Back work in all 13 locales.
- Chart settings match the source page. Network requests contain no birth data.
- Unknown birth time hides birth-dependent bands and angles.
- Check 320 × 780, 1440 × 900 and 1605 × 1260 in both themes.
- Keyboard focus survives rail changes. Fields keep digit input. Phone targets reach 44px.

## Verified locally

Chrome passed the calculator link and dashboard checks in 13 locales plus an unknown-time chart. The English sample, invalid link recovery and hash changes passed from 320 to 1605px. Three round trips retained sidereal, mean node and manual offset settings. The synthetic tests checked outgoing requests for the test fragment and place name. Verify passed with 2709 tests and 45 skipped. Build passed.

Next compare chart styling, wheel layers and timing controls at a common instant. Keep the workspace independent. Local handoff by Claude Code and Codex on codex/time-explorer-milestones.

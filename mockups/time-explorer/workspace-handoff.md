# NatalView workspace goal

Improve NatalView Time Explorer until it matches Astrocogy SkyStudio across the agreed workflows in visual quality, functionality, interaction, accuracy and ease of use. **V89 is the design and navigation reference for the main window.** Use SkyStudio to identify gaps and benchmark results. Preserve NatalView’s visual identity and all functionality added since V89.

## Design and navigation

- Keep the main calculator separate. Its Time Explorer link opens `/workspace/`, the V89 main window restored in commit `4540980`.
- Preserve the left navigation and its groups, the top toolbar, the central Orbit, Tunnel, Side and Wheel controls, the large chart, the planet and transit list, the right chart tools and the bottom timeline and playback controls. Keep their order, proportions and responsive behavior unless the owner explicitly requests a redesign.
- Keep the detailed dashboard at `/dashboard/`. Both Dashboard controls open that page. Never embed its cards or run its calculations behind the main chart.
- Keep advanced timing tools at `/workspace/timing/`, reachable from the left menu. Preserve newer features such as wheel zoom, layer ordering and appearance presets. Carry the active chart and selected time between tools while keeping birth details on the device.
- Fit new features into the existing controls or the relevant companion tool. If a proposed improvement would displace V89 navigation or shrink the main chart, preserve the layout and record the design decision for review.

## How we work

1. Codex owns priorities, architecture, integration and final review. Pick the most important unresolved user workflow from the comparison. Define the expected outcome and a reproducible check before coding. Group related fixes into one milestone.
2. Claude leads research, design audits, implementation, debugging, testing and documentation. Divide independent tasks by file ownership and work in parallel. Use available weekly quota information to balance work. Prioritize Claude when it has more capacity. If Claude runs out, record the next action and pause development until its quota resets.
3. Share only relevant files, changes and test results. Run focused checks during development and full repository verification at milestone close. Keep passing logs quiet. Reuse evidence while it still applies. Repeat screenshots and browser checks when a change or an unresolved question warrants them.
4. Codex reviews the diff and verifies the affected workflows on desktop and phone, including keyboard, touch, accessibility, themes, localization and calculation checks where relevant. Preserve existing behavior and privacy. Use synthetic charts and exclude private data from logs and evidence.
5. Commit verified milestones locally. Never push, deploy or publish without explicit authorization. Continue autonomously between milestones. Report significant decisions, verified outcomes and blockers.

## Evidence and completion

Keep one short handoff linking to feature reviews. Record what changed, decisions, open issues and the next priority. For each agreed workflow, compare equivalent inputs and settings in both tools. Record the NatalView revision, SkyStudio observation date or version, steps, expected and observed results, and supporting evidence. Mark each dimension matched, partial, missing or unverified. A visual match alone establishes only appearance.

For main-window changes, compare against the original V89 prototype at the same viewport, theme and chart settings. Check the menus, chart, playback controls and interactions at 320, 390, 1280 and 1605 CSS pixels. Verify that the dashboard opens independently and that a round trip through the companion tools preserves the chart and selected minute.

The final delivery plan freezes features at 02c23fa. Stop after a verified local candidate with reproducible core workflow evidence, passing required checks and no unresolved blockers. Record gaps in competitor evidence and defer scope expansion.

## Current handoff

DONE · Codex and Claude · codex/time-explorer-milestones · local only

Release candidate `9f180e15b3ae63bf49f6900da24832c0d4d9a955` includes the feature freeze and quality fixes. The final handoff commit changes documentation only. No known release blockers remain in the frozen scope. No push, merge or deployment.

[Time Explorer](http://127.0.0.1:52938/workspace/) · [Day Dashboard](http://127.0.0.1:52938/dashboard/) · [Advanced Timing](http://127.0.0.1:52938/workspace/timing/) · [Calculator](http://127.0.0.1:52938/)

Final verification on Node 24.18.0 passed `npm run verify` with 2,945 tests passed, 45 skipped and zero Svelte diagnostics. All 1,476 offline tests passed with `node --test mockups/time-explorer/*.test.mjs`. The baseline diff check and `npm run build` passed. Build warnings included chunk sizes and optional platform bindings. For the local preview use `npm run preview -- --host 127.0.0.1 --port 52938 --strictPort`.

Twelve Chrome candidate smoke runs passed. They covered the ten natal placements, ambiguous Moon, chart dot, timeline dot, repeated Saturn passes, Dashboard and Timing tolerance switch, wider contact, comparable Jupiter pass, Back and reload, calculator edit, phone Wheel clearance and keyboard focus mode. Stop here. The deferred work below requires a new request.

### Quality audit

Can a reader move from a placement to the right dates and back on a small screen? Use the synthetic examples below and [the timing comparison](transit-review.md). Chrome checked the following on the frozen feature set and targeted fixes.

- Rebuilt the V89 prototype from ee4985d. The eight default regions matched at 320, 390, 768, 1280 and 1605 CSS pixels. Both themes and all four chart modes opened. After selecting Saturn on a 320px Wheel, the guide covered the chart. The wrapped actions now sit below it, clear of layers and playback. Keyboard selection, focus return and the dialog name were checked. Emulated touch at 844 × 390 scrolled in Scroll mode and moved the chart without scrolling in Move mode.
- Round trips through Dashboard and Timing passed in 13 locales with synthetic data. On Russian at 320px a wrapped return button moved repeatedly under the pointer. The button now highlights in place. Compare other exact passes keeps the selected tolerance, checked with Jupiter square Midheaven on 7 October 2028. Chrome request checks found no sample date, place or fragment in the tested requests. The private fragment can still be exposed by copying a link or sharing browser history.
- Timing, Electional search, Derived charts, Planet returns, Lunar cycle, Relationship charts with sample B, Calendar wheel, Jyotish, Releasing studio, Transits and Fixed stars opened with their panes and returned to Explorer. This checks access only. A local Chrome run took about one second to ready the chart including a 300ms test delay, then 124ms from exact selection to results. These are single-run observations.
- The supplied SkyStudio wheel and dashboard show comparable Sun and Moon placements, chart modes, transit marks and active rows. Visual coverage is partial. Identical inputs, calculations, interactive paths and practical comprehension in SkyStudio remain unverified. No accessible comparison tab, human usability session, physical touch device or Safari run was available. Claude reviewed source. Codex ran synthetic tests. The V89 prototype still uses English. Native-language review, broader devices, reader feedback and additional charts belong in the future roadmap.

- What does my natal placement show, and when can I inspect a contact? In the synthetic sample on 15 March 2026 UTC, select Sun, Explain natal placement. Compare 10°22′ Capricorn, house 10 at birth with Pisces on the timeline. Open the upcoming contact, inspect the explanation and return. All ten sample longitudes and houses matched the Swiss calculation. Astronomy Engine differed by at most 11 arcseconds rounded for those longitudes. For an unknown London time on 2 January 2000 the Moon crossed signs, so the guide withheld sign meaning, house and transit jump. The Sun retained a qualified comparison. High latitude Lahiri showed the Porphyry fallback.
- Chrome verified desktop and phone guide navigation, keyboard focus, Back, reload and the German calculator edit. Verification passed with 2,945 app tests, 45 skipped, 1,476 offline tests and a production build.

- Calculator continuity landed in 75df3f9 and the [main calendar correction](wheel-review.md) in 7c24e67. Production build and verification passed with 2,927 tests, 45 skipped and 1,460 offline tests. Chrome matched all eight V89 layout regions at all four widths.

- Can I edit a chart and return to the date I was studying? From Time Explorer choose Side, light, Venus, Natal off, 90 days and a different date and minute. Open Dashboard or Timing, edit in the calculator and follow Time Explorer. English and German Chrome runs retained the chart, view and minute. Dashboard Back and Forward passed. This applies to same-tab navigation, matching birth date and place, including a corrected time. Reloading the calculator or opening a new tab starts fresh. The additional state is a trip token and display preferences. Matching and the minute stay in memory.
- V121 reset the main view on return. In Chrome, choose light Side, 90 days, Venus and Natal off. Visit Dashboard, then Advanced Timing, then Time Explorer. All settings now survive. Also checked the Hour range, keyboard controls, dragged camera, zoom, leaving during a Wheel turn and a fresh visit with defaults. Only eight display fields travel in the new history state. Studio pane cameras remain independent.
- Chrome Back previously lost the view. Set Side, Venus and a different date, open a companion tool, go Back, Forward, Back and reload. The Explorer retained the selected minute and view with both the sample and an edited German test chart. Only one history entry was added. Reload depends on SvelteKit’s internal history key, so retest after framework updates. Forward restores the original companion entry, with later edits there unverified.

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

The V117 notes above are historical. The local release candidate supersedes their test counts and priorities.

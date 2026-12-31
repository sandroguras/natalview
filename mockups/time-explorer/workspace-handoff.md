# V117 standalone workspace handoff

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

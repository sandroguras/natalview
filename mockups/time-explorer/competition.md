# NatalView and SkyStudio comparison

## V77 baseline

This review separates the [standalone English prototype](README.md) from the [SvelteKit application](../../README.md). A prototype feature counts toward the experiment only. Product readiness requires a reachable app path, localized controls, accurate output, privacy checks and regression coverage.

### Direct comparison

Codex compared Timing studio and [SkyStudio Workbench](https://astrocogy.com/skystudio/work) in the existing tabs using the London sample for 31 December 2026. The same date and sample remove most chart differences. The clocks used different times of day, so this comparison excludes minute-level agreement.

- **Visuals** Both show timing bands alongside Connections and Tunnel. NatalView uses a gold cursor and a permanently visible range selector. SkyStudio gives more vertical space to its bands and fits the active-period explanation below. NatalView's extra profection month row and day subdivisions become thin strips at twelve years.
- **Functionality** The Mercury year, Venus month, Spirit in Cancer, Fortune in Aquarius, Mercury Firdaria and Jupiter decennial agree for the sample. Night conventions, short subdivisions and other birth locations still need independent cross-checks.
- **Interaction** V77 supports clicking a period, dragging through time, keyboard traversal, previewing boundaries, changing the year convention and exporting CSV. Local Chrome checks exercised these operations. Equivalent reference shortcuts and gestures remain unverified.

### Reproducible design checks

Build the offline file and select Timing studio, Local panorama and Chart studio at 320 × 780 and 390 × 780. At the top of the page, check the first pane, open each header menu with the keyboard, then undo and redo a layout change.

- **Fixed in V77 follow-up** Undo and Redo measured 31 × 44 CSS pixels on both phones. Both now measure at least 44 × 44. At 320px, the timing canvas starts 48px higher and all three layouts fit without horizontal page overflow.
- **Open** Timing studio still puts the first canvas 511px down a 780px phone screen at 320px width. Prototype a collapsible secondary toolbar while keeping the workspace, chart selector and time controls reachable. Pass when a full major period, its dates and the next-period control are visible together without a preliminary scroll.
- **Addressed in V77 follow-up** Twelve years compresses the decennial day track below legible widths. A 30-day range with five-day ticks and a return action now lets users inspect subdivisions. Chrome verified the date and range round trip.

### Additional public evidence

The [Astrocogy laboratory](https://astrocogy.com/laboratory) is a discovery index. Its listings alone cannot establish accuracy or availability inside the workbench.

| Candidate | NatalView evidence | Acceptance check |
| --- | --- | --- |
| [Chart exchange](https://astrocogy.com/astrology/aaf-exchange) | V79 supports CSV and a subset of AAF. External application compatibility needs independent fixtures. | Round-trip synthetic charts with west longitudes, fractional offsets, unknown times and malformed records. Require a local preview before saving. |
| [Primary directions](https://astrocogy.com/astrology/primary-directions) | The prototype Directions pane uses the progressed Sun's arc. | Expose primary directions separately with an explicit method and time key. Verify date, arc and direction against independent examples. |

## Claude research backlog

Claude reviewed Astrocogy's public pages, the prototype documentation and the application source. Codex checked the timing and search listings and compared the live sample. Advertised features still need hands-on tests. We have no evidence that every tool is available in the free workbench.

### P1 · Prototype

1. **Deeper releasing, implemented in V78.** [Astrocogy describes four levels](https://astrocogy.com/astrology/zodiacal-releasing). The V78 prototype calculates visible Spirit and Fortune intervals at all four levels. Tests cover child boundaries and opposite-sign jumps for both calendar settings. A direct comparison matched 3,750 V77 intervals across 12 initial signs and both year lengths. This verifies internal consistency. Independent reference checks remain open. Verify [both Firdaria night orders](https://astrocogy.com/astrology/firdaria) against additional examples before declaring parity.
2. **Chart exchange, implemented in V79 for CSV and basic AAF.** Local preview, per-row errors, duplicate detection and explicit session import are covered by synthetic checks. Test additional third-party fixtures for Julian-date precision, local mean time, legacy encodings and daylight flags beyond 0 and 1 before claiming full interoperability.
3. **Combined electional search.** [Astrocogy lists multiple concurrent filters](https://astrocogy.com/astrology/electional). V80 intersects up to eight sign, aspect, motion and phase conditions with cancellable searches and midpoint preview. Claude supplied the interval engine and synthetic tests. Codex integrated the pane and checked lunar squares and Mercury retrograde against Swiss Ephemeris samples. V81 adds Claude’s local interval refinement and Codex’s Swiss adapter, pane controls and independent checks. Whole-sign house filters are limited to ±60° latitude. Terrain and atmospheric refraction are excluded.

### P2 · Prototype

4. **Primary directions.** V82 adds direct and converse directions to the four angles. Claude implemented the arithmetic and synthetic tests. Codex added the UI, Swiss integration, polar warnings, CSV and independent checks against [Houlding’s example](https://www.skyscript.co.uk/easy_directions.pdf#page=13). The time key changes dates while retaining the arc for shared events. Secondary motion and intermediate cusps remain open.
5. **Distribution through bounds.** V83 uses V82 equatorial coordinates for two linked tracks. [Astrocogy lists Egyptian and Ptolemaic tables](https://astrocogy.com/astrology/distribution-bounds). Claude wrote the distribution engine and synthetic tests. Codex sourced both tables, built the UI, verified 30° totals and checked dates against Swiss Ascendants. CSV includes both table names. The [V83 notes](README.md#v83-distribution-through-bounds) document variant choices and the latitude limit.
6. **Birth time study.** [Astrocogy describes a random-date comparison](https://astrocogy.com/astrology/rectification). V84 adds a session-only 3–12 event workspace. Claude wrote the scoring engine and tests. Codex integrated Swiss angles, distinct comparison dates, trial wheel controls and export filtering. Tests cover event order, seed repeatability and inconclusive outcomes. Chrome checks cover both layout stores and the study CSV. See [method and limitations](README.md#v84-multi-event-study).

### Shipping app

7. **Annual profections pilot, V85.** Claude implemented the TypeScript logic, unit tests and translations. Codex integrated the single-chart Svelte view, shared birthday functions and ruler table with Time Explorer, and checked the interactive flow in Chrome. All 13 locales exercised. Synthetic leap-day, unknown time, keyboard, both themes, 320px and network checks passed locally. No deployment.

8. **Linked profection timeline, V87.** The app’s single-chart panel follows the active transit date within the supported lifetime. Entering a UTC moment, dragging within the year, or picking a period pins a separate selection. “Your sky” resumes following. “Current year” returns to the current moment. The sky wheel keeps its own day and range. Claude wrote the cursor and date conversion functions and their tests. Codex connected the timeline, sky controls and period grids using existing translations. This change is specific to the SvelteKit app.

   To reproduce, use a synthetic 29 February 2000, 12:00 UTC chart. Compare 28 February 2025 at 11:59 and 12:00 UTC. Age should change from 24 to 25. End on the slider should select 28 February 2026 at 11:59 UTC. Enable the transit wheel and select “Your sky”. Change the transit day, pin a month, change the transit day again and resume following. Confirm the pinned date only changes after relinking.

## Claude design review

Static findings refer to the V77 source at 6d2b507. Runtime checks below were performed separately by Codex. P1 affects interaction, P2 affects consistency and access, and P3 covers polish.

| Priority | Surface and evidence | Action and check |
| --- | --- | --- |
| P1 addressed | Timeline label drag in `explorer.html`, `tracks77.mjs` | Label presses used the clamped plot time. Label taps now select a row. Chrome verified that dragging a label preserves the date and dragging the plot seeks. |
| P1 addressed | Timeline phone height in `explorer.html` | The 490px canvas plus controls exceeded the fixed pane. Use page scrolling for this pane. Chrome checked the data container at 320 × 568 and 390 × 844 with conventions expanded and exercised preview. |
| P2 open | Prototype aspect palette in `explorer.html` around lines 1146 and 1892 | Compare computed soft and hard colours inside and outside the studio with `src/app.css`. Remove unintentional overrides, retain deliberate contrast modes and update colour-specific help. |
| P2 addressed in V86 | Prototype pane headers, layer and probe controls | Chrome measured 36px headers and a 29px Layers summary before the change. Touch controls now reach 44px at 844 × 390, 768 × 1024 and 320 × 780. Timing retained a visible canvas and all three headers fit. |
| P2 addressed in V86 | Map city back control | Chrome measured 20px height before the change and 44px on touch after it. English and German city details opened and closed by keyboard on all three touch sizes and desktop. |
| P2 addressed in V78 | Timeline type and palette in `tracks77.mjs` | The renderer now uses embedded Instrument Sans, theme tokens and a tested 11px text minimum. Optional detail is omitted when space runs out. |
| P3 addressed in V93 | Shipping select chevrons in `src/app.css` around line 246 | Embedded SVG strokes use older colours. Compare against current dim and metal tokens at rest, on hover and with keyboard focus in both themes. |
| P3 addressed in V93 | Shipping Map city reading around line 845 | Compare custom text and action against ReadingPrivacy and ReadingButton in Natal, Match and Vedic. Reuse shared disclosure behaviour while preserving city-specific wording. Verify keyboard access and what information leaves the browser. |

### V86 follow-up from Claude

- **Landscape scrolling.** The 710px studio can exceed the viewport and a canvas captures touch gestures for rotation. Check vertical scrolling from the centre and edge at 844 × 390. Keep rotation usable.
- **Narrow panes.** Test two through four panes at a 67/33 split, including Planet Rose. Inspect toolbar wrapping, the planet strip over the canvas, footer buttons and the 11px divider. V88 adds Claude’s preset definitions, keyboard logic and tests with Codex’s selector, undo integration and responsive sizing. In Chrome touch emulation at 1280 × 800, the lower chart area grew from 18px to 248px with the taller top preset. Width and history checks also passed at 844 × 390, 768 × 1024 and desktop 1500 × 1000. Direct divider dragging still uses an 11px handle.
- **Tablet controls.** Measure layout, time and angle controls with coarse input above 1150px. Check focus zoom on small selects in mobile Safari. These remain review findings pending device checks.

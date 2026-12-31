# V118 wheel comparison

## Evidence

The supplied Astrocogy screenshots show switches for Human Design, numerology, Chinese, Hebrew, Vedic and Tarot layers, plus Rings and View options in the chart sidebar. The screenshot shows four layers active. Claude could not open the public reference pages to verify the exact conventions, defaults, gestures or behaviour of the other layers.

## NatalView workspace

The combined wheel supports those six independent switches, inside Chart settings and in the wheel pane. The side panel also offers a keyboard-accessible sector selector with each sector’s bounds. On small wheels, segments remain visible even when their text would collide. The inspector supplies the full labels. Only enabled ring identifiers persist.

The gate, Chinese solar-month and Tarot conventions follow the offline prototype. Nakshatras use the Lahiri frame. Hebrew and numerology months use solar positions at local civil midnight in the display zone. The last sector closes the circle. The entered birth date anchors personal months across zone changes. These conventions are not verified against Astrocogy.

## Next checks

- Compare full-size chart reading and gestures on phone and desktop, including native Safari.
- Evaluate dedicated wheel zoom, adjustable ring order and chart appearance presets. The prototype has more styling controls.
- Verify the reference calculations against known examples before claiming parity.

Research and implementation by Claude Code with Codex integration and QA. Local branch codex/time-explorer-milestones.

## Local verification

Chrome passed 14 layer and 14 workspace flows across 13 languages and an unknown birth time. Checks included phone taps, keyboard changes, native selectors, switching methods, clearing, reloading and switching planets. Nisan remained selected across a Hebrew leap year. Direct workspace smoke tests ran at 320 to 1605px. Verify passed with 2766 tests and 45 skipped. Build passed.

## V119 wheel controls · 31 December 2026

In the standalone workspace, open Chart settings, enable three layers, then move the first layer outward. The first entry is the innermost ring. Classic, Luminous and Contrast apply to both wheel layouts. The focused aspect wheel has five zoom levels from 1× to 4×. Drag or use arrow keys to pan, then reset to fit. Reopening the wheel after reload restores appearance and layer order. Magnification is temporary.

Chrome checks used a synthetic London chart for 1 January 2000 at 16:00 UTC. With the clock fixed at noon UTC on 30 December 2026, move Human Design outside Numerology, switch presets, zoom to 2×, pan, reset, zoom again and select the outer Chinese zodiac ring. Four desktop and emulated phone flows passed in light and dark at 1605 and 320 CSS pixels. The separate workspace and six-layer suites passed 28 flows across 13 languages and unknown birth time.

The supplied SkyStudio Flat reference shows layer switches. Reordering, zoom gestures and equivalent appearance settings remain unverified there. Physical touch, Safari and same-input calculation comparisons remain open.

## V120 calendar comparison · 31 December 2026

SkyStudio’s [public workbench](https://astrocogy.com/skystudio/work) returned HTTP 403 for required scripts in a fresh Chrome session. No matching existing tab was open. The supplied Flat screenshot provides date-level evidence only. Its time, location and numerology inputs were not independently matched.

In NatalView 3254643, use a synthetic London chart for 1 January 2000 at 16:00 UTC, tropical Placidus, and set the clock to 30 December 2026 at noon UTC. Enable Human Design, Numerology, Chinese zodiac and Hebrew months. With the Sun selected, gate 58, Rat and Tevet agree with the screenshot. Personal number 6 depends on the synthetic birth date. Minute-level agreement and the other two rings remain unverified.

### Reproduction

At noon UTC on 26 September 2027, the Hebrew ring showed Tishri during Elul. At noon UTC on 31 December 2028, the personal month ring showed January 2028 during December. Chrome reproduced both. Checking each noon from 2025 through 2028 against the civil month with Intl in both tropical and Lahiri charts produced 42 mismatches in 5,844 comparisons. The final month of a long year overlaps the beginning of the same year in solar longitude.

The V120 correction uses the following year's solar boundary during the closing month when the first and last sectors overlap. Repeating the four-year comparison gave zero mismatches. All 55 wheel layer tests passed, including local midnight and cache checks.

### Main Explorer follow-up · 1 January 2027

The earlier correction applied to Advanced Timing. The original V89 wheel still showed Tishri for 26 September 2027. To check the main window, choose Rings, Calendars, then Layers and Inspect rings. Its calendar now uses local midnight and the closing boundary described above. Chrome showed Elul for 26 September 2027, Tishri for 2 October and December for 31 December 2028.

For each noon UTC from 2000 through 2039, compare the sector containing the Sun against Intl's Hebrew and Gregorian month names. With the test mean Sun, the previous closing rule missed 289 Hebrew dates and 10 Gregorian dates. All 29,220 checks passed after the change, both with the mean Sun and in a second run using Swiss Ephemeris. This checks civil calendar agreement. Equivalent SkyStudio dates remain unverified.

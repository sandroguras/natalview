# NatalView and Astrocogy app review by Claude at V87

**Evidence limits, 31 Dec 2026.** This review used indexed listings because direct page fetches failed. It included no hands-on testing. "Listed" below means seen in domain-limited search results. App and design findings come from reading source, not runtime measurement.

- **Unavailable to this review** [SkyStudio Workbench](https://astrocogy.com/skystudio/work), [SkyStudio](https://astrocogy.com/skystudio)
- **Listed** [homepage](https://astrocogy.com/), [Saturn return](https://astrocogy.com/astrology/saturn-return), [aspect patterns](https://astrocogy.com/astrology/aspect-patterns)

The homepage listing describes SkyStudio as a browser instrument. No result confirms which tools it includes.

## Ranked gaps

### 1. Long-range period timeline
- **Reference:** The homepage lists Firdaria and zodiacal releasing. `competition.md` records Codex seeing timing bands in the workbench.
- **App:** `Profections.svelte` covers annual and monthly profections. Vedic has Vimshottari. Neither Firdaria nor releasing exists in `src`.
- **Prototype:** `periods77.mjs`, `release78.mjs`. This promotes existing work.
- **Acceptance checks**
  - Ship Firdaria first. Day-birth periods run Sun 10, Venus 8, Mercury 13, Moon 9, Saturn 11, Jupiter 12, Mars 7, nodes 3 and 2, totalling 75 years.
  - Both night-order variants match independent examples.
  - One minute either side of a boundary selects adjacent periods.
  - The cursor follows "Your sky" and can be pinned, as profections do.
  - Unknown birth time shows an explanation, not periods.

### 2. Planetary returns
- **Reference:** The Saturn page's listing describes every retrograde pass, a chart per pass and a natal bi-wheel.
- **App:** `transits.ts` can show Saturn conjunct natal Saturn, but only from 365 days back to 730 ahead. There is no return finder or return chart.
- **Prototype:** `returns30.mjs` covers Sun through Saturn.
- **Acceptance checks**
  - Saturn finds previous and next returns outside the current window.
  - Synthetic fixtures cover one-pass and three-pass returns.
  - Each result is within 0.001° of natal longitude, in tropical and sidereal.
  - Selecting a pass opens its chart beside the natal chart.
  - Unknown birth time marks dates approximate and omits angles and houses.

### 3. Named aspect patterns
- **Reference:** The listing describes thirteen figures with bodies and orbs.
- **App:** It lists individual aspects. No pattern detection was found in `src`.
- **Prototype:** `analysis7.mjs` detects grand trines, T-squares and grand crosses.
- **Acceptance checks**
  - Synthetic charts test each figure just inside and outside its orb.
  - A grand cross suppresses its component T-squares.
  - Selecting a pattern highlights only its bodies and lines.
  - Disabled aspects cannot form patterns.

**For all three:** calculate locally, send no birth data, translate all 13 locales, and check keyboard use, both themes and 320px.

## Design findings from V87, addressed locally in V93

| Priority | Inconsistency | Fix |
| --- | --- | --- |
| P2 | `Profections.svelte:149` uses a native slider; `SkyBar.svelte:194` has a custom one | Share SkyBar's track, thumb and focus styles |
| P2 | Map city reading (`+page.svelte:845`) has a custom button and static 0.6875rem privacy text | Reuse `ReadingPrivacy`; match `ReadingButton`'s 1rem label and 3.125rem height. |
| P2 | `SkyBar.svelte:70` has an unnamed `role="group"` | Add a localized accessible name |
| P3 | Profections uses text arrows (`:108–119`); SkyBar draws SVG chevrons | Share the SVG chevron |
| P3 | Profections buttons inherit the 1px hover lift (`app.css:227`); SkyBar cancels it | Set `transform: none` |
| P3 | Select chevrons (`app.css:247–258`) use old colours. | Dark: `#b8bdce`, active `#f1c484`. Light: `#615d66`, active `#a04227` |
| P3 | Map hard-codes radii at `:1182`, `:1306`, `:1325`, `:1375`, `:1497` | Map each to a shared radius token |

The V90 panel shares its cursor with profections. V93 unified the slider styling.

## V90 local implementation

Claude wrote the Firdaria engine, tests, Svelte panel and translations. Codex connected the app’s UTC cursor, the transit date and the profection selectors. Open the annual profections panel below a single chart with a known birth time. Choose a major period or subperiod to pin its first selectable minute. The Firdaria slider moves by day inside a cycle. The UTC field supports minute precision through age 200. The node order is session-only and defaults to nodes after Mercury for night births.

The [Morphemeris sequence table](https://docs.morphemeris.com/docs/reference/firdaria) gives the order and duration of the rulers. The [nocturnal variants](https://en.wikipedia.org/wiki/Firdaria) diverge at age 39. The app uses UTC birthdays for year boundaries, matching the local prototype. Equal subperiods divide the actual elapsed days in each major period. Other year conventions can shift the dates.

For a synthetic night chart at midnight UTC on 29 February 2000 in London, check the minute before 28 February 2039 and the first minute of that day. Both orders leave Mars. The early order enters the North Node while the late order enters the Sun. On 28 February 2070 the late order enters the North Node. Node periods have no minor ruler. For a noon birth on the same date check the change from Sun to Venus at noon UTC on 28 February 2010.

## V91 local implementation

Open **Planetary returns** below a single birth chart. Choose the Sun, Moon, Mercury, Venus, Mars, Jupiter or Saturn and a UTC date. The search groups crossings from one retrograde loop and shows the most recent group that has begun and the next group. A repeat crossing shortly after birth can appear before the first full orbit. The earlier and later controls move beyond the displayed groups. Calculation uses the bundled ephemeris within its supported date range.

Choose a pass to compare the return at the birthplace with the birth chart. The selected planet starts highlighted in both charts. Pick another glyph or its keyboard button to compare the two positions. Without a birth time, times are approximate and the comparison omits angles and houses.

Claude implemented the numerical search, test suite, localized controls and two-chart comparison. Codex integrated the panel, linked the initial highlight to the search and checked the dates against a separate daily Swiss Ephemeris scan with 25 bisections per crossing. This checks the algorithm using the same underlying ephemeris. For synthetic noon UTC on 1 January 2000, the three tropical Saturn crossings fall on 21 July and 24 September 2028 and 1 April 2029. The Lahiri sidereal crossings fall on 29 July and 16 September 2028 and 5 April 2029. The regression test requires agreement within two seconds.

Chrome checks covered all 13 languages, both themes, 320px, desktop, unknown time, keyboard selection, rapid planet changes, navigating return groups and reopening the panel. The browser loaded a local font during the Polish flow. No chart requests were observed.

## V92 local implementation

The [Astrocogy pattern listing](https://astrocogy.com/astrology/aspect-patterns) advertises 13 figures and names eight. NatalView now covers the eight named figures, including the pentagram and hexagram. The five additional choices here are minor grand trine, cradle, Thor’s hammer, boomerang and wedge. The public listing leaves the identity of the other five unconfirmed.

Open **Aspect patterns** below a single chart. The panel uses the Sun through Pluto. Major links come from the natal chart and respect its settings. The separate orb control applies to 72°, 135°, 144° and 150° links. Off removes these links without changing the birth chart. A grand cross suppresses its component T-squares. Select a figure to isolate it, focus an aspect to highlight its endpoints, or tap to pin it.

Claude implemented the detector, figure tests, translations, panel and SVG wheel. Codex integrated them and checked a synthetic 18 November 2000 noon UTC chart. Mars, Jupiter and Neptune form a grand trine. Mercury, Venus and Jupiter form a Yod at 2°. Turning the extra angles off removes the Yod and preserves the trine. Chart-level tests cover disabled aspects and unknown birth time. Chrome checks covered all 13 locales, unknown time, keyboard selection, edge counts and touch controls at 320px.

## V93 local design review

Claude extracted TimelineRange and TimelineChevron, named the sky switch group and stabilized hover behavior. The sky date, profection and Firdaria ranges share the same keyboard-accessible input. Date step buttons for transits, profections and returns use the same chevrons. Codex aligned the select icons with each theme’s dim and metal colours.

Claude integrated ReadingButton and ReadingPrivacy in Map city details. Map themes still select the topic. Map controls and panels use the shared radius tokens. Chrome checks covered Natal, Match, Vedic and Map with German text, light and dark themes and widths of 320, 768, 844 and 1450 pixels. The local browser test simulated reading availability and intercepted the city request before transmission. It checked the request mode, topic, chart, city fields and absence of the synthetic birth date and birthplace. No live reading was requested.

## V94 priorities from Claude’s review of V93

Claude reviewed the app source and indexed descriptions from the [Astrocogy homepage](https://astrocogy.com/). Direct access was unavailable during this review. The [V77 comparison](competition.md) records the earlier hands-on evidence.

### 1. Linked timing workbench with zodiacal releasing
- Codex observed [Workbench](https://astrocogy.com/skystudio/work) timing bands, including Spirit and Fortune. Releasing is also listed.
- No releasing or Spirit lot. Profections and Firdaria share a cursor, but pinning it doesn't move the sky wheel.
- Review `src/lib/table/Profections.svelte`, `src/lib/astro/profectionCursor.ts` and adapt `release78.mjs`.
- One pinned minute updates every band and the wheel. Period boundaries match independent examples. Unknown birth time shows an explanation.

### 2. Secondary progressions and solar arc
- The public index lists these methods. Workbench availability remains unconfirmed.
- Neither exists in `src`.
- Review `src/lib/astro/chart.ts`, `src/lib/table/ReturnCharts.svelte` and adapt `progressed9` and `arc9` from `techniques.mjs`.
- Synthetic positions match an independent source. Scrubbing updates the natal comparison. Unknown time omits angles and houses.

### 3. Electional search
- The public index lists a search by conditions. Workbench availability remains unconfirmed.
- Transits scan natal contacts only, with no condition search.
- Review `src/lib/astro/transits.ts` and adapt `election80.mjs`, `local81.mjs`.
- Combined conditions return correct intervals. Cancelling keeps the UI responsive. Selecting a result opens its chart.
- The prototype's house filters stop at ±60° latitude.

All three must run locally and support 13 locales, keyboard use, both themes and 320px layouts.

### UI inconsistencies
- `Returns.svelte:160` has its own UTC date, Profections uses UTC minutes, and SkyBar moves by day within −365/+730 (`transits.ts:21`).
- Returns uses `aria-disabled` to keep focus (`:178`); Profections uses `disabled` (`:114`).
- Patterns, Profections and Returns use a text `⌄` beside SVG timeline chevrons.

Start with the shared clock so progressions and search can reuse it.

## V94 local Chrome comparison

The SvelteKit timing panel now links annual and monthly profections, Firdaria, four levels of zodiacal releasing and a pair of natal and selected-time wheels at the birthplace. Select Spirit or Fortune, switch between 360 and 365.25 days, and use arrow keys then Enter to pin a period. The timing panel shares one UTC minute. Returns and the main transit bar still have separate clocks.

Synthetic tests cover the Capricorn subdivisions and Virgo to Pisces jump in [two published examples](https://www.astro.com/astrology/tma_article190314_e.htm). Chrome checks covered 13 languages plus unknown time, both themes, desktop and 320px. The two live tabs used different examples. This was a layout and controls comparison, with no numerical parity claim.

SkyStudio keeps a vertical cursor across its timing rows, two other visualizations, tool rails and AC/MC tracks visible at once. The app stacks sections vertically and each releasing row expands its own parent period. Keep that drill-down for phones. Prioritize a synchronized desktop overview with a persistent time control, then linked progression and solar arc comparisons and condition search. Preserve the navy and gold palette. Use one chevron style and keep focus on the boundary controls.

## V95 synchronized desktop timing workspace

The app now aligns eight rows on a single UTC cursor beside the live wheel. The five scales run from ten years to one day. Arrow keys step, Page Up and Page Down move farther, and Home and End select the edges of the visible interval. Tap or drag across the bands. Changing the night order, lot or year length updates the overview at the same minute. Dense rows show the current period over hatching until you zoom in. Lunar node periods have no subperiod.

On desktop the date controls and comparison panel stay within reach while scrolling. The narrower comparison uses a sky and natal switch. Phones keep a compact date and slider above the single column. The separate Returns view retains its paired wheels.

Local checks covered a synthetic night chart with both node orders, a jump to the opposite sign, both year lengths, wheel switching, mouse dragging, emulated phone taps and keyboard input. Chrome passed the timing and return suites across 13 locales and an unknown birth time. Physical phone gestures remain unverified. The app still lacks the reference's simultaneous tunnel pane and bottom AC/MC tracks. Next integrate progressions and solar arcs with the same selected time.

## V96 secondary progressions and true solar arc

The chart method selector shares the timing panel's UTC minute. Switching methods brings the comparison wheel forward and keeps the selected body. On narrow screens the birth chart is one button away. With unknown birth time the panel still offers the date, slider and wheels, excludes houses, angles and time-dependent timing bands, and flags uncertainty in the Moon.

Secondary progressions use one ephemeris day per 365.2422 elapsed days. Angles and cusps come from the progressed instant at the birthplace (quotidian). Solar arc uses the change in solar longitude in the selected zodiac and rotates every natal point and cusp by the same amount. Method notes and the progressed instant appear below the chart. The true arc is shown as a full angle.

The regression test uses the committed JPL Horizons fixtures for 11 August 1999 and 1 January 2000. These corroborate ten planetary longitudes at two epochs. They do not independently validate the house convention or show which convention SkyStudio uses. Check the method before comparing angles across apps.

## V97 Find a moment

The timing workspace combines up to eight conditions over a maximum of 365 days. Sign, major aspect with orb, apparent motion and waxing or waning Moon can be combined with horizon and whole-sign house conditions. All use the birthplace, with no location request. Horizon uses geometric altitude of the geocentric body centre, without atmospheric refraction. The whole-sign filter is independent of the natal house setting and is available through 60° latitude north or south. Search ends at the earlier of the supported lifetime and the ephemeris limit.

Search intersects continuous intervals and shows the first and last selectable UTC minute in each. A match shorter than a minute appears only if it contains a whole-minute timestamp. Choose a list row or click near a gold interval to open its first minute in Sky. On the strip, Left and Right move the preview, Home and End jump to the first or last match, and Enter opens the preview. Edits invalidate results. Closing the search or parent cancels active computation.

Local verification included synthetic tropical and Lahiri minute scans, thin overlaps, cancellation, all six filter kinds, eight conditions, unknown time, polar limits, keyboard navigation and Chrome in all 13 locales. The public Astrocogy listing describes condition search. Its boundary precision and exact filter options have not been compared.

## V98 angle timeline and design review

The app now follows the selected minute with sticky Ascendant and Midheaven sign tracks for known birth times. The default window is 30 hours on desktop and six hours on small screens. The dock supports one to 48 hours, ingress stepping, scrubbing and playback. Its clock can show chart-local time while the editor stays in UTC to distinguish repeated local times. Long-period bands and intraday tracks deliberately share a minute with independent scales.

Claude flagged mixed clock formats, hard-coded playback units, inconsistent disclosure icons, scrolling between tools and the missing live tunnel beside the comparison wheel. This pass localized the units and standardized the 24-hour timing displays. Next, test a linked tunnel, wheel and dock together at 1440 × 900. Keep the active tool visible, carry the zone choice into readouts and check physical phone gestures and high-latitude playback.

Historical V14 comparison at 1605 × 1260 in Chrome found a single canvas in the default view. SkyStudio displayed one large and two smaller panes above a common timeline. V14 already supported multiple panes, grouped rails, saved arrangements and hourly navigation. Claude’s suggested interaction checks apply to those tools. Preserve selection across pane swaps, update every linked pane while scrubbing and expose active states to keyboard users.

Local handoff from Codex with Claude Code. Chrome checks passed in 13 locales plus unknown birth time for the dock, directions and search.

## V99 linked transit tunnel

The annual profections workspace now pairs a perspective transit tunnel with the comparison wheel. Its ten paths follow the moving sky for 30, 90 or 365 days from the selected minute. Changes of wheel method retain the planet selection. The tunnel always shows transits, including when the other pane shows progressions or solar arc. The birth location and zodiac come from the chart. Unknown birth times keep the tunnel and wheel without showing birth-dependent timing bands or the angle dock.

The angle clock switches the tunnel, wheel and timing readouts between UTC and the chart zone. Editor and election search inputs remain explicitly UTC. Daily steps are elapsed 24-hour intervals, including across daylight saving changes. The tunnel caches whole Julian days locally and samples both endpoints during playback.

Chrome testing with synthetic charts covered 13 locales and unknown time, including 320px emulation, both themes, 20 linked keyboard steps and pointer rotation during 365-day playback. Physical Safari gestures and native-speaker translation review remain unverified.

### Claude design audit and next milestone

The desktop wheel stays visible while the tunnel scrolls away. Phones still require vertical travel between instruments. Add a focus switch for timing bands, tunnel and wheel. Keep the selected minute, zone, planet, keyboard focus and rotation on swaps. Recheck 1440 × 900 with all three charts and the dock on screen, and 320 × 780 with the chosen chart and scrubber together. SkyStudio’s three-pane layout was observed in Chrome. Its exact swapping gestures remain unverified.

Local handoff from Codex with Claude Code for calculations, rendering, localization and design review.

## V100 workspace focus

Overview keeps the scrolling layout. Choose Time bands, Transit tunnel or Wheel to put that instrument on the left and keep the other two live on the right at desktop widths. On narrow screens a focused view shows one instrument above the search and detail panels. The top switcher supports arrow keys, Home and End. Switching preserves the selected UTC minute, display zone, planet and tunnel rotation. Search matches promote the sky wheel when focus mode is active. Unknown birth times offer the tunnel and wheel without angle tracks or birth-dependent bands.

Chrome checks covered all 13 locales, unknown time, light and dark themes, keyboard navigation and emulated touch. At 1440 × 900 each focused pane measured 802 × 564 with the two smaller panes above the dock. At 320 and 390 CSS pixels, long panels scroll vertically. The smaller desktop views omit some controls until promoted. Physical phone gestures and SkyStudio shortcut parity remain unverified.

Next, provide persistent access to grouped workspace tools and comparison settings. Preserve NatalView typography and control sizing, and keep the focus switcher reachable on phones.

Local handoff from Codex with Claude Code for the focus control and translations.

## V101 timing tools and chart settings

The sticky workspace row now opens a tool list from the left and chart settings from the right. The left panel groups chart exploration and timing periods. It opens search, promotes an instrument, expands the angle tracks or moves keyboard focus to the chosen period heading. Pinning a tool adds a shortcut. Only the ordered tool identifiers are stored in this browser. A blocked store leaves the choices available during the current session.

The right panel edits the same comparison method, planet, tunnel range, time display, lot, year length and night node order as the instruments. The available options follow the chart and date. Both panels are temporary dialogs. They preserve room for the linked charts when closed, but cannot yet stay open while interacting with the plots.

Chrome checks covered six sets of 14 synthetic flows, with 13 locales and an unknown birth time. Extra checks covered day and night births, UTC, Tab, Escape, backdrop dismissal and a drag ending outside the panel. Tests used emulated touch and desktop Chrome. Native Safari focus restoration remains unverified.

Next, give desktop users the option to keep a side panel open while editing and watching the charts. Check that resizing, pinning and unpinning retain the current selection and keep all active controls accessible. Retain temporary drawers on narrow screens.

Local handoff from Codex with Claude Code for the tray, settings and translations.

## V102 · Pinned timing panels

Timing tools and chart settings can stay open while the charts change. A narrow workspace keeps the most recently pinned panel when one fits and uses drawers when neither fits. Widening restores the pins. Only panel order is stored for this preference.

At 1605 × 1260 the local Chrome tab fit both panels, the three linked chart panes and the angle tracks without horizontal overflow. Seven suites of 14 synthetic flows covered all 13 locales and unknown birth time. The resize test selects a time before checking that it survives layout changes because the live clock can advance during the test. Additional interaction checks covered keyboard focus and dismissal. Physical phones, Safari and native translation review remain outstanding.

Next, test a single circular view of moving-to-natal aspects against SkyStudio Connections. Preserve the selected planet and minute and make each line reachable through a keyboard-accessible list.

Local handoff from Codex with Claude Code for the rail component and translations.

## V103 · Aspects between the charts

The Wheel and Chart settings share an aspect toggle. The moving planets use the outer ring, with natal planets and known natal angles inside. Sky, secondary progressions and solar arc use the same selected minute and planet. The list orders contacts by distance from exact. Tab previews a contact and Enter selects it. The five orb limits default to one degree and reflect advanced overrides. An approximate sign identifies contacts to an uncertain natal Moon.

Claude Code wrote the wheel, calculations, tests and [source review](connections-review.md). Codex integrated both controls, removed the unrequested Sun highlight on cleared selections, connected keyboard preview and shared the displayed limits with the calculations. The review records the earlier design state. Its orb and keyboard recommendations are now implemented.

At 1605 × 1260 the focused Chrome view with drawers closed displayed a 512px wheel beside a 320px list, above the clock. Five suites each passed 14 synthetic flows in desktop and emulated mobile Chrome. These covered the aspect toggle, methods, selections, list preview, resize, focus, drawers and pinned panels. Safari and physical touch remain unverified.

The pinned layout gives the main pane 517px versus 786px measured for the large SkyStudio canvas at this desktop width. Next, give the sidebars an icon-only state and use the freed space for the chart. Extra points in the separate wheels still have no matching moving track. SkyStudio's exact connection gestures and orb rules remain unverified.

Local handoff from Codex and Claude Code.

## V104 · Icon-only sidebars

Both pinned panels can now hide or restore their labels independently. Each side remembers its display preference on this device. The left panel lists each available tool once, puts pinned tools first and marks the focused chart. The right panel retains the wheel, aspect overlay, ten planets and all three chart methods. Expand it for the time zone, range and period settings. Phone drawers always keep labels.

At 1605 × 1260 in Chrome, switching both pinned panels to icons grew the primary pane from 519 to 785 CSS pixels. SkyStudio's large canvas measured 786px. This compares layout widths only. The two apps still allocate space differently inside each chart. NatalView keeps more room for its preview panes.

The keyboard and resize checks exercise label changes, focus retention, restored preferences, full drawers at 320px and shared planet, aspect, method and clock state. The live clock advances at minute boundaries, so the focus regression selects a fixed time first. Physical touch, Safari and native review of translated controls remain outstanding.

Next, let people resize the boundary between the main plot and its previews, including a keyboard reset. Test dense contact lists and short desktop windows before adding more controls.

Local handoff from Codex and Claude Code on codex/time-explorer-milestones. Claude implemented rail controls, compact actions and translations. Codex integrated layout and preferences, active navigation, the shared aspect control and browser checks.

## V105 · Resizable chart panes

Focused layouts with at least 52rem of chart space now support dragging the vertical divider to resize the main pane and the horizontal divider to balance the two previews. Two-pane layouts omit the second handle. Tab focuses a divider, arrows adjust one percentage point, Shift plus arrows adjust five, Home and End use the current limits, and Enter or double-click resets that axis. Escape cancels a drag.

The browser stores only two percentages for this feature. If opening a panel limits the preferred width, cancelling a drag preserves the original preference. Narrow screens retain the single focused chart. This is a NatalView layout choice. We have not verified equivalent gestures in SkyStudio.

Chrome checks covered pointer capture, keyboard and mouse changes, a saved split across reloads, 320px fallback, German and English emulated touch with cancellation and forced colours, plus 14 flows per suite for resizing, compact panels, pinning and the linked wheel. Physical tablet and Safari checks remain outstanding.

For the next comparison, inspect the selected-day dashboard against the app. Verify which cards exist outside the standalone prototype and whether a selected transit can move the shared clock to its exact minute.

Local handoff from Codex with Claude Code for the separator and translations.

## V106 · Selected day

At 1605 × 1260 in both Chrome tabs, the NatalView dashboard fits four summary cards and two wider lists between the compact rails, with the AC/MC controller below. All six cards fit their columns without horizontal overflow. The SkyStudio tab confirmed Moon, Aspects and Retrograde. The supplied screenshot is the source for the wider sixteen-card comparison. Canvas content and gestures in the other ten cards remain unverified.

The event list and five tracks use the same nearest UTC minute. Selecting a pass moves the clock and highlights the corresponding wheel contact, including when rounding up. Upcoming events cover Jupiter through Pluto for up to 365 days. The Moon disc estimates illumination from longitude separation. Days since birth counts elapsed days. Keep these details on the device.

Chrome checks covered all thirteen locales and an unknown birth time, keyboard navigation, 320px layout, light and dark themes, active contacts, exact jumps, timeline dots, retrograde selection, panel sizing and playback. Physical Safari remains untested.

Next, add dated house changes and retrograde stations. Validate eclipse contacts against an independent catalogue before adding them. See day-review.md for Claude’s source audit.

Local handoff from Codex with Claude Code for calculations, cards, translations and review.

## V107–108 · Direction, houses and eclipses

The selected day now has nine cards. Three extend the original six. This count is not a one-to-one comparison with the sixteen reference cards. SkyStudio groups its station dates with retrogrades, and NatalView gives direction changes their own filters.

- The eight direction filters cover Mercury through Pluto. The five house filters cover Jupiter through Pluto. Select the same planet again to show all events. With no birth time the house panel explains why positions are unavailable.
- The house strip opens the natal wheel at the first cusp. Its twelve widths reflect the chosen house system. Selecting a station or cusp crossing opens the moving planet at the first whole minute in its new state. The tests include Saturn returning across the same cusp.
- Eclipse dates show global maximum, rounded to the nearest minute. Icons indicate type only. Visibility from a particular location is not calculated. A contact opens the aspect on the wheel. The natal Moon and angles are excluded when birth time is unknown.

The independent tests use the [NASA solar catalogue](https://eclipse.gsfc.nasa.gov/SEcat5/SE2001-2100.html) and [NASA lunar catalogue](https://eclipse.gsfc.nasa.gov/LEcat5/LE2001-2100.html). All nine events in 2026 and 2027 matched the types, order and dynamical times within a minute. Tests convert Swiss UT to TT before comparison.

Chrome checks used a synthetic chart, 13 languages and one unknown-time case, light and dark modes and widths down to 320px. They exercised planet filters, keyboard activation, the selected clock, eclipse contacts and returning to the same event. Physical touch devices and Safari remain unverified.

Next, connect the local sky and planetary hour to the same minute. Include an explicit observer location, time zone and polar-day handling. Keep the birth location private.

Local handoff from Codex with Claude Code for the ephemeris, calculations, station and house cards, tests and translations.

One parallel run timed out waiting for the dashboard to become visible. An isolated rerun of all fourteen cases passed. The cause remains unconfirmed. All nine cards fit the compact pinned layout in the existing Chrome tab.

## V109 · Local sky and planetary hours

Both cards use the chart location. The horizon projects geocentric altitudes and azimuths. Its list includes all ten planets. The planetary day starts on the local civil weekday at sunrise, regardless of display zone. Sunrise and sunset use the Sun’s centre at −0.833°. Selecting an hour moves the shared clock to its first selectable minute. Selecting the ruler or a sky position opens the wheel. A missing daily cycle displays an explanation.

The chart settings now allow local time even without a birth time. Selected planets and hours have persistent highlights. The dashboard shows age and can visit the birth date and return to the previously selected instant. Swiss Ephemeris now provides the Moon’s illuminated fraction. Its values were within 0.05 percentage points of Astronomy Engine over 61 half-day samples.

The localSky module is present and verified after Claude’s preliminary observer-review.md audit. Chrome checks covered the hour buttons, date jump and return, horizon list and planetary ruler in thirteen languages and an unknown-time chart, down to 320px. Additional checks covered polar night, tapping a horizon marker and switching between UTC and summer time, including without a birth time. Eleven cards fit between the compact rails. Small marker shortcuts have equivalent full-size list controls. The diagram uses the chart location and does not request the device’s location. Physical mobile testing and Safari remain outstanding.

Local handoff from Codex with Claude Code for local positions, independent checks, horizon design, translations and the design audit.

## V110 · Natal summary and house comparison

The birth chart card shows the Sun, Moon and Ascendant, their signs, degrees and houses. The method card names the zodiac and house system actually used. Expand Houses to inspect all ten planet placements and compare them with Whole Sign. For Whole Sign itself the table has just one house column. Unknown birth time leaves two dials, an approximate Moon and no house table.

Chrome checks across thirteen locales and one unknown-time case included sidereal, Whole Sign, a polar location, both themes, keyboard expansion, 320px layout and a jump to the birth date and back. The number of highlighted rows matched the displayed count. Rechecked the observer controls after adding the two cards. Thirteen cards fit between the pinned compact sidebars in the existing tab. The reference still has separate calendars, personal day, Threads of Time and Planet Rose. No physical mobile or Safari test.

Local handoff from Codex with Claude Code for the natal dials and house table.

## V111 · Calendar dates and personal day

The selected minute is converted to a civil day in the displayed zone. The original birth date comes from the cast form, including when an offset was entered manually. The personal day card shows the successive sums and lets the visitor inspect them. These calculations stay on the device.

The calendar card leads with Chinese, Hebrew, Islamic civil, Persian and Maya dates. More calendars expands the browser-supported list. This implements civil midnight conventions. Calendar names and leap-month wording depend on browser support. The comparison screenshot advertises 25 calendars, more than the 15 available here with full support.

Chrome checks exercised both cards, date changes and a zone switch across midnight in all 13 languages plus an unknown-time chart, desktop and 320px. The example for 30 December 2026 matched the Maya count 13.0.14.4.2 and personal day 9 for the synthetic 1 January birth. No native speaker or Safari verification.

Local handoff from Codex with Claude Code for the cards, calculations, tests and translations.

## V112 · Planet Rose and Threads of Time

The dashboard now has 17 cards. Planet Rose plots eight years of relative motion with selectable centre, planet, rotation and tilt. Close approaches move the shared clock. Threads samples five outer planets over 10, 30 or 100 years. Drag or use the sliders to rotate and scrub. The paths are sampled and eight years covers only part of the outer planets’ orbits.

Chrome checks covered all locales and an unknown birth time, light and dark layouts down to 320px, keyboard and pointer controls, distinct visible thread strokes, clock changes and playback. The first visual review caught missing planet colours, now shared by the timing panel. Verification passed with 2705 tests and 45 skipped. Build passed. Physical Safari remains unverified. The separate Claude review used the prototype and screenshot brief. Locked reference interactions remain unverified.

Local handoff from Codex with Claude Code for calculations, tests, translations and review.

## V113 · Timing overview comparison

Codex compared the existing Astrocogy SkyStudio and local NatalView tabs at 1605 × 1260. The reference showed a timing grid with two circular views stacked on the right, labelled tool rails and persistent AC/MC tracks. NatalView Overview showed a timing grid, one wheel, the transit tunnel underneath the grid and compact pinned rails. The clocks differed. This comparison covers layout and visible controls only. It establishes neither agreement on calculated dates nor the behaviour of locked tools.

On this viewport V113 increased all eight main track heights from 33 to 47 CSS pixels. The active outline and stronger cursor follow the theme. Compact previews keep their smaller tracks. Chrome checks in 13 locales covered keyboard movement and pointer or touch selection, with additional checks for forced colours and compact panes in English and German.

Next priorities

1. Allow a second simultaneous wheel in the right column. Keep the selected instant and planet on pane swaps and expose a way to restore the tunnel.
2. Add a persistent summary of the current period rulers and next change, with a keyboard action to jump there. Keep it readable when the cursor crosses a glyph.
3. Make labelled tools easier to discover. Group chart, reading and time actions and show their keyboard shortcuts when rails are expanded. Verify access with both rails pinned.

Local handoff from Codex. Claude Code contributed to V112. Both V113 requests reached the five-hour usage limit before returning work.

## V114 · Linked wheel pair

The desktop timing panel opens with both wheels visible. A narrow column offers the moving chart, birth chart or both, with a stacked pair in a tall overview and side-by-side previews in the compact split pane. The standalone Planetary returns layout is unchanged. Shared planet colours follow the timing palette.

Chrome at 1605 × 1260 initially showed the second wheel below the mini pane. After correction the pair ends at y=980 inside the pane ending at y=1067. Dual-wheel and split tests each passed 14 flows including 13 locales and an unknown-time chart. Checks covered pointer and keyboard controls, 320px layouts, both themes, switching techniques, highlighting the same planet and advancing only the moving wheel. Verification and build passed. Very small panes may require scrolling. Native Safari remains unverified.

Local handoff from Codex. Claude Code was still quota-limited.

## V115 · Year and month rulers

The timing overview now shows the current annual and monthly profection rulers. Each button displays the first selectable minute of the next period in the workspace zone and jumps the linked panes to that instant. The mini preview omits these controls. A chart without a birth time omits profections.

Chrome checks passed for 13 locales plus an unknown-time chart, keyboard focus, touch navigation, exact agreement between displayed targets and selected timestamps, linked wheels and method switches. The narrow Russian layout now wraps the timestamp as a unit. Verify passed with 2705 tests and 45 skipped. Build and diff checks passed.

Local handoff from Codex. Next check expanded rail navigation and shortcuts with pinned tools and focus in fields.

## V116 · Tool shortcuts

The left timing tray and pinned rail accept digits 1–9 and 0 while their buttons have focus. Arrow keys, Home and End move between tools. Digits stay stable across pins and unavailable tools. Inputs and unrelated panes keep their native keys. Chrome passed 14 shortcut and 14 rail flows. Verify passed with 2708 tests and 45 skipped. Build passed.

Local handoff from Codex. The next milestone moves the timing workspace out of the calculator.

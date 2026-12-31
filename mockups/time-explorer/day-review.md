# V106 selected-day review

Claude, 31 December 2026. Source review of c652ebe plus unfinished V106 edits. No browser or live Astrocogy check. The reference card list comes from the task brief. Repository docs don't record its behaviour, and the prototype isn't evidence of it.

## Gaps before V106

- **Partly in the app:** active aspects (`timingContacts.ts`), upcoming transits (`SkyTimeline.svelte`), sky now (`TimingSky.svelte`), natal Sun, Moon and Ascendant (`ChartTable.svelte`), retrograde marks without dates.
- **Prototype cards only** (`explorer.html`): Moon phase, days since birth, calendar dates, personal day, aspect balance, slow-planet houses, eclipses, planetary hour.
- **Prototype views, not cards:** Threads of Time, Planet Rose.
- **Method:** the app has notes per technique, but none for a whole day.
- **Exact jump:** `SkyTimeline` marks aren't separate controls. `SkyState.setDay` rounds to whole days.

## V106 plan

- Active and coming aspects, Moon, days since birth, retrogrades and aspect balance.
- `Profections.svelte` wires `visitPass` to pin the nearest UTC minute, select the moving planet and open the wheel.
- `DayDashboard.svelte` and `skyPasses.ts` were absent at review time, so card output is unreviewed.

## Design inconsistencies

- **Orbs:** Your Sky uses 1.5–2° for slow planets. Timing contacts default to 1° for ten. Reuse the timing limits and show them.
- **Clocks:** Your Sky moves by day, the workspace by minute. Label the zone on every exact time.
- **Rounding:** `upcomingPasses` drops passes before the selected minute, so a jump that rounds up loses its own pass. Keep it visible.
- **Balance:** this counts aspects. `ElementsGrid` covers elements and modes.
- **Privacy:** days since birth plus the selected date reveals the birth date. Keep it out of exports, readings and analytics.

## Next priorities

1. **Eclipses near natal points.** Adapt `celestial.mjs`. Pass: dates match an independent catalogue, and selecting one moves the shared minute.
2. **Slow planets through natal houses.** Start from `transits.ts` and `houseOf`. Pass: entry, exit and retrograde re-entry match a minute scan. Unknown birth time shows an explanation.
3. **Planetary hour with local sky.** Adapt `cycles.mjs` and reuse `electionLocal.ts`. Pass: sunrise boundaries match a reference and polar days explain the gap.

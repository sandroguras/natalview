# V109 observer review

Claude, 31 December 2026. Source read of the unfinished V109 tree. Nothing was run and Astrocogy was not opened. The reference card list comes from the task brief. The prototype is not evidence of the reference.

**Blocker at review time:** `DayHorizon.svelte:4` and `planetaryHours.ts:3` import `$lib/astro/localSky`, which was missing. Positions and sunrise times are unreviewed.

## Dashboard gaps

- **Present:** active and upcoming aspects, Moon, days since birth, aspect balance, retrogrades, stations, slow planets in houses, eclipses, local sky, planetary hour.
- **Elsewhere in the app:** natal Sun, Moon and Ascendant.
- **Prototype only:** age card, calendars, personal day, Planet Rose, Threads of Time.
- **Not located on the dashboard:** day/birthday tabs, method and alternate house count.

## Horizon and hour

- **Projection:** one zenith-centred dome. The prototype README describes four projections. Planets below the horizon appear only in the list.
- **Observer:** both cards use the birthplace, but only the horizon card names it. There is no other choice.
- **Unknown birth time:** `Profections.svelte:103` forces UTC, although neither card needs a birth time.
- **Evidence:** hour tests use synthetic sunrises, with no reference times.
- **Definition:** the horizon note excludes refraction. The hour card doesn't define sunrise.
- **Privacy:** the horizon card shows birth coordinates to two decimals. Keep them and sunrise times out of exports, readings and analytics.

## Design inconsistencies

- **Zones:** the hour card shows an offset, other cards a zone name. The horizon card names the place zone even when the clock is UTC.
- **Selection:** aspect and retrograde buttons expose the selected planet. Horizon buttons and the hour ruler don't.
- **States:** hover and current hour look identical.
- **Clicks:** an hour slot moves the clock in place. The hour ruler and horizon planets open the wheel.
- **Touch:** dome markers are about 23px wide at full size. The list buttons meet 44px.
- **Styles:** card and heading rules are copied across four components.

## Next priorities

1. **Finish and verify `localSky`.** Pass: altitude, azimuth and sunrise match an independent source at mid-latitude, southern and polar places. The hour card states its sunrise definition.
2. **Unify observer, zone and selection.** Pass: both cards name the place, zone labels match, place time works without a birth time, and both expose the selected planet.
3. **Add a natal summary with houses, plus age.** Pass: it matches the chart table. An unknown birth time hides the Ascendant and houses.
4. **Then consider another observer or projection.** Pass: changing it never alters the natal chart, and the place stays on the device.

Leave the other prototype-only cards until these pass.

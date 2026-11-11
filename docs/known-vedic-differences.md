# Vedic chart: what was compared with outside software

## What was compared

Five invented births (not anyone's real birth data) were entered into Astro-Seek's Vedic calculator (Sidereal Birth Chart, house system Whole Sign, ayanamsa Lahiri). For the ascendant and the nine grahas, the sign, degree, arcminute, nakshatra and pada were compared with ours, and so was the first Vimshottari lord. The figures are in `tests/reference/vedic.json`, checked by `tests/reference/vedic.test.ts`.

Result: every sign, nakshatra and pada agrees, and every graha's degree agrees to about one arcminute (the largest difference measured was 1.01), and the ascendant to within three.

| Chart | Largest graha difference (arcminutes) |
|---|---|
| Lima 1938 | 0.87 |
| Helsinki 1957 | 0.96 |
| Nairobi 1974 | 0.85 |
| Auckland 1996 | 1.01 |
| Denver 2015 | 1.01 |

## Conventions

- Astro-Seek shows whole arcminutes cut off, not rounded. Our value minus theirs is about 0 to 1 arcminute for every graha, which is what cutting produces.
- The node compared is the mean node, which is Astro-Seek's default and ours. For chart 1 the true Rahu differs from it by 1.3 degrees, and the test pins "more than half a degree".
- The ascendant can differ by an arcminute or two, because atlases place a city's centre a little differently.
- Programs' Lahiri values differ by arcseconds. A graha within about an arcminute of a sign or nakshatra border can land on the other side in another program.
- Only the first chart came with the calculator's own header (universal time and coordinates). For the others the universal time is what our time-zone pipeline gives; the Moon agreeing to the arcminute confirms it.

## Not compared with outside software

- The Vimshottari period dates. We take the year as 365.25 days (`DASHA_YEAR_DAYS`); other programs use 365.2422 or 360 days, which moves dates by days to weeks over a life.
- The navamsa (D9).

Astro-Seek shows neither, so both are checked by hand and by the unit tests only.

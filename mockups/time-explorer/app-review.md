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

## Design fixes

| Priority | Inconsistency | Fix |
| --- | --- | --- |
| P2 | `Profections.svelte:149` uses a native slider; `SkyBar.svelte:194` has a custom one | Share SkyBar's track, thumb and focus styles |
| P2 | Map city reading (`+page.svelte:845`) has a custom button and static 0.6875rem privacy text | Reuse `ReadingPrivacy`; match `ReadingButton`'s 1rem label and 3.125rem height. Already open |
| P2 | `SkyBar.svelte:70` has an unnamed `role="group"` | Add a localized accessible name |
| P3 | Profections uses text arrows (`:108–119`); SkyBar draws SVG chevrons | Share the SVG chevron |
| P3 | Profections buttons inherit the 1px hover lift (`app.css:227`); SkyBar cancels it | Set `transform: none` |
| P3 | Select chevrons (`app.css:247–258`) use old colours. Already open | Dark: `#b8bdce`, active `#f1c484`. Light: `#615d66`, active `#a04227` |
| P3 | Map hard-codes radii at `:1182`, `:1306`, `:1325`, `:1375`, `:1497` | Map each to a shared radius token |

**Next step** Build Firdaria as a sibling of Profections, sharing one cursor and slider. That also resolves the first design fix.

# Vedic Chart (Jyotish), Step 1: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A Vedic chart page at `/vedic`: the birth form, the square chart in two styles, the grahas table with nakshatras, the Vimshottari periods, the navamsa, the on-site reading in Jyotish terms and links, in 13 languages, with `/jyotish` redirecting to it.

**Architecture:** The Jyotish arithmetic lives in a new pure module `src/lib/vedic/` (nakshatras, navamsa, dasha, sign aspects) on top of the existing ephemeris, with one builder that turns a birth moment into a `VedicChart`. A new prerendered route renders it with new components (square chart, table, period block) and reuses the birth form, the header, the language switch and the reading view. The reading gets a third request mode, `vedic`, with its own checked payload, prompt and answer schema; the Western request, prompt and page stay as they are.

**Tech Stack:** SvelteKit (prerendered, adapter-vercel), Svelte 5 runes, TypeScript, Swiss Ephemeris (WASM, `swisseph-wasm`), vitest, svelte-check, Claude API for readings.

**Spec:** `docs/superpowers/specs/2026-11-11-jyotish-design.md` (read it first; "Unknown birth time", "The reading" and "Getting there and back" are binding). Mockups: `mockups/vedic-chart-style.html`, `mockups/vedic-home-entry.html` (variant C). This plan covers the spec's Step 1 only; Step 2 (share picture, text export) gets its own plan.

## Global Constraints

- Work in a git worktree of your own on branch `feat/vedic-chart`, cut from `docs/jyotish-design`. Other sessions share the main folder and switch its branch, so never commit from there, and stage files by name, never `git add -A`.
- One PR into `main`; it replaces draft PR 40 (close 40 with a note when the new PR opens). Do not merge and do not push `main`.
- Preview: `npx --yes vercel deploy --scope sandroguras --yes`, never `--prod`. In a worktree pin the project first (copy `.vercel/project.json` from the main folder), or the CLI creates a stray project.
- Commit messages end with the `Co-Authored-By` line of the model doing the work.
- All 13 languages (en, ru, uk, pl, ro, it, es, pt, fr, de, tr, zh, ja) get every new string, written naturally in each file's existing tone; `src/lib/i18n/completeness.test.ts` must pass.
- No long dashes (— or –) in any text shown to visitors, in any language, or in the reading prompt's own examples.
- Nothing about compatibility in Vedic mode: not in code, strings, comments or commit messages (the spec leaves it out on purpose).
- Analytics carries event names and settings only, never dates, times, places or positions.
- No real birth data in tests or fixtures: invented moments only (as `1992-06-03` in today's tests).
- The reading request for a Vedic chart carries no dates of any kind.
- Touch targets at least 44 px (2.75rem); check spacing at 375 px and 1440 px, light and dark.
- `localStorage` and `sessionStorage` may be blocked: every read and write is wrapped, and the page works without them (default chart style, nothing carried over).
- The Western chart, the pair view, their links and the Western reading look and behave exactly as now. The home page changes only in its switch (Task 6), plus two mechanical extractions that must not change how it looks or behaves: the header (Task 6) and the shared-place lookup (Task 7).
- `npm run check` (0 errors, 0 warnings) and `npx vitest run` pass after every task.

## Review Focus

1. **A longitude exactly on a border** (a multiple of 13°20′, 3°20′ or 30°, and 359.999…°). It belongs to the part that starts there, pada 1, and floating-point noise must not push it back. Tests in Task 1.
2. **Unknown time on a day when local midnight does not exist or happens twice** (clock changes), or in a zone with a historic local mean time. The day's bounds fall back to noon plus and minus 12 hours; nothing throws. Test in Task 2.
3. **"Now" outside the 120-year cycle** (birth dates go back to 1900) or before birth (a wrong clock). There is no current period: the block shows the timeline without "now", and the reading is sent `dasha: null`. Tests in Tasks 1, 8 and 10.
4. **A hash on `/vedic` that is not a single chart**: a pair link, `#compatibility`, garbage, or a Western link with `_koch` or `_sidereal` tokens. Pair, tab and garbage open the empty form without an error; setting tokens other than the node are ignored. Tests in Task 7.
5. **Many grahas in one corner house** (five or more is possible, since Sun, Mercury and Venus travel together). Labels wrap and shrink inside the house and never cross its lines. Test in Task 5.

---

### Task 1: Jyotish arithmetic (no ephemeris)

**Files:**
- Create: `src/lib/vedic/types.ts`, `src/lib/vedic/nakshatra.ts`, `src/lib/vedic/dasha.ts`, `src/lib/vedic/drishti.ts`, and a `.test.ts` beside each of the last three.

**Interfaces (Produces):**
- `types.ts`:
  - `type GrahaId = 'sun' | 'moon' | 'mars' | 'mercury' | 'jupiter' | 'venus' | 'saturn' | 'rahu' | 'ketu'`
  - `const GRAHA_ORDER: GrahaId[]` in that order (the table's order).
  - `type PointId = GrahaId | 'lagna'`
- `nakshatra.ts`:
  - `const NAKSHATRA_SPAN = 360 / 27`, `const PADA_SPAN = 360 / 108`
  - `nakshatraOf(lon: number): { index: number; pada: 1 | 2 | 3 | 4; fraction: number }` (`index` 0 = Ashwini … 26 = Revati; `fraction` 0 to under 1 = how much of the nakshatra is already crossed)
  - `navamsaSign(lon: number): number` (0 to 11) = `Math.floor(lon / PADA_SPAN) % 12`
  - `nakshatraLord(index: number): GrahaId` = `DASHA_ORDER[index % 9]`
  - All three first normalise the longitude and add `1e-9` degrees before flooring.
- `dasha.ts`:
  - `const DASHA_ORDER: GrahaId[] = ['ketu', 'venus', 'sun', 'moon', 'mars', 'rahu', 'jupiter', 'saturn', 'mercury']`
  - `const DASHA_YEARS: Record<GrahaId, number>` = ketu 7, venus 20, sun 6, moon 10, mars 7, rahu 18, jupiter 16, saturn 19, mercury 17
  - `const DASHA_YEAR_DAYS = 365.25` (Task 3 may change the value, with a comment saying which software it matches)
  - `interface Antar { lord: GrahaId; startJd: number; endJd: number }`
  - `interface Maha { lord: GrahaId; startJd: number; endJd: number; antar: Antar[] }`
  - `buildDasha(moonLon: number, birthJd: number): Maha[]`: nine mahadashas. The first is the Moon's nakshatra lord's and its `startJd` lies before birth by `fraction` of its length; the last ends 120 years after that start. Each has nine antardashas starting with its own lord, lengths `mahaYears * DASHA_YEARS[antarLord] / 120`.
  - `currentPeriod(mahas: Maha[], nowJd: number): { maha: Maha; antar: Antar } | null` (null before the first start or at or after the last end; "before birth" is the caller's check, see Tasks 8 and 10)
  - `roundedLeft(endJd: number, nowJd: number): { years: number; months: number }`: whole years left (floor) and whole months left (floor, a month = `DASHA_YEAR_DAYS / 12`).
- `drishti.ts`:
  - `interface Drishti { from: GrahaId; to: GrahaId; count: 3 | 4 | 5 | 7 | 8 | 9 | 10 }`
  - `findDrishti(signs: Partial<Record<GrahaId, number>>): Drishti[]`: `from` aspects `to` when `to`'s sign is the `count`-th from `from`'s, counting the own sign as 1. Counts: every graha 7; mars also 4 and 8; jupiter 5 and 9; saturn 3 and 10. Rahu and Ketu never appear as `from`; they can be `to`. Grahas missing from `signs` are skipped.

- [ ] **Step 1: Write the failing tests.** They must pin at least:
  - `nakshatraOf(0)` → index 0, pada 1; `nakshatraOf(13 + 20 / 60)` → index 1, pada 1, fraction under 1e-6; `nakshatraOf(49.37)` → index 3 (Rohini), pada 3; `nakshatraOf(359.9999)` → index 26, pada 4; `nakshatraOf(360)` and `nakshatraOf(-0.0001 + 360)` do not return index 27.
  - `navamsaSign(0)` = 0, `navamsaSign(3 + 20 / 60)` = 1, `navamsaSign(30)` = 9 (Capricorn, the first navamsa of Taurus), `navamsaSign(132.07)` = 3.
  - `nakshatraLord(0)` = ketu, `(1)` = venus, `(9)` = ketu, `(16)` = saturn, `(26)` = mercury.
  - `DASHA_YEARS` sums to 120.
  - `buildDasha(214.85, J)`: first lord saturn; `J - mahas[0].startJd` ≈ `0.114 * 19 * DASHA_YEAR_DAYS` within one day; lords follow `DASHA_ORDER` cyclically from saturn; `mahas[8].endJd - mahas[0].startJd` = `120 * DASHA_YEAR_DAYS` within 1e-6; in every maha the antar lords start with its own lord and `antar[8].endJd === maha.endJd` within 1e-6 and `antar[i].endJd === antar[i + 1].startJd`.
  - A Moon at exactly `NAKSHATRA_SPAN * 16` gives a first period that starts at birth (fraction 0).
  - `currentPeriod` at `mahas[0].startJd - 1` and at `mahas[8].endJd` → null; at a jd inside the third maha's second antar → that pair.
  - `roundedLeft(now + 5.9 * DASHA_YEAR_DAYS, now)` → years 5; `roundedLeft(now + 20, now)` → years 0, months 0; `roundedLeft(now + 100, now)` → months 3.
  - `findDrishti({ mars: 0, moon: 3, sun: 6, saturn: 9, jupiter: 0, rahu: 6 })` contains mars→moon count 4, mars→sun 7, mars→rahu 7, saturn→jupiter 4 is absent, saturn→moon 7, saturn→sun 10, saturn→mars 4 is absent, jupiter→sun 7; nothing with `from` rahu.
- [ ] **Step 2: Run** `npx vitest run src/lib/vedic`. Expected: FAIL (modules missing).
- [ ] **Step 3: Implement** the four files to the signatures above.
- [ ] **Step 4: Run** `npx vitest run src/lib/vedic` and `npm run check`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(vedic): nakshatras, navamsa, Vimshottari periods and sign aspects`.

### Task 2: A Vedic chart from a birth form

**Files:**
- Create: `src/lib/vedic/chart.ts`, `src/lib/vedic/chart.test.ts`, `src/lib/vedic/castVedic.ts`, `src/lib/vedic/castVedic.test.ts`
- Modify: `src/lib/vedic/types.ts`

**Interfaces:**
- Consumes: Task 1; `bodyPosition`, `houseData`, `initEphemeris` from `src/lib/astro/ephemeris.ts`; `castForm` from `src/lib/form/castForm.ts`; `resolveBirthTime` from `src/lib/time/resolve.ts`.
- Produces, in `types.ts`:
  ```ts
  export interface VedicPoint {
  	id: PointId;
  	/** Sidereal (Lahiri) longitude; the local-noon one when the time is unknown. */
  	lon: number;
  	retrograde: boolean;
  	/** Every sign it is in during the day: one entry when certain, the noon sign first otherwise. */
  	signs: number[];
  	/** Every nakshatra it touches during the day (0 to 26), in order of time: one entry when certain. */
  	nakshatras: number[];
  	/** null when it is not the same all day. */
  	pada: 1 | 2 | 3 | 4 | null;
  	/** 1 to 12 from `firstSign`; null when the chart has no houses. */
  	house: number | null;
  	/** D9 sign; null without a birth time. */
  	navamsa: number | null;
  }
  export interface VedicChart {
  	timeKnown: boolean;
  	node: NodeType;
  	lagna: VedicPoint | null;
  	grahas: VedicPoint[]; // GRAHA_ORDER
  	/** What house 1 is counted from; null = signs only. */
  	houseBase: 'lagna' | 'moon' | null;
  	firstSign: number | null;
  	/** D9 lagna sign; null without a birth time. */
  	navamsaLagna: number | null;
  	/** null without a birth time. */
  	dasha: Maha[] | null;
  	birthJd: number;
  	drishti: Drishti[];
  }
  ```
- Produces, in `chart.ts`: `buildVedicChart(input: { jdUT: number; lat: number; lon: number; node: NodeType; day: { startJd: number; endJd: number } | null }): VedicChart`. `day === null` means the time is known. Synchronous; the ephemeris must be loaded.
- Produces, in `castVedic.ts`:
  - `const VEDIC_SETTINGS = (node: NodeType): ChartSettings => ({ zodiac: 'sidereal-lahiri', houseSystem: 'whole-sign', node })`
  - `type VedicCast = { kind: 'ok'; chart: VedicChart; meta: ExportMeta; share: ShareState } | { kind: 'incomplete' } | { kind: 'timeZone' } | { kind: 'calculation' }`
  - `castVedic(form: BirthFormValue): VedicCast`: calls `castForm(form, VEDIC_SETTINGS(form.settings.node))` for the checks, `meta`, `share` and the moment, then `buildVedicChart`.
  - `localDay(form: BirthFormValue, noonJd: number): { startJd: number; endJd: number }`: `resolveBirthTime` at `00:00` of the date and of the next date; if either is not `ok` or throws, `noonJd - 0.5` and `noonJd + 0.5`.

**Rules the builder cannot guess:**
- Rahu = `bodyPosition(jd, node === 'true' ? 'true-node' : 'mean-node', 'sidereal-lahiri')`; Ketu = Rahu + 180. `retrograde` for both is `false` with the mean node and follows the speed with the true node.
- Known time: lagna from `houseData(jd, lat, lon, 'whole-sign', 'sidereal-lahiri').asc`; `houseBase 'lagna'`; `firstSign` = lagna's sign; every `signs` and `nakshatras` has one entry; `dasha = buildDasha(moonLon, jdUT)`; `drishti` from the signs.
- Unknown time: positions at `jdUT` (local noon) plus at `day.startJd` and `day.endJd`. `signs` = distinct signs of [noon, start, end] with noon first. `nakshatras` = every index from the start one to the end one inclusive, going the shorter way round the 27 (so it works for backward motion too); the Moon gives one, two or three. `pada` only when start and end agree on nakshatra and pada. No lagna, `navamsa` and `navamsaLagna` null, `dasha` null. `houseBase 'moon'` and `firstSign` = the Moon's sign when the Moon's `signs` has one entry, else both null and every `house` null. `drishti` from the grahas whose `signs` has one entry.

- [ ] **Step 1: Write the failing tests** (`beforeAll(initEphemeris)`, moments via `julianDayUT`, an invented place such as 38.72, -9.13):
  - Known time: nine grahas in `GRAHA_ORDER`; Ketu's lon = Rahu's + 180 mod 360; each graha's `signs[0]` equals `Math.floor(bodyPosition(jd, body, 'sidereal-lahiri').lon / 30)`; lagna's `house` is 1 and every `house` = `((sign - firstSign + 12) % 12) + 1`; `dasha` has nine periods and `dasha[0].lord` = `nakshatraLord(moon.nakshatras[0])`; mean node → Rahu and Ketu not retrograde.
  - The sidereal Sun differs from the tropical one by 23 to 25 degrees for a date in 2000.
  - Unknown time, a day found by scanning forward from `2000-01-01` until the Moon's sign at local midnight differs from the next midnight's: `moon.signs.length === 2`, `houseBase === null`, all `house` null, `moon.pada === null`, `dasha === null`, `lagna === null`.
  - Unknown time, a day where the Moon stays in one sign: `houseBase === 'moon'`, `moon.house === 1`, `moon.nakshatras.length` is 1, 2 or 3 and its entries are consecutive modulo 27.
  - With a hand-made `day` 1.3 days wide that starts just before a Moon nakshatra border, `moon.nakshatras` has three consecutive entries.
  - `castVedic`: incomplete form → `incomplete`; a complete invented form → `ok` with `share.settings` equal to `VEDIC_SETTINGS(node)`; time `null` → chart `timeKnown false`.
  - `localDay` for `2021-03-28` in `Europe/Lisbon` (clocks change that night) and for a zone whose midnight is skipped (`America/Sao_Paulo`, `2018-11-04`) returns bounds 0.9 to 1.1 days apart and never throws.
  - `currentPeriod(chart.dasha, chart.birthJd - 1)` is null.
- [ ] **Step 2: Run** `npx vitest run src/lib/vedic`. Expected: FAIL.
- [ ] **Step 3: Implement** `chart.ts` and `castVedic.ts`.
- [ ] **Step 4: Run** `npx vitest run src/lib/vedic` and `npm run check`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(vedic): build a Vedic chart from the birth form, with the unknown-time rules`.

### Task 3: Reference charts (needs the owner)

**Files:**
- Create: `tests/reference/vedic.json`, `tests/reference/vedic.test.ts`, `docs/known-vedic-differences.md`
- Modify: `src/lib/vedic/dasha.ts` (only the value of `DASHA_YEAR_DAYS`, if the reference says so), `src/lib/astro/types.ts` is NOT touched (the site's node default stays).

**Interfaces:**
- Consumes: `buildVedicChart`, `currentPeriod`.
- Produces: `vedic.json`, an array of `{ label: string; utc: string; lat: number; lon: number; node: 'mean' | 'true'; source: string; lagna: string; grahas: Record<GrahaId, { sign: string; deg: string; nakshatra: string; pada: number }>; navamsa: Record<PointId, string>; firstLord: GrahaId; mahaStarts: string[] }`.

- [ ] **Step 1: Stop and ask the owner.** Five invented moments (different decades between 1930 and 2020, northern and southern latitudes, one within an hour of a Moon nakshatra change) have to be typed into established Jyotish software (Jagannatha Hora, or Astro-Seek's Vedic chart page) with Lahiri ayanamsa and the figures copied out. An agent may do this in a browser only with the owner's go-ahead for submitting that site's form; otherwise the owner does it. Record which software, its node setting and its year-length setting in `source`.
- [ ] **Step 2: Write `vedic.test.ts`** in the manner of `tests/reference/astrocom.test.ts`: for each case build the chart from `utc`, `lat`, `lon`, `node`; assert sign, nakshatra and pada of every graha and the lagna, every D9 sign, the first dasha lord; assert each graha's degree within 2 arcminutes and each mahadasha start within 3 days.
- [ ] **Step 3: Run it.** If only the dasha starts fail and they drift by a steady amount per year, set `DASHA_YEAR_DAYS` to the reference's year and say so in its comment. Any other mismatch is a bug in Tasks 1 or 2: fix it there.
- [ ] **Step 4: Write `docs/known-vedic-differences.md`**: the year length chosen and why, the node default, and that programs' Lahiri values differ by arcseconds, so a graha within an arcminute of a border can land on the other side.
- [ ] **Step 5: Run** `npx vitest run` and commit `test(vedic): reference charts from established Jyotish software`.

If the owner cannot supply the figures yet, leave this task open, go on, and do not open the PR as ready until it is done.

### Task 4: Strings in 13 languages

**Files:**
- Modify: `src/lib/i18n/messages/{en,ru,uk,pl,ro,it,es,pt,fr,de,tr,zh,ja}.ts`, `src/lib/i18n/completeness.test.ts`, `src/lib/i18n/en-snapshot.test.ts` fixtures if they cover the changed keys.

**Interfaces (Produces; English values are the copy to translate):**
- `home.single: 'Natal'`, `home.pair: 'Match'`, `home.vedic: 'Vedic'` (visible pills), and `home.singleFull: 'Natal chart'`, `home.pairFull: 'Compatibility'`, `home.vedicFull: 'Vedic chart (Jyotish)'` (screen readers), `home.tabsLabel: 'Natal chart, compatibility or Vedic chart'`.
- A new top-level `vedic` object:
  - `head: { title: 'Vedic chart (Jyotish): free birth chart with nakshatras and dashas | NatalView', description: 'Your Vedic birth chart, free and without signup: the square chart, nakshatras, your current period and a reading written right on the page.' }`
  - `titleBefore: 'Your chart,'`, `titleAccent: 'the Vedic way.'`, `lede: 'Jyotish, also called Vedic astrology: the sidereal zodiac, the square chart, nakshatras and the periods of your life.'`
  - `style: { label: 'Chart style', north: 'North Indian', south: 'South Indian' }`
  - `d1: 'Birth chart'`, `d9: 'Navamsa (D9)'`, `d9Note: 'The ninth-part chart, read beside the birth chart for the inner side of each planet.'`
  - `table`: `graha: 'Planet'`, `sign: 'Sign'`, `degree: 'Degree'`, `house: 'House'`, `nakshatra: 'Nakshatra'`, `approx: 'about'`, and two functions: `pada(n)` → "pada 3", `or(a, b)` → "Rohini or Mrigashira"
  - `lagna: 'Lagna'`, `lagnaPlain: 'rising sign'`
  - `sanskrit: { sun: 'Surya', moon: 'Chandra', mars: 'Mangala', mercury: 'Budha', jupiter: 'Guru', venus: 'Shukra', saturn: 'Shani', rahu: 'Rahu', ketu: 'Ketu' }`
  - `abbr: { lagna: 'As', sun: 'Su', moon: 'Mo', mars: 'Ma', mercury: 'Me', jupiter: 'Ju', venus: 'Ve', saturn: 'Sa', rahu: 'Ra', ketu: 'Ke' }`
  - `nakshatras`: the 27 names from Ashwini to Revati (Ashwini, Bharani, Krittika, Rohini, Mrigashira, Ardra, Punarvasu, Pushya, Ashlesha, Magha, Purva Phalguni, Uttara Phalguni, Hasta, Chitra, Swati, Vishakha, Anuradha, Jyeshtha, Mula, Purva Ashadha, Uttara Ashadha, Shravana, Dhanishta, Shatabhisha, Purva Bhadrapada, Uttara Bhadrapada, Revati)
  - `period`: `now: 'Your period now'`, `terms: 'period = mahadasha, sub-period = antardasha'`, `timeline: 'The periods of your life'`, `current: 'now'`, `subPeriods: 'Sub-periods'`, `none: 'No current period: the 120-year cycle counted from this birth has ended.'`, and two functions: `line(maha, antar)` → "Ketu period, Moon sub-period", `until(name, date)` → "Ketu until Aug 2031"
  - `unknown: { chandra: "Houses are counted from the Moon's sign (Chandra lagna), because the birth time is unknown.", noHouses: 'The Moon changes sign on this day, so without a birth time the chart has no houses.', southOnly: 'Shown in the South Indian style: the North Indian one needs a first house.', noDasha: 'The periods and the navamsa need the birth time: one hour changes the dates by months. Add your birth time to see them.' }`
  - `copyLink: 'Copy link'`, `copied: 'Copied'`, `sharedChart: 'A Vedic chart someone shared'`
  - `basis`: two functions: `aspects(a, b)` → "Mars aspects Moon", `period(maha, antar)` → "Ketu / Moon period"
- `completeness.test.ts`: paths under `vedic.nakshatras`, `vedic.sanskrit`, `vedic.abbr`, plus `vedic.lagna` and `home.vedic`, may equal English in any language (add a prefix allowance beside `SAME_EVERYWHERE`).

- [ ] **Step 1: Add the English keys**, then **stop and show the owner the English list** (the three short pills first). Apply the owner's changes before translating.
- [ ] **Step 2: Run** `npx vitest run src/lib/i18n`. Expected: FAIL in `completeness.test.ts` for the 12 other languages.
- [ ] **Step 3: Translate** in the 12 other files. Each language's own usual word for the third pill ("Джйотиш" in ru and uk) and its own usual spelling of the Sanskrit names in its script (Cyrillic for ru and uk; zh and ja in their own scripts), not letter-by-letter transliteration. `home.single` and `home.pair` must be one short word each. `vedic.head.title` leads with the word that language's audience searches for (ru: "Джйотиш: ведическая карта рождения …").
- [ ] **Step 4: Run** `npx vitest run src/lib/i18n` and `npm run check`. Expected: PASS (the home page still compiles: it reads `home.single` and `home.pair`, now short).
- [ ] **Step 5: Commit** `feat(i18n): Vedic page strings and short home pills in 13 languages`.

### Task 5: The square chart

**Files:**
- Create: `src/lib/vedic/squareLayout.ts`, `src/lib/vedic/squareLayout.test.ts`, `src/lib/vedic/SquareChart.svelte`, `src/lib/vedic/chartStyle.ts`, `src/lib/vedic/chartStyle.test.ts`, `src/lib/vedic/StyleSwitch.svelte`

**Interfaces:**
- Consumes: `VedicChart`, `VedicPoint`; `vedic.abbr`, `vedic.style`, `signs` messages.
- Produces:
  - `type ChartStyle = 'north' | 'south'`; `type Division = 'd1' | 'd9'`
  - `chartStyle.ts`: `readStyle(storage: Pick<Storage, 'getItem'> | null): ChartStyle` ('north' unless the stored value is exactly 'south'; a throwing storage gives 'north') and `saveStyle(style, storage)` (swallows errors). Key `natal-vedic-style`.
  - `squareLayout.ts` (pure, viewBox 0 0 300 300):
    - `occupants(chart: VedicChart, division: Division): { sign: number; labels: { id: PointId; uncertain: boolean; retrograde: boolean }[] }[]` (12 entries; D1 uses `signs[0]`, D9 uses `navamsa`; the lagna is included when the chart has one; `uncertain` when `signs.length > 1`)
    - `firstSignOf(chart, division): number | null` (D1: `chart.firstSign`; D9: `chart.navamsaLagna`)
    - `NORTH_HOUSES: { poly: [number, number][]; centre: [number, number]; number: [number, number]; corner: boolean }[]` (index 0 = house 1 = the top diamond, then anticlockwise; the eight triangles have `corner: true`; the four diamonds are houses 1, 4, 7, 10)
    - `SOUTH_CELLS: [number, number][]` (index = sign; `[col, row]` on the 4 by 4 grid, Pisces `[0, 0]`, Aries `[1, 0]`, clockwise)
    - `labelRows(count: number, corner: boolean): { perRow: number; fontSize: number }`. Corner: up to 4 labels → 2 per row at 13; 5 or 6 → 2 per row at 11; 7 or more → 3 per row at 8. Diamond: 3 per row, at 13 up to 6 labels and 11 beyond.
  - `SquareChart.svelte`: props `{ chart: VedicChart | null; style: ChartStyle; division?: Division }`. `chart === null` draws the empty frame (the idle state). North style with `firstSignOf` null must not be requested: the caller passes 'south' (Task 7); if it happens, draw the south style.
  - `StyleSwitch.svelte`: props `{ style: ChartStyle (bindable); locked?: boolean }`; two pills in the look of `src/lib/form/HomeTabs.svelte`, 44 px tall; `locked` disables the North pill.

- [ ] **Step 1: Write the failing tests** for `squareLayout.ts` and `chartStyle.ts`:
  - `NORTH_HOUSES` has 12 entries, every `centre` and `number` point lies inside its own `poly` (point-in-polygon), four have `corner: false`.
  - `SOUTH_CELLS` has 12 distinct cells, none in the middle four, `[11]` is `[0, 0]`, `[0]` is `[1, 0]`, `[3]` is `[3, 1]`, `[6]` is `[2, 3]`.
  - `occupants` for a hand-made chart with five grahas in one sign returns them all in that entry, lagna first.
  - Review Focus 5: for `count` 1 to 9 in a corner house, the block of rows (`rows * fontSize * 1.15` tall, `perRow * fontSize * 1.9` wide) fits inside a 50 by 44 box, which is the room a corner triangle has around its centre.
  - `readStyle(null)`, a storage that throws, and a stored `'x'` all give 'north'; stored `'south'` gives 'south'.
- [ ] **Step 2: Run** `npx vitest run src/lib/vedic`. Expected: FAIL.
- [ ] **Step 3: Implement** the layout module, then the two components. Look as in `mockups/vedic-chart-style.html`: frame in `--metal2`, inner lines in `--line`, graha labels in `--ink` (mono font), lagna label and North sign numbers in `--metal`, the first house or the lagna's box tinted with `--glow`, South sign names in the element colours (`elementOf`) and a corner stroke on the first sign's box, "?" after an uncertain label, a small raised R after a retrograde one. The SVG has `role="img"` and an `aria-label` listing house by house what is in it, with full names.
- [ ] **Step 4: Run** `npx vitest run src/lib/vedic` and `npm run check`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(vedic): the square chart in North and South Indian style`.

### Task 6: Site plumbing and the three-pill switch

**Files:**
- Create: `src/lib/ui/SiteHeader.svelte`, `src/routes/[[lang=lang]]/vedic/+page.ts`, `src/routes/[[lang=lang]]/vedic/+page.svelte` (a stub that Task 7 fills), `src/routes/[[lang=lang]]/jyotish/+server.ts`
- Modify: `src/lib/i18n/locales.ts`, `src/lib/i18n/head.ts`, `src/lib/i18n/head.test.ts`, `src/lib/i18n/redirect.ts`, `src/lib/i18n/redirect.test.ts`, `src/lib/i18n/switch.ts`, `src/lib/i18n/switch.test.ts`, `src/lib/ui/LanguageSwitcher.svelte`, `src/routes/+layout.svelte`, `src/lib/form/HomeTabs.svelte`, `src/lib/form/homeTabs.ts`, `src/lib/share/pairState.ts`, `src/lib/analytics.ts`, `src/routes/[[lang=lang]]/+page.svelte`

**Interfaces (Produces):**
- `locales.ts`: `type SitePage = 'home' | 'vedic'`; `pagePath(l: Locale, page: SitePage): string` (`home` → `localePath(l)`, `vedic` → `localePath(l) + 'vedic/'`).
- `head.ts`: `headFor(locale, m, page: SitePage = 'home')`: for `vedic`, title and description from `m.vedic.head`, canonical and every alternate through `pagePath(…, 'vedic')`. `+layout.svelte` passes `'vedic'` when `page.route.id` ends with `/vedic` and renders `<title>{head.title}</title>`.
- `redirect.ts`: `redirectTarget` and `REDIRECT_SCRIPT` also act on pathname `/vedic/` (to `/<locale>/vedic/`, keeping query and hash); the existing equality test between the two covers the new path.
- `switch.ts`: `switchHref(target, hash, search = '', page: SitePage = 'home')` uses `pagePath`.
- `SiteHeader.svelte`: the `<header class="top">` markup and its styles moved out of the home page unchanged, with prop `page: SitePage = 'home'` handed to `LanguageSwitcher` (new prop `page`, passed to `switchHref`). The home page renders `<SiteHeader />` and looks exactly as before.
- `HomeTabs.svelte`: props `{ tab?: HomeTab (bindable); onpick?: (tab: HomeTab) => void; page?: SitePage; onleave?: () => void }`, `page` defaulting to `'home'`. Three pills in one row (`grid-template-columns: 1fr 1fr 1fr`, side padding 0.375rem). With `page === 'home'` the first two are today's tab buttons and the third is a link to `pagePath(locale, 'vedic')`; with `page === 'vedic'` the first two are links to `pagePath(locale, 'home')` and that plus `#compatibility`, and the third is the selected one. Visible text `home.single / pair / vedic`; each pill's `aria-label` is the `…Full` string. Arrow keys move across all three; Enter or Space on a link pill follows it. A link pill, before it navigates, calls `onleave` (so the page can save the form) and sends `track('tab_switch', tabSwitchProps(target, 'click'))`.
- Carrying the form: the home page saves `form` with `saveDraft` in `onleave`; `openTabFromLink()` on the home page now also takes the draft, so arriving at `/#compatibility` from the Vedic page keeps the first person. The Vedic page does the same in Task 7.
- `analytics.ts`: add `'vedic_style'` to `ANALYTICS_EVENTS`. `pairState.ts`: `tabSwitchProps(tab: HomeTab | 'vedic', via)`.
- `vedic/+page.ts`: the same `entries` as the home page's `+page.ts`.
- `jyotish/+server.ts`: `export const prerender = true`, `export const trailingSlash = 'always'`, the same `entries`, and `GET` throwing `redirect(308, pagePath(locale, 'vedic'))`.

- [ ] **Step 1: Write the failing tests**: `pagePath('en', 'vedic') === '/vedic/'`, `pagePath('ru', 'vedic') === '/ru/vedic/'`; `headFor('ru', m, 'vedic')` has canonical `https://natalview.com/ru/vedic/`, 14 alternates all ending in `vedic/`, and the Vedic title; `headFor('en', m)` is unchanged; `redirectTarget('/vedic/', '#x', ['ru'], null)` → `/ru/vedic/#x`, `redirectTarget('/ru/vedic/', …)` → null, `redirectTarget('/other/', …)` → null; `switchHref('ja', '#x', '', 'vedic')` → `/ja/vedic/#x`; `tabSwitchProps('vedic', 'click')`.
- [ ] **Step 2: Run** `npx vitest run src/lib/i18n src/lib/share src/lib/form`. Expected: FAIL.
- [ ] **Step 3: Implement** the modules, the header extraction, the stub page (header, switch with `page="vedic"`, nothing else) and the redirect route.
- [ ] **Step 4: Run** `npx vitest run`, `npm run check`, `npm run build`. Expected: PASS, and the build output lists `/vedic` and the 12 language versions among the prerendered pages.
- [ ] **Step 5: Check by hand** with `npm run dev` at 375 px: the three pills in en, ru and de are not cut; Natal and Match still switch in place; Vedic opens the stub; from the stub both links come back, `Match` landing on the Compatibility tab with the form kept.
- [ ] **Step 6: Commit** `feat(vedic): page address, redirect from /jyotish, and the third pill on the home switch`.

### Task 7: The Vedic page

**Files:**
- Create: `src/lib/vedic/VedicTable.svelte`, `src/lib/vedic/VedicPanel.svelte`, `src/lib/vedic/vedicLink.ts`, `src/lib/vedic/vedicLink.test.ts`, `src/lib/places/sharedPlace.ts`
- Modify: `src/routes/[[lang=lang]]/vedic/+page.svelte`, `src/lib/form/BirthForm.svelte`, `src/routes/[[lang=lang]]/+page.svelte` (only to import the moved `resolveSharedPlace`), `src/lib/share/current.svelte.ts` only if the language switch needs a field it lacks

**Interfaces:**
- Consumes: `castVedic`, `SquareChart`, `StyleSwitch`, `readStyle`/`saveStyle`, `SiteHeader`, `HomeTabs`, `takeDraft`/`saveDraft`, `parseShort`/`parsePair`/`encodeShort` from `src/lib/share/short.ts`, `isTabHash`.
- Produces:
  - `BirthForm.svelte`: new prop `settingsMode?: 'full' | 'node'` (default `'full'`). `'node'` shows only the node select in the settings block and names only the node in the closed row. Nothing else about the form changes.
  - `vedicLink.ts`:
    - `vedicFragment(share: ShareState): string`: `encodeShort` with zodiac and houses at the link base, so only `mean-node` and a hand-set offset ride along.
    - `vedicUrl(origin: string, fragment: string): string` → `${origin}/vedic/#${fragment}` (always the English address, as `chartUrl` does: the redirect script sends each visitor to their language).
    - `readVedicHash(hash: string): ShortLink | null`: null for an empty hash, the tab hash, a pair link, an old long link or anything `parseShort` refuses.
  - `VedicTable.svelte`: props `{ chart: VedicChart }`. Rows: lagna (when there is one), then the grahas. Name cell: familiar name with the Sanskrit one beside it ("Sun (Surya)"; lagna as "Lagna (rising sign)"), an R mark when retrograde. Sign cell: the sign's name, or `table.or(a, b)` when `signs` has two. Degree: `formatDegMin(lon)`, prefixed with `table.approx` when the time is unknown. House: number or a dash. Nakshatra: the name with `table.pada(n)`, or the two or three names joined with `table.or` and no pada.
  - `VedicPanel.svelte`: props `{ chart: VedicChart; meta: ExportMeta; share: ShareState; shared: boolean; topic (bindable ReadingTopic); onedit; onnew }`. For a shared chart, `vedic.sharedChart` with the same date and place line `ResultPanel` shows. Shows the unknown-time notes (`unknown.chandra` or `unknown.noHouses`, and `unknown.noDasha`), a Copy link button (`vedicUrl(location.origin, vedicFragment(share))`, `track('share_link', { mode: 'vedic' })`, label flips to `copied` for two seconds), "Edit details" and, for a shared chart, "Make my own". Task 8 adds the period block above the notes and Task 10 adds the reading button.

**Page behaviour the builder cannot guess:**
- State: `form` (as the home page's, `DEFAULT_SETTINGS`), `chart`, `meta`, `share`, `showResult`, `style` (from `readStyle(localStorage)` on mount), `shared`.
- On mount: load the ephemeris; `readVedicHash(location.hash)` → resolve the place exactly as the home page's `resolveSharedPlace` does (move that function to `src/lib/places/sharedPlace.ts` and import it in both pages) and cast with `shared = true`, `track('open_shared', { mode: 'vedic' })`; otherwise `takeDraft(sessionStorage)` fills the form.
- Cast: `castVedic(form)`; errors as on the home page (`errors.timeZone`, `errors.calculation`, `errors.engine`); on success `track('cast', { mode: 'vedic', node })`; a chart cast from the form clears the hash.
- The form's `settings.zodiac` and `settings.houseSystem` are never changed here, so going back to the home page restores the visitor's Western settings.
- `HomeTabs page="vedic"` with `onleave` saving the form; `SiteHeader page="vedic"`; the language switch carries the chart (`onScreen.fragment = vedicFragment(share)`, mode `'chart'`) or the form, as on the home page.
- Effective style: `'south'` whenever `chart` has `firstSign === null`; then `StyleSwitch` is `locked` and `unknown.southOnly` shows under it. Picking a style saves it and sends `track('vedic_style', { style })`.
- Layout: the home page's two-column hero, copied (plate styles included): the chart column holds `StyleSwitch`, the D1 `SquareChart` and, on desktop, D9 under it; the panel column holds the form or `VedicPanel`. Under the hero, a plate with `VedicTable`; on phones D9 comes after the table. D9 (`SquareChart division="d9"` with heading `vedic.d9` and `vedic.d9Note`) only when the time is known. Idle state: `SquareChart chart={null}` and the heading `vedic.titleBefore`, accent, `vedic.lede` over the form.

- [ ] **Step 1: Write the failing tests** for `vedicLink.ts` (Review Focus 4): `readVedicHash('')`, `('#compatibility')`, a pair fragment, `('#zzz')` → null; a single fragment with `_sidereal_koch_mean-node` → a link whose node is `mean` (the page ignores its zodiac and houses); `vedicFragment` of a share with Vedic settings contains neither `sidereal` nor `whole-sign`; `vedicUrl('https://natalview.com', 'f')` is `https://natalview.com/vedic/#f`; round trip: `readVedicHash('#' + vedicFragment(share))` gives the share's date, time and place.
- [ ] **Step 2: Run** `npx vitest run src/lib/vedic`. Expected: FAIL.
- [ ] **Step 3: Implement** `vedicLink.ts`, the `settingsMode` prop, the table, the panel and the page.
- [ ] **Step 4: Run** `npx vitest run`, `npm run check`, `npm run build`. Expected: PASS.
- [ ] **Step 5: Check by hand** (`npm run dev`, 375 px and 1440 px, light and dark, en and ru): cast with a time; cast without a time on a day the Moon keeps its sign and on a day it changes (find one with the Task 2 scan); both styles; Copy link opens the same chart in a new tab; a pair link pasted after `/vedic/#` opens the empty form; the language switch keeps the chart; the home page is unchanged.
- [ ] **Step 6: Commit** `feat(vedic): the Vedic page with form, charts, table and links`.

### Task 8: The period block

**Files:**
- Create: `src/lib/vedic/DashaBlock.svelte`, `src/lib/vedic/dashaView.ts`, `src/lib/vedic/dashaView.test.ts`
- Modify: `src/lib/vedic/VedicPanel.svelte`, `src/routes/[[lang=lang]]/vedic/+page.svelte`

**Interfaces:**
- Consumes: `Maha`, `currentPeriod`; `vedic.period` strings; `LOCALE_INFO[locale].intl`.
- Produces, in `dashaView.ts`:
  - `jdNow(date = new Date()): number` (`date.getTime() / 86400000 + 2440587.5`) and `jdToDate(jd: number): Date`
  - `monthYear(jd: number, intl: string): string` ("Feb 2027" in the page's language, via `Intl.DateTimeFormat(intl, { month: 'short', year: 'numeric', timeZone: 'UTC' })`)
  - `dashaView(mahas: Maha[], birthJd: number, nowJd: number): { now: { maha: Maha; antar: Antar } | null; rows: { maha: Maha; startYear: number; current: boolean }[] }` (`now` is null when `nowJd < birthJd` or outside the cycle; a first period that began before birth shows the birth year as its `startYear`)
- `DashaBlock.svelte`: props `{ chart: VedicChart }`; renders nothing when `chart.dasha` is null. "Your period now" with `period.line` and two `period.until` lines, `period.terms` in small type; or `period.none`. Then `period.timeline`: nine rows (lord's familiar name, start year, `period.current` on the current one). The current row opens its nine sub-periods with their end dates (`<details>`, 44 px summary).
- Placement: in `VedicPanel` above the notes on desktop; on phones between the chart and the table (the mockup's order).

- [ ] **Step 1: Write the failing tests** for `dashaView.ts`: `jdToDate(jdNow(d))` equals `d` within a second; `monthYear` of a known jd in `en-GB` is `"Feb 2027"`-shaped and contains no day; for a chart cast at an invented birth in 1992 and `nowJd` in 2026, `now` is not null and exactly one row is `current`; `nowJd = birthJd - 1` → `now` null and no row current; `nowJd = birthJd + 125 * 365.25` → `now` null (Review Focus 3); the first row's `startYear` is the birth year.
- [ ] **Step 2: Run** `npx vitest run src/lib/vedic`. Expected: FAIL.
- [ ] **Step 3: Implement** the helper and the component; wire it into the panel and the page.
- [ ] **Step 4: Run** `npx vitest run` and `npm run check`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(vedic): the current period and the timeline of periods`.

### Task 9: The reading, server side

**Files:**
- Create: `src/lib/server/reading/vedicPrompt.ts`, `src/lib/server/reading/vedicPrompt.test.ts`
- Modify: `src/lib/reading/types.ts`, `src/lib/server/reading/validate.ts`, `validate.test.ts`, `src/lib/server/reading/schema.ts`, `src/lib/server/reading/prompt.ts`, `src/lib/server/reading/claude.ts`, `src/lib/server/reading/handle.ts`, `handle.test.ts`

**Interfaces:**
- Consumes: Task 1 (`nakshatraOf`, `navamsaSign`, `findDrishti`, `nakshatraLord`), all pure and safe to import on the server.
- Produces, in `src/lib/reading/types.ts`:
  ```ts
  export interface VedicPayload {
  	timeKnown: boolean;
  	houseBase: 'lagna' | 'moon' | null;
  	node: NodeType;
  	/** Sidereal longitude of the lagna; null without a birth time. */
  	lagna: number | null;
  	/** Exactly the nine grahas, in GRAHA_ORDER. `signs` and `nakshatras` as in VedicPoint. */
  	grahas: { id: GrahaId; lon: number; retrograde: boolean; signs: number[]; nakshatras: number[] }[];
  	/** The current period: lords and rounded time left, never a date. null when there is none. */
  	dasha: { maha: GrahaId; antar: GrahaId; mahaYearsLeft: number; antarMonthsLeft: number } | null;
  }
  ```
  `ReadingRequest` gains `{ mode: 'vedic'; topic: ReadingTopic; locale: Locale; chart: VedicPayload }`.
  `BasisRef` widens: `body: BodyId | GrahaId | 'lagna'`, `aspect: AspectType | 'none' | 'drishti' | 'period'`, `other: BodyId | GrahaId | 'none'`. A Vedic basis item is a placement (`aspect 'none'`), a sign aspect (`'drishti'`, `body` aspects `other`) or the current period (`'period'`, `body` = mahadasha lord, `other` = antardasha lord); `owner` is always `'none'`.
- `validate.ts`: a `vedic` branch with `exact` keys throughout. `grahas`: exactly nine, ids equal to `GRAHA_ORDER` in order; `lon` 0 to under 360; `signs` 1 or 2 integers 0 to 11 with `signs[0] === Math.floor(lon / 30)`; `nakshatras` 1 to 3 integers 0 to 26 that include `nakshatraOf(lon).index`. `timeKnown true` requires `lagna` a longitude, `houseBase 'lagna'` and every `signs` and `nakshatras` of length 1; `timeKnown false` requires `lagna null`, `dasha null` and `houseBase` `'moon'` or null. `dasha`: lords from `GRAHA_ORDER`, `mahaYearsLeft` integer 0 to 20, `antarMonthsLeft` integer 0 to 40.
- `schema.ts`: `VEDIC_READING_SCHEMA`, the same shape as `READING_SCHEMA` with `body` enum = the nine grahas and `lagna`, `owner` enum `['none']`, `aspect` enum `['none', 'drishti', 'period']`, `other` enum = the nine grahas and `none`.
- `prompt.ts`: `Prompt` gains `schema: object`; `buildPrompt` returns `READING_SCHEMA` in it. Export what both prompts share (the language line with `LANGUAGE_NAMES`, `ADDRESS`, `GENDER_NOTES`, and the tradition-neutral rules: reflection not fate, no medical, legal or financial advice, no gender assumptions, length and section rules, summary, no long dashes). The text of today's prompts must not change: `prompt.test.ts` passes untouched.
- `claude.ts`: uses `prompt.schema`.
- `vedicPrompt.ts`: `buildVedicPrompt(req: Extract<ReadingRequest, { mode: 'vedic' }>): Prompt`.
  - System: "You are a thoughtful, experienced Jyotish (Vedic) astrologer writing a personal reading for a website. The reader has no astrology background." Then the shared language line and rules, then the Jyotish ones: use the sidereal signs, houses and nakshatras given, never Western tropical signs; name planets by their everyday names and give the Sanskrit name once in brackets; explain every Jyotish term in a few words; never write degrees, dates or years, and speak of the current period only with the rounded time left that is given; start with the Lagna (or, without it, the Moon), the Moon's nakshatra and the Sun, then the strongest themes for the focus, then the current period when there is one; basis rules for the three kinds. Focus line as today (`SINGLE_FOCUS`).
  - Unknown time lines: no Lagna and no houses, or "houses are counted from the Moon's sign (Chandra lagna): say so once and do not call the first house the Ascendant"; signs and nakshatras marked uncertain must be called uncertain; no periods, no navamsa.
  - User (data), computed on the server from the payload: a header line (sidereal, Lahiri, what the houses are counted from, birth time known or not); `LAGNA` with sign, nakshatra and pada and where its sign's lord sits; one line per graha: sign (or "A or B, uncertain"), house, nakshatra and pada (or the candidates), retrograde; `NAVAMSA (D9)` signs when the time is known; `ASPECTS BY SIGN` from `findDrishti`; `CURRENT PERIOD (Vimshottari)`: "Ketu mahadasha, about 5 years left; Moon antardasha, about 3 months left" ("less than a year", "less than a month" at 0). No degrees and no dates anywhere in it.
- `handle.ts`: `req.mode === 'vedic' ? buildVedicPrompt(req) : buildPrompt(req, names)`.

- [ ] **Step 1: Write the failing tests.**
  - `validate.test.ts`: a well-formed Vedic request round-trips; refused: an extra key at any level, eight grahas, grahas out of order, `signs[0]` not matching `lon`, `timeKnown true` with `lagna null`, `timeKnown false` with a `dasha`, `mahaYearsLeft` 21 or 2.5, a `dasha` carrying an extra `until` key, mode `vedic` with a pair topic.
  - `vedicPrompt.test.ts` (in the manner of `prompt.test.ts`): the user text contains "Lahiri", every graha's line, the Moon's nakshatra by name, "about 5 years left"; it matches neither `/\d{4}/` nor `/°/`; with `houseBase 'moon'` the system text contains "Chandra lagna"; with `houseBase null` it says there are no houses and the user text has no "house 1"; with a two-sign graha the user text says "uncertain"; with `dasha null` there is no "CURRENT PERIOD"; no "Uranus", "Neptune", "Pluto" or "Ascendant" in a known-time prompt; neither prompt part contains a long dash; `schema` is `VEDIC_READING_SCHEMA`.
  - `handle.test.ts`: a Vedic request with a fake model streams sections and ends; the fake model receives the Vedic schema.
- [ ] **Step 2: Run** `npx vitest run src/lib/server src/lib/reading`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npx vitest run` and `npm run check`. Expected: PASS, `prompt.test.ts` unchanged.
- [ ] **Step 5: Commit** `feat(reading): a Jyotish reading mode on the server`.

### Task 10: The reading, on the page

**Files:**
- Create: `src/lib/vedic/vedicPayload.ts`, `src/lib/vedic/vedicPayload.test.ts`
- Modify: `src/lib/reading/basis.ts`, `basis.test.ts`, `src/lib/reading/session.svelte.ts`, `src/lib/reading/plainText.ts`, `plainText.test.ts`, `src/lib/server/reading/validate.test.ts`, `src/lib/result/ReadingBlock.svelte`, `src/lib/result/ReadingView.svelte`, `src/lib/vedic/VedicPanel.svelte`, `src/routes/[[lang=lang]]/vedic/+page.svelte`, `src/lib/server/reading/sample.ts` only if its sample cannot be shown for a Vedic chart

**Interfaces:**
- Consumes: Task 9's types; `currentPeriod`, `roundedLeft`, `jdNow`.
- Produces:
  - `vedicPayload.ts`: `vedicPayload(chart: VedicChart, nowJd: number): VedicPayload` and `vedicRequest(chart, topic, locale, nowJd): ReadingRequest`. `dasha` is null when the chart has none, when `nowJd < chart.birthJd`, or when `currentPeriod` is null.
  - `basis.ts`: `BasisContext` gains `{ mode: 'vedic'; chart: VedicChart }`; `ResolvedBasis` gains `{ kind: 'graha'; point: VedicPoint }`, `{ kind: 'drishti'; from: GrahaId; to: GrahaId }`, `{ kind: 'period'; maha: GrahaId; antar: GrahaId }`. In Vedic mode: a placement resolves to the lagna or a graha (null for the lagna when there is none); a `drishti` only if `chart.drishti` has that pair; a `period` only if it names the chart's current lords (worked out with `jdNow()`); anything else null. Western modes behave as today.
  - `session.svelte.ts`: `mode` returns `'single' | 'pair' | 'vedic'`; `sameSource` compares Vedic charts by identity; `start` sends `vedicRequest(ctx.chart, topic, locale, jdNow())` in Vedic mode.
  - `plainText.ts`: `basisWords` covers the three kinds ("Moon in Scorpio, house 4, Anuradha pada 1"; `vedic.basis.aspects`; `vedic.basis.period`); `readingFilename('vedic', topic)` → `vedic-reading-${topic}.txt`.
  - `ReadingBlock.svelte`: chips for the three kinds: graha name (familiar), sign glyph in its element colour, house, nakshatra and pada when certain; the aspect as "A → B" with the `vedic.basis.aspects` text for screen readers; the period as the two lords. No degrees in the Vedic chips beyond what the table shows.
  - `ReadingView.svelte`: a Vedic reading uses today's single-chart title and topics.
  - The Vedic page: its own `ReadingSession` via `setReadingSession`, `reading.setSource({ mode: 'vedic', chart }, locale)` in an effect, `<ReadingView topics={READING_TOPICS} …/>`, and `ReadingButton mode="single"` in `VedicPanel` (top) and under the table (bottom), sharing one `topic`.

- [ ] **Step 1: Write the failing tests.**
  - `validate.test.ts` (server side, so the import is allowed): `vedicRequest` of a known-time chart and of an unknown-time one both pass `parseReadingRequest`.
  - `vedicPayload.test.ts`: `JSON.stringify(payload)` does not match `/\d{4}-\d{2}-\d{2}/` and has no key containing `Jd`, `date`, `start` or `end` (the privacy rule); `nowJd` before birth or 125 years after → `dasha: null`; an unknown-time chart → `lagna: null`, `dasha: null`.
  - `basis.test.ts`: in Vedic mode a `moon` placement resolves to the Moon's `VedicPoint`; `lagna` on an unknown-time chart → null; a `drishti` the chart does not have → null; a `period` with the wrong lords → null; `uranus` → null. One existing single-mode and one pair-mode case still pass unchanged.
  - `plainText.test.ts`: the three Vedic `basisWords` in English.
- [ ] **Step 2: Run** `npx vitest run src/lib/reading src/lib/vedic`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npx vitest run` and `npm run check`. Expected: PASS.
- [ ] **Step 5: Check by hand** with `npm run dev` and no API key: the sample reading opens from both buttons on the Vedic page, its chips show Vedic placements, Back closes the view, and the Western page's reading still works.
- [ ] **Step 6: Commit** `feat(vedic): the Jyotish reading on the Vedic page`.

### Task 11: Preview, checks, PR

- [ ] **Step 1: Run** `npm run check`, `npx vitest run`, `npm run build`. Expected: all pass.
- [ ] **Step 2: Deploy a preview** (see Global Constraints) and note its URL.
- [ ] **Step 3: Check the redirect** on the preview: `curl -sI <preview>/jyotish/` and `curl -sI <preview>/ru/jyotish/` must answer `308` with `location: /vedic/` and `/ru/vedic/`. If the prerendered redirect answers anything else (the adapter may serve a meta-refresh page), set `prerender = false` in `jyotish/+server.ts` so a function answers 308, redeploy and check again.
- [ ] **Step 4: Check one real reading** on the preview in English and Russian (it needs the preview's API key): Jyotish terms, no degrees or dates, the period mentioned with its rounded time left, no long dashes.
- [ ] **Step 5: Walk the spec's "Tests" list by hand** at 375 px and 1440 px, light and dark, in English and Russian, and the three pills at 375 px in all 13 languages (a language whose pill is cut gets a shorter word, not smaller type).
- [ ] **Step 6: Open the PR** into `main` from `feat/vedic-chart` with the preview link first, what was checked, and what is still open (Task 3 if the reference figures are missing; the owner's iPhone check). Close draft PR 40 with a pointer to the new one.

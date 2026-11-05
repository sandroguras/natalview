# Natal Chart Site: First Launch Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship the first-launch scope of the natal chart site (the "Первый запуск" column of the spec's scope table) live on Vercel.

**Architecture:** A static SvelteKit site. Everything is computed in the browser: Swiss Ephemeris (WASM) for positions and houses, js-joda with the full IANA tz database for historical UTC offsets, a prebuilt GeoNames city file for place search. Pure TypeScript modules (`src/lib/astro`, `time`, `places`, `export`, `share`, `content`) hold all logic and are unit-tested in Node with Vitest. Svelte components only render and animate what those modules return.

**Tech Stack:** Node 24.18.0 (asdf), SvelteKit 3 + Svelte 5 + TypeScript, `@sveltejs/adapter-static`, Vitest, `swisseph-wasm` 0.1.0, `@js-joda/core` + `@js-joda/timezone` (full bundle), `astronomy-engine` 2.1.19, `@vercel/analytics`, `@fontsource/*` (self-hosted fonts).

**Spec:** `docs/superpowers/specs/2026-11-05-natal-chart-design.md` (Russian). Visual reference: `mockups/natal-chart.html`.

## Global Constraints

- License AGPL-3.0 for all code; `package.json` `"license": "AGPL-3.0-only"`.
- No birth date, time, place, coordinates or name ever leaves the browser: not in requests, not in analytics events, not in logs. Share-link data lives only after `#`.
- No real person's private birth data in the repo, including tests. Use public dates (eclipses, historical events) or synthetic ones.
- UI language: English. Tone: warm, no fatalism, "you may…" not "you will…"; no medical, legal or financial claims.
- Default settings: tropical zodiac, Placidus houses, true node, mean Lilith.
- Supported years: 1900–2100 fully tested; 1800–1899 and 2101–2399 allowed with a "limited testing" note; outside 1800–2399 refused.
- Orbs (degrees), point category wins over luminary category when a pair has both:

  | Aspect | Sun or Moon involved | Other planets | Node, Lilith, Chiron, Fortune, Vertex, ASC or MC involved |
  |---|---|---|---|
  | conjunction, opposition | 10 | 8 | 5 |
  | trine, square | 8 | 7 | 5 |
  | sextile | 6 | 5 | 3 |

- Degree display truncates to whole arcminutes (29.9999° shows `29°59'`, never `30°00'`). Orbs display as `Math.round`.
- Table row order: Sun, Moon, Mercury, Venus, Mars, Jupiter, Saturn, Uranus, Neptune, Pluto, Node, Lilith, Chiron, Fortune, Vertex, ASC, MC.
- Fonts: Cormorant Garamond (headings), Instrument Sans (text), IBM Plex Mono (numbers), self-hosted.
- Themes: dark "brass" and light "paper" tokens exactly as in `mockups/natal-chart.html`; default from `prefers-color-scheme`, choice stored in `localStorage` key `theme` (wrapped in try/catch).
- Place data: GeoNames, attribution "Places: GeoNames (CC BY 4.0)" in the footer; place file ≤ 3,000,000 bytes gzipped.
- Analytics events (exact names): `cast`, `copy_ai`, `download_txt`, `download_png`, `share_link`, `open_shared`, `click_deep_reading`, `click_tip`, `theme_toggle`, `calc_mismatch`. Props may only be settings values (zodiac, house system, topic), never chart data.
- Exact UI copy fixed by the spec:
  - `$3` modal: "Coming soon. We're checking if people want this. Nothing was charged."
  - Pre-1970 banner: "Check the UTC offset for births before 1970"
  - Cross-check failure: "Something looks off with this calculation"
  - Share warning: "Anyone with this link will see this birth data"
  - Unknown time checkbox: "I don't know the birth time"
  - Footer: "Open source (AGPL-3.0)" (link to https://github.com/sandroguras/project-webway), "Calculated with Swiss Ephemeris", "Places: GeoNames (CC BY 4.0)", "For entertainment and self-reflection"
- Work on branch `first-launch`; merge to `main` only in Task 13 with the owner's go-ahead.

## Review Focus

- **Local time just after midnight east of Greenwich** (e.g. 1990-03-10 00:30 in Moscow, UTC+3) must produce a UT date of the previous day, not a chart a day off. Test in Task 4.
- **A body at 29.9999° of a sign** must show the sign it is actually in with `29°59'`, and a body at exactly 0° must show `0°00'` of the next sign. Test in Task 3.
- **Aspects across 0° Aries** (359° and 1° = conjunction, orb 2; 355° and 175° = opposition, orb 0) must be found. Test in Task 3.
- **High latitude birthplace** (Tromsø, 69.65° N) with Placidus must fall back to Porphyry and say so, not return garbage cusps. Test in Task 3.
- **A tampered or truncated share link** must open the empty form, not crash the page. Test in Task 9.

---

### Task 1: Project scaffold, theme tokens and analytics wrapper

**Files:**
- Create: `.tool-versions`, `package.json`, `svelte.config.js`, `vite.config.ts`, `tsconfig.json`, `src/app.html`, `src/app.css`, `src/routes/+layout.svelte`, `src/routes/+layout.ts`, `src/routes/+page.svelte` (placeholder)
- Create: `src/lib/ui/theme.ts`, `src/lib/ui/ThemeToggle.svelte`, `src/lib/analytics.ts`
- Modify: `.gitignore` (add `.svelte-kit/`, `build/`, `.vercel/`, `.cache/`)
- Test: `src/lib/ui/theme.test.ts`, `src/lib/analytics.test.ts`

**Interfaces:**
- Produces:
  - `type Theme = 'dark' | 'light'`
  - `initialTheme(stored: string | null, prefersLight: boolean): Theme`
  - `nextTheme(t: Theme): Theme`
  - `type AnalyticsEvent` = union of the 10 event names in Global Constraints
  - `track(event: AnalyticsEvent, props?: Record<string, string>): void`
  - CSS custom properties from the mockup on `:root[data-theme="dark"|"light"]`: `--bg --bg2 --panel --line --ink --dim --faint --metal --metal2 --glow --fire --earth --air --water --soft --hard --btn-ink --sky`

- [ ] **Step 1: Branch and scaffold.** `git switch -c first-launch`. Write `.tool-versions` with `nodejs 24.18.0`. Create a minimal SvelteKit TypeScript project with `adapter-static` (`fallback: undefined`, prerender everything via `export const prerender = true` in `+layout.ts`), Vitest (`environment: 'node'`, include `src/**/*.test.ts`), scripts `dev`, `build`, `preview`, `test`, `check`. Set `"license": "AGPL-3.0-only"`.
- [ ] **Step 2: Write failing tests.** `theme.test.ts`: `initialTheme('light', false) === 'light'`, `initialTheme(null, true) === 'light'`, `initialTheme(null, false) === 'dark'`, `initialTheme('garbage', false) === 'dark'`, `nextTheme('dark') === 'light'`. `analytics.test.ts`: with `@vercel/analytics` mocked, `track('cast', { zodiac: 'tropical' })` calls it once with the same name and props; a call whose props contain a value matching `/\d{4}-\d{2}-\d{2}|\d{1,2}:\d{2}/` throws in dev (guard against leaking birth data).
- [ ] **Step 3: Run** `npm test`. Expected: FAIL (modules missing).
- [ ] **Step 4: Implement** `theme.ts`, `analytics.ts` (wraps `track` from `@vercel/analytics`, no-op on the server), `app.css` with the mockup tokens, body background and the mockup's star field; inline script in `app.html` sets `data-theme` before paint (same logic as the mockup). `ThemeToggle.svelte` is the mockup's header pill (sun/moon icons, label "Light"/"Dark"), fires `track('theme_toggle')`. Self-host the three fonts via `@fontsource/cormorant-garamond`, `@fontsource/instrument-sans`, `@fontsource/ibm-plex-mono`. Layout injects `@vercel/analytics` (`inject()`) only in production.
- [ ] **Step 5: Run** `npm test && npm run build`. Expected: tests PASS, `build/index.html` exists.
- [ ] **Step 6: Commit** `feat: scaffold SvelteKit site with themes and analytics wrapper`.

### Task 2: Swiss Ephemeris engine and JPL Horizons check

**Files:**
- Create: `src/lib/astro/types.ts`, `src/lib/astro/julian.ts`, `src/lib/astro/ephemeris.ts`, `scripts/fetch-horizons.mjs`, `tests/fixtures/horizons.json`
- Test: `src/lib/astro/ephemeris.test.ts`, `src/lib/astro/julian.test.ts`

**Interfaces:**
- Produces (`types.ts`):
  - `type BodyId = 'sun'|'moon'|'mercury'|'venus'|'mars'|'jupiter'|'saturn'|'uranus'|'neptune'|'pluto'|'node'|'lilith'|'chiron'|'fortune'|'vertex'|'asc'|'mc'`
  - `const ROW_ORDER: BodyId[]` (Global Constraints order)
  - `type HouseSystem = 'placidus'|'whole-sign'|'koch'|'equal'|'porphyry'|'regiomontanus'|'campanus'`
  - `type Zodiac = 'tropical'|'sidereal-lahiri'`, `type NodeType = 'true'|'mean'`
  - `interface ChartSettings { zodiac: Zodiac; houseSystem: HouseSystem; node: NodeType }`, `const DEFAULT_SETTINGS: ChartSettings`
- Produces (`ephemeris.ts`):
  - `initEphemeris(): Promise<void>` (idempotent; loads WASM and the bundled `sepl_18`, `semo_18`, `seas_18` files)
- Produces (`julian.ts`, pure, no WASM): `julianDayUT(y: number, m: number, d: number, hourDecimal: number): number` (Meeus, Gregorian calendar); test: `julianDayUT(2000,1,1,12) === 2451545`, `julianDayUT(1900,1,1,0) === 2415020.5`
  - `bodyPosition(jdUT: number, body: SweBody, zodiac: Zodiac): { lon: number; speed: number }` where `type SweBody = 'sun'|'moon'|'mercury'|'venus'|'mars'|'jupiter'|'saturn'|'uranus'|'neptune'|'pluto'|'true-node'|'mean-node'|'mean-lilith'|'chiron'`
  - `houseData(jdUT: number, lat: number, lon: number, system: HouseSystem, zodiac: Zodiac): { cusps: number[]; asc: number; mc: number; vertex: number; systemUsed: HouseSystem }` (`cusps` has 12 entries, house 1 first)

Swiss Ephemeris ids: sun 0, moon 1, mercury 2, venus 3, mars 4, jupiter 5, saturn 6, uranus 7, neptune 8, pluto 9, mean-node 10, true-node 11, mean-lilith 12, chiron 15. Flags: `SEFLG_SWIEPH | SEFLG_SPEED` (2 | 256), plus `SEFLG_SIDEREAL` (65536) after `set_sid_mode(1, 0, 0)` for Lahiri. `calc_ut` returns 6 numbers; index 0 is longitude, index 3 is speed in longitude. House letters: placidus `P`, whole-sign `W`, koch `K`, equal `E`, porphyry `O`, regiomontanus `R`, campanus `C`; use `houses_ex(jd, flags, lat, lon, letter)`; `ascmc[0]` ASC, `[1]` MC, `[3]` Vertex. Polar rule: if `system` is `placidus` or `koch` and `Math.abs(lat) >= 66.5`, compute with `porphyry` and return `systemUsed: 'porphyry'`.

- [ ] **Step 1: Write `scripts/fetch-horizons.mjs`.** For each of these UT instants: 1900-01-01 12:00, 1925-07-15 06:00, 1950-03-21 00:00, 1969-07-20 20:17, 1981-04-01 12:00, 1999-08-11 11:03, 2000-01-01 12:00, 2024-04-08 18:17, 2050-06-21 00:00, 2099-12-31 23:00, and each Horizons body `10, 301, 199, 299, 499, 599, 699, 799, 899, 999` (Sun…Pluto), call `https://ssd.jpl.nasa.gov/api/horizons.api` with `format=json, MAKE_EPHEM=YES, EPHEM_TYPE=OBSERVER, CENTER='500@399', TIME_TYPE=UT, QUANTITIES='31', START_TIME, STOP_TIME=START+1 minute, STEP_SIZE='1 m'`, parse the first row between `$$SOE`/`$$EOE`, write `{ instant: string; body: string; lon: number }[]` to `tests/fixtures/horizons.json`. Run it once (`node scripts/fetch-horizons.mjs`) and commit the JSON so tests never hit the network.
- [ ] **Step 2: Write failing tests** in `ephemeris.test.ts`:
  - every fixture row: `|bodyPosition(jd, body, 'tropical').lon − fixture.lon|` (wrapped to ±180) `< 1/3600` for planets and Sun, `< 2/3600` for the Moon;
  - `houseData(julianDayUT(2000,1,1,12), 51.5074, -0.1278, 'placidus','tropical')` returns 12 cusps with `cusps[0] === asc` and `cusps[9] === mc` (within 1e-9);
  - `houseData(…, 69.6492, 18.9553, 'placidus', 'tropical').systemUsed === 'porphyry'`;
  - sidereal Sun differs from tropical Sun by 23°–25° for year 2000.
- [ ] **Step 3: Run** `npx vitest run src/lib/astro/ephemeris.test.ts`. Expected: FAIL.
- [ ] **Step 4: Implement** `types.ts` and `ephemeris.ts` against `swisseph-wasm` 0.1.0. If any Horizons comparison fails, do not loosen tolerances: report the body, instant and difference to the owner.
- [ ] **Step 5: Run** the test file. Expected: PASS.
- [ ] **Step 6: Commit** `feat: add Swiss Ephemeris engine checked against JPL Horizons`.

### Task 3: Chart assembly, aspects, formatting

**Files:**
- Create: `src/lib/astro/chart.ts`, `src/lib/astro/aspects.ts`, `src/lib/astro/format.ts`, `src/lib/astro/glyphs.ts`
- Modify: `src/lib/astro/types.ts`
- Test: `src/lib/astro/chart.test.ts`, `src/lib/astro/aspects.test.ts`, `src/lib/astro/format.test.ts`

**Interfaces:**
- Consumes: Task 2 `bodyPosition`, `houseData`, types.
- Produces (`types.ts` additions):
  - `interface ChartInput { jdUT: number; lat: number; lon: number; timeKnown: boolean; settings: ChartSettings }`
  - `interface Point { id: BodyId; lon: number; speed: number; retrograde: boolean; sign: number; house: number | null }` (`sign` 0 = Aries … 11 = Pisces)
  - `type AspectType = 'conjunction'|'sextile'|'square'|'trine'|'opposition'`
  - `interface Aspect { a: BodyId; b: BodyId; type: AspectType; orb: number; applying: boolean }` (`a` comes earlier in `ROW_ORDER` than `b`)
  - `type Element = 'fire'|'earth'|'air'|'water'`, `type Mode = 'cardinal'|'fixed'|'mutable'`
  - `interface Chart { input: ChartInput; points: Point[]; cusps: number[] | null; houseSystemUsed: HouseSystem | null; aspects: Aspect[]; elements: Record<Element, BodyId[]>; modes: Record<Mode, BodyId[]>; moonUncertain: boolean }`
- Produces (functions):
  - `buildChart(input: ChartInput): Chart` (requires `initEphemeris()` resolved)
  - `findAspects(points: Point[]): Aspect[]`, `orbLimit(a: BodyId, b: BodyId, type: AspectType): number`
  - `WHEEL_ASPECT_BODIES: BodyId[]` (sun…pluto, node, lilith, chiron): only these get lines on the wheel
  - `formatLon(lon: number): { sign: number; deg: number; min: number }`, `formatDegMin(lon): string` → `"12°24'"`
  - `SIGN_NAMES`, `SIGN_GLYPHS`, `BODY_NAMES`, `BODY_GLYPHS`, `ASPECT_GLYPHS`, `elementOf(sign)`, `modeOf(sign)`

Rules: `points` follow `ROW_ORDER`. Node uses `true-node` or `mean-node` per settings; Lilith uses `mean-lilith`. Retrograde = `speed < 0` (never for fortune, vertex, asc, mc; their speed is 0). House of a point = index of the cusp interval containing it (wrapping 360°), +1; ASC is 1, MC is 10. Fortune: day if the Sun's house is 7–12, `asc + moon − sun`; night `asc + sun − moon`, normalised to [0, 360). When `timeKnown` is false: omit fortune, vertex, asc and mc from `points`, set `cusps` and `houseSystemUsed` to `null`, every `house` to `null`, `moonUncertain` true. Applying: compare orb now with orb after 0.01 day using `lon + speed·0.01`; smaller later means applying. `elements`/`modes` tally every point in `points`. Aspect search uses the orb table in Global Constraints, minimal separation wrapped to [0, 180].

- [ ] **Step 1: Write failing tests.**
  - `format.test.ts`: `formatLon(29.99999)` → `{sign:0,deg:29,min:59}`; `formatLon(30)` → `{sign:1,deg:0,min:0}`; `formatLon(-0.5)` → sign 11; `formatDegMin(72.4)` → `"12°24'"`.
  - `aspects.test.ts` (synthetic points): 359° and 1° → conjunction orb 2; 355° and 175° → opposition orb 0; sun 0° and mars 10.5° → none (limit 10); mars 0° and node 5.5° → none (point limit 5); sun 0° and asc 6° → none for conjunction (point wins, limit 5); applying case: sun 0° speed 1, mars 8° speed 0 → conjunction, `applying: true`.
  - `chart.test.ts` (real engine): 2000-01-01 12:00 UT, London: 17 points in `ROW_ORDER`, Sun in Capricorn, `cusps.length === 12`; same with `timeKnown: false` → 13 points, `cusps === null`, `moonUncertain === true`; Fortune flips formula when the Sun's house moves from 10 (day) to 4 (night) for a synthetic midnight chart; Tromsø 69.6492 N chart with Placidus → `houseSystemUsed === 'porphyry'`; element and mode counts both sum to `points.length`.
- [ ] **Step 2: Run** `npx vitest run src/lib/astro`. Expected: FAIL.
- [ ] **Step 3: Implement** `format.ts`, `glyphs.ts` (text glyphs with `︎`; Vertex `Vx`, ASC `AC`, MC `MC`; aspect glyphs `☌ ⚹ □ △ ☍`), `aspects.ts`, `chart.ts`.
- [ ] **Step 4: Run** `npx vitest run src/lib/astro`. Expected: PASS.
- [ ] **Step 5: Commit** `feat: assemble full chart with aspects, Fortune and element tally`.

### Task 4: Birth time to UT with historical time zones

**Files:**
- Create: `src/lib/time/resolve.ts`
- Test: `src/lib/time/resolve.test.ts`

**Interfaces:**
- Produces:
  - `interface BirthTimeInput { date: string /* YYYY-MM-DD */; time: string | null /* HH:mm, null = unknown */; tz: string /* IANA id */; lon: number; offsetOverrideMinutes?: number; overlap?: 'earlier' | 'later' }`
  - `type BirthTimeResult = { status: 'ok'; jdUT: number; utcIso: string; offsetMinutes: number; dst: boolean; lmt: boolean; pre1970: boolean; timeKnown: boolean; yearNote: 'none' | 'limited-testing' } | { status: 'overlap'; earlierOffsetMinutes: number; laterOffsetMinutes: number } | { status: 'gap'; suggestedTime: string } | { status: 'out-of-range' }`
  - `resolveBirthTime(input: BirthTimeInput): BirthTimeResult`
  - `formatOffset(minutes: number): string` → `"UTC+04:00"`, `"UTC−05:00"`, `"UTC+05:30"`

Rules: use `@js-joda/core` with the full `@js-joda/timezone` bundle (import `@js-joda/timezone`, not a range variant). Unknown time → resolve at `12:00`, `timeKnown: false`. `offsetOverrideMinutes` skips the zone lookup entirely. Overlap uses `ZoneRules.validOffsets(localDateTime)`: two offsets and no `overlap` given → `status: 'overlap'`. Gap: zero valid offsets → `status: 'gap'` with the first valid local time after the gap. LMT: if the instant precedes the zone's first transition, offset = `round(lon / 15 × 60)` minutes and `lmt: true`. `pre1970` when year < 1970. `jdUT` via Task 2 `julianDayUT` (from `src/lib/astro/julian.ts`) applied to the UTC instant.

- [ ] **Step 1: Write failing tests:**
  - Moscow `Europe/Moscow` 1987-07-14 15:20 → `offsetMinutes 240`, `dst true`, `utcIso '1987-07-14T11:20:00Z'`;
  - Moscow 1990-03-10 00:30 → `utcIso '1990-03-09T21:30:00Z'` (Review Focus);
  - `America/New_York` 2021-03-14 02:30 → `status 'gap'`, `suggestedTime '03:00'`;
  - `America/New_York` 2021-11-07 01:30 → `status 'overlap'`, offsets −240 and −300; same with `overlap: 'later'` → ok, −300;
  - `Europe/Paris` 1880-06-01 12:00, lon 2.3522 → `lmt true`, offset 9 minutes;
  - `Asia/Kolkata` 1960-01-01 → `pre1970 true`, offset 330;
  - `offsetOverrideMinutes: 180` wins over the zone;
  - year 1750 → `out-of-range`; year 1850 → `yearNote 'limited-testing'`; year 2000 → `'none'`;
  - `formatOffset(-300) === 'UTC−05:00'`.
- [ ] **Step 2: Run** `npx vitest run src/lib/time`. Expected: FAIL.
- [ ] **Step 3: Implement** `resolve.ts`.
- [ ] **Step 4: Run** `npx vitest run src/lib/time`. Expected: PASS.
- [ ] **Step 5: Commit** `feat: resolve birth time to UT with historical offsets, gaps and overlaps`.

### Task 5: Cross-check with Astronomy Engine

**Files:**
- Create: `src/lib/astro/crosscheck.ts`
- Test: `src/lib/astro/crosscheck.test.ts`

**Interfaces:**
- Consumes: Task 2 `bodyPosition` (tropical).
- Produces: `interface CrossCheckResult { ok: boolean; worst: BodyId | null; diffArcmin: number }`, `crossCheck(jdUT: number): CrossCheckResult` (Sun…Pluto, tolerance 1 arcminute), exported `CROSSCHECK_TOLERANCE_ARCMIN = 1`.

Astronomy Engine calls: Sun `SunPosition(date).elon`; Moon `EclipticGeoMoon(date).lon`; others `Ecliptic(GeoVector(Body.X, date, true)).elon`. Convert `jdUT` to a JS `Date` via `(jdUT − 2440587.5) × 86400000`.

- [ ] **Step 1: Write failing tests:** for every instant in `tests/fixtures/horizons.json`, `crossCheck(jd).ok === true` and `diffArcmin < 1`; a test that stubs one engine by +0.05° (inject via an optional second parameter `offsetForTest?: number`) returns `ok false` and names that body.
- [ ] **Step 2: Run** the file. Expected: FAIL.
- [ ] **Step 3: Implement** `crosscheck.ts`. It must be importable lazily (`await import(...)`) so it stays out of the first bundle.
- [ ] **Step 4: Run** the file. Expected: PASS.
- [ ] **Step 5: Commit** `feat: cross-check planet positions with Astronomy Engine`.

### Task 6: Place data pipeline and search

**Files:**
- Create: `scripts/build-places.mjs`, `scripts/check-places-size.mjs`, `static/data/places.json` (generated, committed), `src/lib/places/search.ts`, `src/lib/places/normalize.ts`, `src/lib/places/fixture.json` (20 hand-picked rows in the same format)
- Test: `src/lib/places/search.test.ts`

**Interfaces:**
- Produces:
  - File format `static/data/places.json`: `{ v: 1; countries: Record<string, string>; rows: [id: number, name: string, country: string, admin1: string, lat: number, lon: number, tz: string, pop: number, alt: string[], historic: string[]][] }`
  - `normalize(s: string): string` (NFD, strip combining marks, lowercase, `ё→е`, collapse spaces)
  - `interface PlaceIndex { rows: PlaceRow[]; countries: Record<string, string> }`
  - `loadPlaces(fetchFn?: typeof fetch): Promise<PlaceIndex>` (fetches `/data/places.json` once, caches)
  - `interface PlaceHit { id: number; name: string; country: string; admin1: string; lat: number; lon: number; tz: string; formerly: string | null }`
  - `searchPlaces(index: PlaceIndex, query: string, limit?: number): PlaceHit[]` (default 8)

Pipeline: download `cities1000.zip`, `alternateNamesV2.zip`, `admin1CodesASCII.txt`, `countryInfo.txt` from `https://download.geonames.org/export/dump/` into `.cache/geonames/`, read zips with the system `unzip -p`. Keep alternate names where `isolanguage` is one of `en ru uk de fr es it pt pl ro` or `isHistoric = 1`, excluding links, postal codes and `iata/icao/faac/abbr`. `historic` holds names with `isHistoric = 1`. Dedupe names case-insensitively. Ranking: exact normalized match on name > prefix on name > prefix on alt/historic > substring; ties by population descending. `formerly` = the matched historic name when the match came from `historic`, else the first historic name if the query matched it, else `null`.

- [ ] **Step 1: Write failing tests** against `fixture.json` (rows copied from the generated data for: Chișinău, Saint Petersburg, Dnipro, Mumbai, Springfield IL, Springfield MO, Tromsø, Moscow, New York City, Paris, London, Lisbon, Sydney, Kolkata, Kyiv, Almaty, Tbilisi, Minsk, Vilnius, São Paulo):
  - `searchPlaces(idx, 'kishinev')[0]` is Chișinău with `formerly` containing `Kishinev`;
  - `'chisinau'` and `'Кишинёв'` both find Chișinău first;
  - `'leningrad'` → Saint Petersburg; `'dnepropetrovsk'` → Dnipro; `'bombay'` → Mumbai with `formerly 'Bombay'`;
  - `'springfield'` returns both, more populous first, and hits carry distinct `admin1`;
  - `'sao paulo'` finds São Paulo; empty query returns `[]`.
- [ ] **Step 2: Run** `npx vitest run src/lib/places`. Expected: FAIL.
- [ ] **Step 3: Implement** `normalize.ts`, `search.ts`, `build-places.mjs`; add scripts `build:places` and `check:places`. Run `npm run build:places`, then build `fixture.json` from its output. If a historic name above is not flagged `isHistoric` in GeoNames, keep it searchable via `alt` and change only that test's `formerly` expectation, noting it in the commit message.
- [ ] **Step 4: Implement `check-places-size.mjs`:** gzip `static/data/places.json` in memory, fail if > 3,000,000 bytes. If it fails, shard by first normalized letter into `static/data/places/<letter>.json` and update `loadPlaces` to fetch the shard for the query's first letter; adjust tests accordingly.
- [ ] **Step 5: Run** `npx vitest run src/lib/places && npm run check:places`. Expected: PASS, size printed.
- [ ] **Step 6: Commit** `feat: add GeoNames place search with historical names`.

### Task 7: Placement texts and summary

**Files:**
- Create: `src/lib/content/texts.json`, `src/lib/content/texts.ts`
- Test: `src/lib/content/texts.test.ts`

**Interfaces:**
- Consumes: Task 3 `Chart`, `BodyId`.
- Produces: `placementText(id: BodyId, sign: number): string | null` (null for fortune, vertex, mc), `chartSummary(chart: Chart): string`

`texts.json` shape: `{ "signs": { "<bodyId>": string[12] } }` for sun, moon, mercury, venus, mars, jupiter, saturn, uranus, neptune, pluto, node, lilith, chiron, asc (14 × 12 = 168 texts). Each text: 1–2 original sentences, at most 200 characters, English, second person, "may"/"tend to" phrasing. `chartSummary`: first sentence of the Sun, Moon and ASC texts joined with spaces (Sun and Moon only when time is unknown).

- [ ] **Step 1: Write failing tests:** every listed body has exactly 12 non-empty strings; each ≤ 200 chars; none matches `/\b(death|die|dies|dying|illness|disease|disaster|divorce|bankrupt|guarantee[ds]?|will (?:never|always))\b/i`; `placementText('fortune', 0) === null`; `chartSummary` of a time-unknown chart contains no ASC sentence.
- [ ] **Step 2: Run** `npx vitest run src/lib/content`. Expected: FAIL.
- [ ] **Step 3: Write the 168 texts and `texts.ts`.** Original wording only: do not copy from astrology sites.
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit** `feat: add placement texts and chart summary`.

### Task 8: AI text export

**Files:**
- Create: `src/lib/export/aiText.ts`
- Test: `src/lib/export/aiText.test.ts`

**Interfaces:**
- Consumes: Task 3 `Chart`, `formatLon`, names; Task 4 `formatOffset`.
- Produces:
  - `type Topic = 'personality' | 'love' | 'work' | 'year'`, `TOPIC_LABELS: Record<Topic, string>` = `Personality`, `Love & relationships`, `Work & purpose`, `The year ahead`
  - `interface ExportMeta { date: string; time: string | null; offsetMinutes: number; tz: string; placeLabel: string; lat: number; lon: number }`
  - `buildAiText(chart: Chart, meta: ExportMeta, topic: Topic): string`
  - `txtFilename(meta: ExportMeta): string` → `natal-chart-YYYY-MM-DD.txt`

Text: the prompt block from spec section 8.2 verbatim (with `{topic}` replaced by the label and the unknown-time line only when `time` is null), then `NATAL CHART`, `Born:`, `Settings:` (zodiac, house system actually used, node type), `PLANETS AND POINTS` (one line per point: padded name, `formatDegMin`, sign name, `house N` when known, `retrograde` when retrograde), `ASC … | MC …` line when known, `HOUSE CUSPS` when known, `ASPECTS (orb)` (`Sun trine Moon (1°18', separating)`, orb as degrees and arcminutes). Never include a person's name.

- [ ] **Step 1: Write failing tests** with a fixed synthetic `Chart`: output starts with `You are a thoughtful, experienced astrologer.`; contains `Focus: Love & relationships.` for topic `love`; contains `Saturn` line ending `retrograde`; contains `Sun trine Moon (1°18', separating)`; with `time: null` contains `Birth time is unknown: ignore houses, the Ascendant and the MC.` and no `HOUSE CUSPS`; `txtFilename` → `natal-chart-1992-06-03.txt`.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement** `aiText.ts`.
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit** `feat: export chart and prompt for AI chats`.

### Task 9: Share links

**Files:**
- Create: `src/lib/share/link.ts`
- Test: `src/lib/share/link.test.ts`

**Interfaces:**
- Consumes: Task 2 `ChartSettings`.
- Produces: `interface ShareState { v: 1; date: string; time: string | null; offsetMinutes: number; tz: string; placeId: number | null; placeLabel: string; lat: number; lon: number; settings: ChartSettings }`, `encodeShare(s: ShareState): string` (base64url of JSON, no `#`), `decodeShare(fragment: string): ShareState | null`

- [ ] **Step 1: Write failing tests:** round trip equals input; `decodeShare('')`, `decodeShare('%%%')`, a truncated valid string, a payload with `v: 2`, and a payload with `date: '1990-13-40'` all return `null` (Review Focus); encoded output contains no `+`, `/` or `=`.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement** with strict validation of every field (regexes for date and time, numeric ranges for lat −90…90, lon −180…180, offset −720…840, settings from the allowed unions).
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit** `feat: encode charts in share links`.

### Task 10: Wheel component and animation timeline

**Files:**
- Create: `src/lib/wheel/geometry.ts`, `src/lib/wheel/timeline.ts`, `src/lib/wheel/Wheel.svelte`
- Test: `src/lib/wheel/geometry.test.ts`, `src/lib/wheel/timeline.test.ts`

**Interfaces:**
- Consumes: Task 3 `Chart`, glyphs, `formatLon`, `WHEEL_ASPECT_BODIES`.
- Produces:
  - `polar(lon: number, r: number, asc: number): [number, number]` in a 1000×1000 viewBox, centre 500,500, ASC at the left (angle 180°), longitude increasing counter-clockwise
  - `spreadLabels(lons: number[], minGap?: number): number[]` (default 12.5°; returns display longitudes in input order)
  - `TIMELINE` constants: `RINGS 2000, CUSPS_START 950, CUSPS_DUR 800, PLANETS_START 1550, PLANET_GAP 118, PLANET_DUR 950, ASPECTS_DUR 520, END_PAD 1300` (ms, from the mockup)
  - `pointWindow(index: number, isAngle: boolean): { start: number; dur: number }`, `totalDuration(pointCount: number, aspectCount: number): number`
  - `Wheel.svelte` props: `chart: Chart | null`, `t: number` (ms since cast; `Infinity` = final state), `onskip: () => void`

With no `chart`, the wheel shows the idle rings slowly rotating (speeds from the mockup). When `chart` is set, frames are a pure function of `t`, following the mockup: rings spin into place with `easeOutBack`, cusps and axes draw, planets ride in along the circle in `ROW_ORDER` with their degree, sign and minute labels, aspect lines draw last. When time is unknown, no cusps, axes or house numbers. A click on the wheel calls `onskip`. Glyphs use the system symbol font with `︎` in this launch.

- [ ] **Step 1: Write failing tests:** `polar(asc, 100, asc)` ≈ `[400, 500]`; `polar(asc + 90, 100, asc)` ≈ `[500, 600]` (below centre); `spreadLabels([10, 12, 14])` gaps ≥ 12.5 after wrap and mean shift ≈ 0; `spreadLabels` across 0° (`[359, 1]`) keeps order around the circle; `pointWindow(0,false).start === 1550`; angle points start after the last planet; `totalDuration(17, 20)` is between 4500 and 6500.
- [ ] **Step 2: Run** `npx vitest run src/lib/wheel`. Expected: FAIL.
- [ ] **Step 3: Implement** `geometry.ts`, `timeline.ts`, then port the mockup's SVG drawing into `Wheel.svelte` using them.
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Visual check.** `npm run dev`; a temporary test page renders the wheel for the 2000-01-01 London chart at `t` = 0, 2500, Infinity in both themes; compare with `mockups/natal-chart.html`. Delete the temporary page.
- [ ] **Step 6: Commit** `feat: add animated chart wheel`.

### Task 11: Chart data table

**Files:**
- Create: `src/lib/table/tableModel.ts`, `src/lib/table/ChartTable.svelte`, `src/lib/table/ElementsGrid.svelte`
- Test: `src/lib/table/tableModel.test.ts`

**Interfaces:**
- Consumes: Task 3 `Chart`, formatting; Task 7 `placementText`; Task 10 `pointWindow`, `TIMELINE`.
- Produces:
  - `interface AspectCell { kind: 'empty' } | { kind: 'aspect'; type: AspectType; orb: number; applying: boolean; tight: boolean; wide: boolean } | { kind: 'diagonal' }`
  - `interface TableRow { id: BodyId; name: string; retrograde: boolean; sign: number; degMin: string; house: number | null; cells: AspectCell[] }` (`cells.length === rowIndex + 1`, last is diagonal)
  - `buildTableModel(chart: Chart): TableRow[]`
  - `rowPhase(index: number, isAngle: boolean, t: number): 'waiting' | 'live' | 'done'`
  - `ChartTable.svelte` props: `chart: Chart`, `t: number`; `ElementsGrid.svelte` props: `chart: Chart`, `t: number`

`tight` when orb < 1, `wide` when orb > 6. Layout follows the mockup and spec 5.3: one table, aspect staircase continuing each row, elements grid in the empty top-right corner (below the table under 1120 px), sticky glyph column, horizontal scroll on narrow screens. While a row is `live`, its degrees run from `lon − 150°` (scaled by eased progress) to the final value, like the mockup. Clicking a row toggles its `placementText` beneath it. On screens ≤ 860 px, while `t` < total, a compact strip under the wheel shows the latest landed point (`Sun 12°24' ♊ … calculating`).

- [ ] **Step 1: Write failing tests:** 17 rows for a full chart and 13 for time-unknown; row 0 has one `diagonal` cell; the cell for Sun–Moon in a synthetic chart with a 0.4° trine is `tight`; a 7° square is `wide`; `rowPhase(0,false,0) === 'waiting'`, `rowPhase(0,false,1600) === 'live'`, `rowPhase(0,false,Infinity) === 'done'`.
- [ ] **Step 2: Run** `npx vitest run src/lib/table`. Expected: FAIL.
- [ ] **Step 3: Implement** `tableModel.ts`, then the two components.
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit** `feat: add chart data table with aspect staircase`.

### Task 12: Main page

**Files:**
- Create: `src/lib/form/BirthForm.svelte`, `src/lib/form/PlaceSearch.svelte`, `src/lib/result/ResultPanel.svelte`, `src/lib/result/DeepReadingModal.svelte`, `src/lib/ui/Footer.svelte`, `src/lib/ui/clipboard.ts`, `src/lib/ui/download.ts`
- Modify: `src/routes/+page.svelte`, `src/routes/+layout.svelte`

**Interfaces:**
- Consumes: everything above.

Behaviour, following the mockup and spec sections 5, 7, 9, 11:
- **Form:** Date, Time, the "I don't know the birth time" checkbox, Place (autocomplete via `loadPlaces` on first focus, "Enter coordinates" fallback with lat, lon and IANA zone select), Settings disclosure (zodiac, house system, node).
- **Before Cast:** show the resolved offset line, e.g. `UTC+04:00 · Europe/Moscow · DST · edit`; edit sets `offsetOverrideMinutes`. Show the pre-1970 banner, the LMT note, the "limited testing" note. Overlap → two buttons with both offsets; gap → message with the suggested time; out of range → refusal.
- **Loading:** `initEphemeris()` starts on page load, while the idle wheel spins.
- **Cast:** build the chart, set `t` from `requestAnimationFrame`, `track('cast', { zodiac, houseSystem })`, run `crossCheck` lazily; on failure show the cross-check failure copy and `track('calc_mismatch')`. `prefers-reduced-motion` or a wheel click sets `t = Infinity`.
- **Notes on the result:** when `houseSystemUsed` differs from the chosen system, show "Placidus isn't defined this far from the equator, so Porphyry houses are shown." When `moonUncertain`, show "Birth time unknown: the Moon may be off by up to 7°, and houses and the Ascendant are hidden."
- **Result panel (replaces the form):** Big Three (Rising omitted when time is unknown), `chartSummary`, topic select, "Copy for ChatGPT" (`copy_ai` with `{ topic }`), "Download" (`.txt`, `download_txt`), "Share link" (warning dialog, then copy URL with `#` + `encodeShare`, `share_link`), "Deep reading, year ahead, compatibility — $3" (opens the modal, `click_deep_reading`), "Edit details" back to the form. No tip link in this launch.
- **Opening a URL with a valid fragment:** decode, fill the form, cast immediately, `track('open_shared')`. Invalid fragment → normal empty form.
- **Footer:** exact copy from Global Constraints.

- [ ] **Step 1: Implement** the components and page.
- [ ] **Step 2: Run** `npm run check && npm test && npm run build`. Expected: no type errors, all tests PASS, build succeeds.
- [ ] **Step 3: Browser check** with `npm run preview` at 1440×900 and 375×812, both themes. Confirm each of these:
  - the WASM and its data files load from the static build (no 404s, no console errors);
  - the place file is fetched only after focusing Place;
  - casting `Moscow 1987-07-14 15:20` shows `UTC+04:00`;
  - the animation plays and the click-to-skip works;
  - `Copy for ChatGPT` puts the expected text on the clipboard;
  - the `.txt` file downloads;
  - a share link opens the same chart in a new tab;
  - a mangled `#` opens the empty form;
  - with reduced motion, there is no animation;
  - the Network tab shows no request carrying birth data.
- [ ] **Step 4: Commit** `feat: assemble main page with form, results and sharing`.

### Task 13: Reference-chart handoff, deploy to Vercel

**Files:**
- Create: `tests/reference/charts.json` (`[]`), `tests/reference/reference.test.ts`, `docs/reference-charts-to-collect.md`, `docs/known-timezone-differences.md`, `vercel.json`
- Modify: `README.md` (how to run, test, build places, deploy; live URL)

**Interfaces:**
- Consumes: Task 3 `buildChart`.
- Reference entry format: `{ label: string; jdUT: number; lat: number; lon: number; houseSystem: HouseSystem; expected: Partial<Record<BodyId, string>> /* "12°24' Gemini" as shown on Astro.com */ }`

- [ ] **Step 1: Reference harness.** `reference.test.ts` iterates `charts.json` and asserts each expected position matches `formatDegMin` + sign name, allowing ±1 arcminute; with an empty file the suite reports "0 reference charts" and passes. `docs/reference-charts-to-collect.md` lists 12 public figures with Rodden rating AA. Pick them so the hard cases in spec section 10 are covered: USSR before and after 1981, USA before 1967, a birth in a DST transition hour, southern hemisphere, above the Arctic Circle, a renamed city. The doc gives step-by-step instructions for the owner to read the Astro.com values with Placidus, true node and mean Lilith, and to enter them in the template. `known-timezone-differences.md` holds an empty table: city, date, our offset, Astro.com offset.
- [ ] **Step 2: Run** `npm test`. Expected: PASS.
- [ ] **Step 3: Deploy.**
  1. Run `vercel whoami`; if not logged in, stop and ask the owner to run `vercel login` themselves.
  2. Ask the owner which Vercel plan the account is on. If it is Pro, keep `@vercel/analytics` custom events and ask the owner to enable Web Analytics for the project. Otherwise, swap `analytics.ts` to Umami Cloud's free tier (cookieless) after the owner creates the site, and keep the same `track` signature.
  3. `vercel.json`: `{ "framework": null, "buildCommand": "npm run build", "outputDirectory": "build" }`.
  4. The Vercel project already exists: `project-webway` in team `sandroguras`, production URL https://project-webway.vercel.app (it currently serves the mockup). Run `vercel link --yes --project project-webway --scope sandroguras` in the repo root, then `vercel deploy --prod --scope sandroguras`; this replaces the mockup with the real site. Do not connect the Git integration unless the owner asks.
- [ ] **Step 4: Live check.** Open the production URL; repeat the Task 12 browser check list on it; confirm a `cast` event appears in analytics.
- [ ] **Step 5: Commit, then merge on the owner's go-ahead.** Commit `chore: add reference chart harness and deploy config`, push `first-launch`, and with the owner's go-ahead merge into `main`.

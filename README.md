# NatalView

A free natal chart site: enter a birth date, time and place, get an accurate chart in seconds, then get a free reading written right on the page, download the chart for your own AI, or compare it with someone else's.

Live at https://natalview.com, in 13 languages.

## Principles

- **Free, no signup, no ads.**
- **Private.** The chart is calculated in the browser. The birth date, time, place and name never leave it. A reading sends only the computed chart (planet positions, houses, aspects), and NatalView does not store it. DeepSeek may process requests in China. A Vedic reading also sends the rulers of the current period and the rounded time left in it, never a date. A question sends the visitor's own words with the chart, and NatalView does not store it either.
- **Calculation checks.** Tests compare positions with JPL Horizons, Astronomy Engine and Astro.com charts. The AI writes from calculated positions.
- **Open source.** AGPL-3.0.

## Calculation engines

NatalView runs on **Sizuste** in the browser, chart API and Time Explorer. A fresh install and build require no Swiss Ephemeris package, WASM or data files.

NatalView uses [Sizuste 0.31.0](https://github.com/sandroguras/sizuste-ephemeris/tree/99690e3dfa872944026ebd8e9aaf42dca3b61e8b) for clock data and for topocentric positions in Time Explorer’s rise, set and transit searches. Phase 22 exposes `engine.skyEvents.timedGauquelinUT(jd, id, site, method)` and `await engine.localOccultationUT(seed, site, target)` with compact Explorer states. Use planet IDs 2–9 or catalog keys such as `alVir` for Spica. Only stellar targets request the optional star tables. Phase 21 adds `await engine.localLunarEclipseUT(seed, site)` for local lunar contacts and visibility (573 kB plus orientation on demand). Pass `{ mass: 'horizons' }` as the third orbital argument for JPL-compatible masses. Phase 20 adds two on-demand Explorer APIs. Use `await engine.localSolarUT(seed, site)` for precise solar contacts (572 kB plus orientation) or `await engine.orbitalElementsTT(t, id)` for fixed-frame elements (3.58 MB). Both load only on request. Phase 19 supplies geometric Gauquelin sectors and planetary brightness for Explorer (the extended model remains available outside the precision interval). Call `engine.skyEvents.localEclipseUT(seed, site)` for smooth-limb local contacts near a conjunction. The precision API exposes Carter and Pullen houses. Pass the stellar mode name to `await engine.sidereal(mode)` to load the catalog for Revati, Pushya, Aldebaran or Chitra. Phase 18 powers Explorer’s horizon projections and their inverse. The engine exposes solar and lunar longitude crossings, lunar node and apsis searches and disk geometry via `engine.skyEvents` with Explorer states. Solar time conversions are available through `await engine.sidereal()`. NatalView retains its separate compact data loader. Phase 17 supplies the Lahiri and Fagan-Bradley offsets for Jyotish panes in 1900–2100 (with a short guard at each boundary). The 881,172-byte orientation table loads on demand. Raman, other dates and failed loads retain the compact model. Use `await engine.sidereal()` for the precision house, sidereal and panchanga APIs with Explorer states. Pass `true-chitra` to the loader to prepare Spica too. Opening Fixed stars in Time Explorer loads the Phase 16 catalog and stellar frame (4.80 MB raw) on demand. The compact catalog stays available offline. The engine also exposes asynchronous `asteroidTT(t, number)` and `starOccultations(designation, start, end)` in TT. An asteroid request loads only its own table. All optional URLs are content hashes, independent of chart data. Phase 15 powers Jupiter–Saturn meetings in Explorer for searches within 1900–2100. Its `planetaryEvents` interface also supports conjunctions, lunar occultations and geocentric planetary overlaps using the compact Explorer states. Wider meeting windows retain the extended solver. The chart and Explorer use Phase 14 global eclipse maxima from 1900 through 2100. Run `node scripts/phase14/generate.mjs --write` to rebuild the offline index with the original NASA catalog outside that interval. Local contacts use Explorer’s existing geometry. CI checks the index and the library’s 3,660 station records against the same release. The app adds local JPL tables, interpolation, houses and Astronomy Engine calculations. The [standalone library](https://github.com/sandroguras/sizuste-ephemeris#benchmarks) has its own date range and performance measurements.

- Call `initCharts(...forms)` before casting. Ordinary birth charts share one fixed 1,333,516-byte table. Chart links start fetching it while the page loads. The URL contains no chart inputs.
- Call `initEphemeris()` for maps and unrestricted work. A second 924,102-byte file adds latitude corrections and later periods. Together the files support 1800–2399. The birth form still accepts dates from 1900 through today. Use `preparePositionsFor(from, to)` before long return searches.
- Each file is checked against its SHA-256 digest. Failed loads can be retried. The API reads the same tables from the server build. Time Explorer embeds both files and a [HYG 4.1](https://github.com/astronexus/HYG-Database) extract by David Nash under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

### Phase 12 benchmarks

| Median or transfer size | Sizuste | Swiss only | Previous hybrid |
| --- | ---: | ---: | ---: |
| Open a chart link | 139.7 ms | 156.0 ms | 168.7 ms |
| Page transfer, Brotli quality 6 | 1,807,242 B | 2,654,263 B | 1,907,613 B |
| Cold initialization | 17.05 ms | 38.75 ms | — |
| Through first complete chart | 27.05 ms | 40.75 ms | — |
| 500 warm complete charts | 31.25 ms | 48.95 ms | — |
| 500 warm standard charts | 13.30 ms | 33.25 ms | — |
| Chart engine and common data, Brotli | 1,324,178 B | 2,088,850 B | — |

Chrome 159 on one Mac, localhost, fresh pages and browser cache disabled. The page test measures time to chart controls. Engine timings include each loader’s startup strategy and exclude the page UI. Extended data, maps and Explorer have separate costs. Mobile devices and slower connections may produce different rankings.

Phase 12 replaces the station records in the common table. Median longitude disagreement with JPL Horizons was **0.00316″** versus **0.42488″** for Swiss over 9,030 held-out positions. Median map separation was **0.03268″** versus **0.20977″** over 1,920 samples. The source and the reference both use Horizons. These comparisons measure agreement with JPL. They do not establish absolute accuracy for every calculation.

**Time Explorer** passed all 1,485 checks. The lunar distance, eclipse and Sirius fixtures kept their original limits. Two catalogue checks now verify HYG membership and placement, and solar crossings use JPL DE440s. The standalone Explorer reached readiness in 302.90 ms versus 430.20 ms and transferred 5,631,980 versus 5,633,407 bytes with Brotli.

**Station timing** now leads on the original 64 events (7.74 s versus 8.73 s median absolute error) and the denser 192-event fit (1.99 s versus 18.16 s). On 256 additional stations sampled around fixed hourly midpoints, the dense median was 2.59 s versus 22.74 s. The original result is sensitive to rounding. See the [Phase 12 measurements, limits and reproduction steps](scripts/phase12/README.md).

## What the site does

**The chart**
- Astrolabe-style wheel that builds itself in a short animation, light and dark theme. On phones the empty form's wheel is smaller, so the form starts on the first screen; the cast chart grows it to full size.
- Full data table: planets, Node, Lilith, Chiron, Fortune, Vertex, ASC and MC, houses, retrograde marks, aspects with orbs (applying or separating), elements and modes. Tap a planet for what its sign and house mean, or an aspect for what the two planets mean together.
- Settings: tropical or sidereal (Lahiri) zodiac, seven house systems, mean or true node.
- Advanced settings for Natal and Match: turn each of the five major aspects on or off, set its orb from 0° (exact only) to 15° in half-degree steps or keep the automatic limits, and optionally add Ceres, Pallas, Juno and Vesta. Both people use the first chart’s settings. Choices are remembered in this browser. Reset restores the defaults.
- Unknown birth time: the chart is still cast, without houses and Ascendant.
- Births from 1800 to 2399, with historical time zones, daylight-saving gaps and overlaps.
- Places from GeoNames (towns of 1,000+ people, with former names), or coordinates by hand.

**Your sky (transits)**
- "With today's sky" under the wheel adds the planets of a chosen day as a gold outer ring. The plain birth chart stays the default, and pictures and links always show it.
- A date slider (one day at a time, Play, Today) moves the sky from a year back to two years ahead.
- "Your sky" lists the strongest slow transits of that day (Jupiter to Pluto on your Sun to Saturn, Ascendant and Midheaven) with when they start, peak and end, plus where the Moon is; a timeline shows the next 12 months. Tap one to see it drawn on the wheel.
- A reading of your sky on the chosen day. It sends the chart and that day's planets and transits, never a date.
- Sidereal charts compare sidereal with sidereal. Without a birth time the Moon, the angles and houses are left out.

**The Vedic chart**
- A Jyotish chart at `/vedic`: the square chart in North or South Indian style, sidereal (Lahiri) with whole-sign houses, nakshatras and padas, the navamsa (D9), and sign aspects.
- The Vimshottari periods: the period running now and the timeline of all nine, and a Jyotish reading with a focus on personality, love and relationships, or work and purpose.

**The world map (astrocartography)**
- At `/astrocartography` (the Map pill over every form): where each of the ten planets was rising, setting, overhead (MC) or underfoot (IC) at the birth minute, as 40 lines (`src/lib/astro/lines.ts`, checked against Astronomy Engine to about 1 km). Needs a birth time: 4 minutes move the lines about 100 km.
- Places first: pick what they're for (best overall, love, career, home, luck, creativity) and the countries are ranked by their best city, each city scored by how near it lies to that theme's lines (`src/lib/map/places.ts`, 1,600 cities of 300,000 people or more). The map draws only those lines, traced by a laser like the wheel's aspects while the table's rows land, and lights the fitting countries and cities.
- Picking a city flies into it, lights its built-up area, re-draws its lines with a dotted line and the distance to each, and says why, with what each line brings (`src/lib/content/astro/<lang>.json`) and any hard line near it. Globe or flat map.
- "Get my city reading": The regional provider writes what the city may bring, tied to the reader's own chart (one person's map).
- The map is MapLibre on a basemap that ships with the site (`static/data/map/basemap.pmtiles`, Natural Earth), never a map service (`src/lib/map/engine.ts`).
- Check a city: the lines within 700 km with distance and side (strong under 300 km), and the Rising and Midheaven there. Cities checked or picked are never sent anywhere, analytics included.
- A link carries the birth after the `#` like the other pages.

**Reading**
- "Get my reading" writes a free reading on the page with Claude or DeepSeek Flash, in the page's language. On Chinese pages, readers can select Simplified Chinese, Traditional Chinese or Cantonese. Automatic mode uses Simplified Chinese for charts and follows the language of a question when recognized. The server checks Chinese readings against the chart before display and retries invalid output once. Other languages stream as they are written.
- Pick a focus: personality, love and relationships, work and purpose, or the year ahead.
- NatalView doesn't save the reading: copy it or save it as a `.txt` before leaving the page.
- Limited to a few readings per visitor in a short time, so the free tier stays free.

**Ask your chart**
- "Ask your chart a question" on the result panel opens a field for one question in the visitor's own words (up to 300 characters), with three example questions under it that fill the field when tapped (counted as `question_example`). The answer is written on the page from the chart, as one section with the placements it rests on and a short "In short" line, in the page's language. On a saved person's chart the question is about them, by name, as their readings are.
- 3 free questions in 24 hours, each coming back 24 hours after its answer, as in the Telegram bot. Only a written answer counts. The count lives in this browser as the answers' times (`src/lib/question/limit.ts`), never the questions; the firewall's limit on the reading endpoint is what holds against abuse, and questions share it with readings.
- When they are used up, the view points to the Telegram bot, where 3 more are free and further ones cost Stars.
- The question is the one free text the endpoint takes (`mode: 'question'` in `src/lib/server/reading/validate.ts`); its prompt is `questionPrompt.ts`.

**For your own AI**
- Download "Text for AI": a `.txt` with the full chart and a ready-made prompt for ChatGPT, Claude or any other chat. The prompt follows the page's language; the chart data stays in English. It never holds the birth date, time or place, in the text or the file name: the AI needs only the positions, and the builders are not given the rest (`BirthTimeOnly` in `src/lib/export/aiText.ts`).

**My people**
- "Save to My people" on a chart keeps it in this browser only (localStorage), with a name and "This is me". A People button in the header lists everyone: open a chart, rename, mark yourself, forget one or all.
- Saved people are one tap away in Match, on the home form and over a chart. A saved person's chart says whose reading it is ("Get Tanya's reading").
- Readings use the saved names: a pair reading says "Taurus (You)" and "Gemini (Tanya)", and a saved person's own chart reads about them by name. The names never leave the browser: the AI writes ⟦A:Taurus⟧-style marks and the page puts the names in (`src/lib/reading/marks.ts`).

**Compatibility**
- Add a second person to see both wheels, the aspects between the two charts, a short summary and both people's tables.
- The summary counts the aspects and lists the three closest for the chosen focus, each with a line on what it means between two people (`src/lib/content/synastry/<lang>.json`: 85 pairs of bodies, a line each for joined, flowing and pulling). The lines never name or address the people, since the two may be anyone.
- A compatibility reading with its own focus: love and romance, friendship, or working together.
- Its own address, `/compatibility/` (and `/ru/compatibility/` …), so search can find it. Old `/#compatibility` links still open it.

**Sharing**
- A link opens the same chart or pair. Birth data sits after the `#`, so it never reaches the server or analytics.
- The address holds a pair's link while it is on screen, the visitor's own pair included. The tab remembers the pairs made in it (`src/lib/share/ownPairs.ts`, session storage, gone with the tab), so after a reload, a language switch or Back they open as the visitor's own. Any other pair link opens as shared and is counted (`open_shared_pair`).
- A chart from a link keeps the reader's place after a reload or Back: the tab remembers how tall the page was (`src/lib/ui/readingPlace.ts`, session storage, gone with the tab), and the next load starts that tall until the chart is in. The Map is not part of it: on phones it goes to the top with every chart it draws.
- Pictures: a tall PNG with the wheel and the table, a 4:5 picture for Instagram, and a tall sheet for a pair. Telegram and WhatsApp get a pair as four pages, since they shrink tall pictures.
- On phones the system share menu opens; on a computer the picture is copied and the network's post page opens.
- Incognito: one tick in the Share and Download menus sends pictures without the link and without the birth date, time and place.

**Languages**

English, Russian, Ukrainian, Polish, Romanian, German, French, Italian, Spanish, Portuguese, Turkish, Chinese and Japanese. Each has its own address (`/ru/`, `/ja/` and so on). The translations have not yet been checked by native speakers.

**Search**

Every page names its other language versions (hreflang). `/sitemap.xml` is a plain list of every page in every language, without synthetic modification dates, and `/robots.txt` points to it. The four tool pages end with "Questions people ask", given to search engines as FAQ markup too, and with links to the three other tools (`src/lib/form/ToolLinks.svelte`), which take the chart on screen along as the switch over the form does. Titles and intro lines use the words people search for in each language ("birth chart calculator", "натальная карта онлайн"), not a literal translation; `head.test.ts` keeps titles and descriptions short enough for search results.

**Guides**

The blog index and Advanced settings article use the same language prefixes and trailing slashes as the tools. English uses `/blog/` and `/blog/birth-chart-aspects-orbs-and-asteroids/`. Russian uses `/ru/blog/` and `/ru/blog/birth-chart-aspects-orbs-and-asteroids/`. Each translation has a canonical URL, language links and a sitemap entry. Each blog index uses its own localized `guides-<locale>.jpg` card, separate from the article cards. Vercel redirects the former `advanced-settings` URLs, including language suffixes, directly to the matching article with HTTP 308. The older `/guides/` URLs redirect directly to the canonical blog pages. The blog does not redirect by browser language. The ChatGPT and Claude guide is available in all 13 languages. Its sample chart data stays in English to match the actual export. The example in the article is checked against the real file the site makes (`guides.test.ts`), so a change to the file's format means a change to the article.

### Open Graph and search

These are NatalView editorial limits for public sitemap pages. Count the complete localized value, including spaces and branding. Shorter copy is fine for compact languages.

| Field | Standard |
| --- | --- |
| HTML title | At most 60 characters including the NatalView suffix. Keep the visible heading independent. |
| Search description | Up to 160 characters. Describe the content accurately. |
| `og:title` | Up to 60 characters. Use a short localized headline. |
| `og:description` | Up to 125 characters. Write a complete thought that works on its own. |
| `og:image` | Absolute HTTPS URL to a 1200 × 630 JPEG. Include dimensions and descriptive localized alt text. |
| Identity | Use NatalView, the correct locale and page type, and the same canonical URL in the sitemap, HTML, Open Graph, sharing links and article structured data. |

Use `GuideHead` for blog pages. Keep the X large card fields in sync with Open Graph. For the blog index and translated articles, provide a card in each language, matching language links and an English x-default. Use the site wordmark, readable type and generous margins. Check spelling, special characters, line breaks and cropping at phone size. Calls to action are optional. Use fictional chart data only.

Run `npm run verify`, then `npm run build` and `python3 scripts/check-open-graph.py`. CI checks the rendered HTML for every sitemap entry, including tag lengths, canonical URLs, image references and declared dimensions. Review the actual images separately. After deployment, check public URLs and share previews, including the longest translation.

**Support**
- "Buy me a coffee" at the end of each reading, in the footer and in the Deep reading dialog: [buymeacoffee.com/sandroguras](https://buymeacoffee.com/sandroguras).
- The Telegram bot (readings for Stars) on all three result panels, beside Download and Share: the chart's and the Vedic chart's ("Your chart in Telegram") and the pair's, which names the bot's compatibility reading. Also where the free questions run out, and in the footer. Each is counted as `click_bot` with its place: `result`, `vedic`, `pair`, `question`, `footer`.

**Not yet**
- The "Deep reading, year ahead" button ($3) only measures interest: nothing is charged.

## Privacy rules for this repository

- No real birth data anywhere in the repository, including tests and fixtures.
- Names never go to the server: reading requests carry only `marks: true`, and the server makes stand-in names from Sun signs. A question is the visitor's own text: the view says what is sent and asks them to leave out what they wouldn't send. It is never logged.
- A city reading (on the map) sends the computed chart, the city's name and country and the reader's lines near it (`src/lib/server/reading/cityPrompt.ts`): never the birth date, time or place, nor a name.
- Analytics (Vercel Web Analytics) gets event names, settings and the page language only. `src/lib/analytics.ts` drops anything that looks like a date or time and cuts the `#` part off every URL.

## Develop

Requires Node 24 (see `.tool-versions`).

```bash
npm ci
npm run dev        # http://localhost:5173
npm test           # unit tests, including checks against JPL Horizons, Astronomy Engine and Astro.com
npm run check      # type check
npm run lint       # ESLint and Stylelint across the project
npm run format     # format changed JS, TS, Svelte and CSS files with Prettier
npm run verify     # lint, check formatting, type check and run tests
npm run build      # Vercel build: prerendered pages plus server functions
```

Website readings and questions use Claude (`ANTHROPIC_API_KEY`) in supported locations and DeepSeek Flash (`DEEPSEEK_API_KEY`) only in known unsupported locations. Configure both keys on Vercel (Preview and Production). Missing credentials and outages never switch providers. Local development without either key uses canned samples. Set `READING_OFF=1` to stop new readings.

The website follows [Anthropic's supported locations](https://www.anthropic.com/legal/supported-regions) to choose the provider. Review `src/lib/server/reading/regions.ts` when this list changes. The uncached `/api/reading-access` response selects the localized disclosure. Each POST must echo that provider in `x-reading-provider`. A mismatch requires a fresh disclosure and manual retry. The POST rechecks Vercel IP geolocation before reading the request. Missing or unknown locations, including unknown Ukrainian regions, fail closed. IP location is approximate. Language and chart birthplaces are irrelevant. Independent hosts need a trusted equivalent before enabling live calls.

The separately authenticated Telegram integration at `/api/chart-reading` uses `ANTHROPIC_API_KEY`. Its server IP cannot identify a Telegram user's location.

- `npm run build:places` rebuilds the city data in `static/data/places/` from GeoNames (downloads about 220 MB into `.cache/`). The result is committed. `npm run check:places` checks its size.
- `scripts/fetch-horizons.mjs` refreshes the JPL Horizons test fixtures in `tests/fixtures/`.
- Reference charts from Astro.com are in `tests/reference/`.
- The astrocartography map's data in `static/data/map/` is built by scripts and committed: `node scripts/build-map-cities.mjs` (the cities it ranks, from the places data), `python3 scripts/build-map-outlines.py` (each city's outline, from Natural Earth's urban areas; needs numpy, pillow, scipy, scikit-image), `python3 scripts/build-map-names.py` (localized labels and search aliases, from the GeoNames cache and Natural Earth, matched by Wikidata ID or same-country name and location) and `bash scripts/build-basemap.sh` (the basemap, one PMTiles file from Natural Earth, built with tippecanoe and read with range requests: no map service is asked for anything).

Where things live in `src/lib/`:

| Folder | What |
|---|---|
| `astro/` | Chart calculations with Sizuste |
| `time/`, `places/` | Time zones and the city search |
| `form/` | Birth data form and settings |
| `wheel/`, `sky/` | The wheel and the background sky |
| `table/` | Chart and pair data tables |
| `map/` | The astrocartography map: places ranked by theme, the MapLibre engine, the city check and map links |
| `result/` | The result page: actions, reading button and view, pair view |
| `reading/` | What a reading sends (computed chart only) and the client that streams it |
| `server/reading/` | Website reading access policy, prompts, Claude and DeepSeek streams and output checks |
| `export/`, `share/` | Pictures, text for AI, links and sharing |
| `content/` | Short meanings of placements (`texts/`), houses and aspects (`meanings/`), and the pair summary |
| `i18n/` | Languages: `messages/<lang>.ts`, `content/texts/<lang>.json` and `content/meanings/<lang>.json` |

## Code and design rules

Read [AGENTS.md](AGENTS.md) for the shared contributor and AI instructions. All agents use the [collaboration guide](docs/agent-collaboration.md) to coordinate tasks, reviews and handoffs.
ESLint checks code and Svelte components. Stylelint checks CSS and component styles, including oversized pill corners.
Prettier checks the full contents of changed source files so unrelated legacy files stay untouched.

Run `npm run format` before `npm run verify`. Formatting includes staged, unstaged and untracked source files
relative to the branch point with `origin/main`. Set `FORMAT_BASE` to a Git commit to choose another base.
Formatting writes to the working tree. Review changes before staging. Use `npm run format:check` for a read-only check.

## Workflow and deploy

- Every change goes on its own branch with a pull request into `main`.
- Deploys are Vercel's own: the `project-webway` project is connected to this repository. Every pushed branch gets a preview link (Vercel posts it on the pull request), and every push to `main` goes live on natalview.com. Nothing to run by hand.
- GitHub Actions runs linting, formatting checks, type checks and tests (`.github/workflows/test.yml`), on pull requests and on `main`.
- Vercel deploys a commit only when its author email belongs to the GitHub account linked to the Vercel login (`sandroguras`).

## Docs

- `docs/superpowers/specs/`: designs of each feature (first launch, languages, share pictures, compatibility, home tabs, on-site reading).
- `docs/superpowers/plans/`: the implementation plans that went with them.
- `docs/backlog.md`: noted and postponed items (in Russian).
- `docs/known-timezone-differences.md`: where our time zones differ from Astro.com and why.

## License

[GNU Affero General Public License v3.0](LICENSE).

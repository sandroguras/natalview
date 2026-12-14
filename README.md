# NatalView

A free natal chart site: enter a birth date, time and place, get an accurate chart in seconds, then get a free reading written right on the page, download the chart for your own AI, or compare it with someone else's.

Live at https://natalview.com, in 13 languages.

## Principles

- **Free, no signup, no ads.**
- **Private.** The chart is calculated in the browser. The birth date, time, place and name never leave it. A reading sends only the computed chart (planet positions, houses, aspects), and nothing is stored. A Vedic reading also sends the rulers of the current period and the rounded time left in it, never a date. A question sends the visitor's own words with the chart, and is not stored either.
- **Accurate.** Swiss Ephemeris, checked in the tests against NASA JPL Horizons, Astronomy Engine and Astro.com charts. AI chats often guess a Moon or Ascendant; here the AI only ever writes from exact positions.
- **Open source.** AGPL-3.0, as Swiss Ephemeris requires.

## What the site does

**The chart**
- Astrolabe-style wheel that builds itself in a short animation, light and dark theme. On phones the empty form's wheel is smaller, so the form starts on the first screen; the cast chart grows it to full size.
- Full data table: planets, Node, Lilith, Chiron, Fortune, Vertex, ASC and MC, houses, retrograde marks, aspects with orbs (applying or separating), elements and modes. Tap a planet for what its sign and house mean, or an aspect for what the two planets mean together.
- Settings: tropical or sidereal (Lahiri) zodiac, seven house systems, mean or true node.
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
- "Get my city reading": Claude writes what the city may bring, tied to the reader's own chart (one person's map).
- The map is MapLibre on a basemap that ships with the site (`static/data/map/basemap.pmtiles`, Natural Earth), never a map service (`src/lib/map/engine.ts`).
- Check a city: the lines within 700 km with distance and side (strong under 300 km), and the Rising and Midheaven there. Cities checked or picked are never sent anywhere, analytics included.
- A link carries the birth after the `#` like the other pages.

**Reading**
- "Get my reading" writes a free reading on the page with Anthropic's Claude (Haiku), in the page's language, streamed as it's written.
- Pick a focus: personality, love and relationships, work and purpose, or the year ahead.
- The reading isn't saved anywhere: copy it or save it as a `.txt` before leaving the page.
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

Every page names its other language versions (hreflang). `/sitemap.xml` is a plain list of every page in every language, each with the day of the last deploy as its date, and `/robots.txt` points to it. The four tool pages end with "Questions people ask", given to search engines as FAQ markup too, and with links to the three other tools (`src/lib/form/ToolLinks.svelte`), which take the chart on screen along as the switch over the form does. Titles and intro lines use the words people search for in each language ("birth chart calculator", "натальная карта онлайн"), not a literal translation; `head.test.ts` keeps titles and descriptions short enough for search results.

**Blog**

Articles for narrower searches, in English only, at `/blog/…/`. "Blog" in the header and the footer, in all 13 languages, leads to the list at `/blog/`. On the blog itself the header says "Astrology" instead and leads back to the charts. The header has no room for it on phones up to 352 px wide with the People button, and the bot's pages have a header of their own: there only the footer has the link. The blog's links to the tools lead back to the language the visitor came from (`src/lib/i18n/cameFrom.ts`). Articles are not among the pages with language versions (`SITE_PAGES`): no hreflang, no redirect by browser language. Until 14 December 2026 the blog was at `/guides/`: the two addresses it had there forward to the new ones.

- **The list** has one article on top, with its picture, then the tags and the other articles as titles. The one on top is the article marked `pinned`, or the newest when none is. With a single article there is no list and there are no tags to pick. The tags at the end of each article lead to the list. A tag is part of the address (`/blog/#vedic`). On phones the tags are one line that scrolls sideways.
- **Within the blog** a link changes only the text on the plate, with no page load; an article's code is fetched once its link is in view. Links between the blog and the tools load the page, fetched ahead where the browser can: that is what sets the page's language. In an article such a link is `<a {...toolLink('vedic')}>` (`src/lib/blog/toolLink.ts`).
- **Two kinds of article** share the list, the tags, the pin, the layout (`ArticleFrame`) and the sitemap. One kind is a page in the code. The other is sent by an external publisher through the blog API and appears without a commit or a deploy.
- **A new article in the code** is a page in `src/routes/blog/<name>/`, its text inside `ArticleFrame` (title, picture, search data and the way back), and an entry in `ARTICLES` in `src/lib/content/blog.ts`, newest first, with its day, tags and reading time. The list, the sitemap and the tests take it from there.
- **The picture** is the owner's own, never drawn by the site: a 3:2 JPEG in `static/blog/`, named in the entry as `picture`. It also goes with the link when someone shares the article. Without one, the page has only text and the link shows the site's picture.
- `/dev/blog/` (in development only) shows the list with made-up articles: `?pinned` pins one, `?picture` adds a picture.

**Blog API**

`/api/blog/articles` creates, pictures, publishes, corrects and takes down articles. [docs/blog-api.md](docs/blog-api.md) describes each call with an example. The code is in `src/lib/server/blog/`.

- **Where articles live:** a private Vercel Blob store, as one JSON file per article with its text in Markdown, and the pictures beside it. The live site and previews have separate folders in it.
- **The text** is Markdown with a fixed set of elements. The server turns it into a checked tree (`markdown.ts`) and `ArticleBody` draws that, so an article can never put HTML on the page.
- **How it goes live:** `/blog/`, `/blog/<name>/` and `/sitemap.xml` are saved pages on Vercel (ISR). A change asks Vercel to make them again (`refresh.ts`), and once an hour a visit does too.
- **When the store is down,** the saved pages stay. Each build also takes a copy of the published articles and their pictures along (`scripts/blog-snapshot.mjs`), for pages that are not saved yet. These go out as a 503, so that Vercel doesn't save them. A build that can't read the store fails, and the live site stays as it is.
- **The slash:** Vercel asks for a saved page without the slash at the end of its address. So these routes have `trailingSlash = 'ignore'`, `vercel.json` adds the slash, and the pages name their files from the root (`paths.relative` in `svelte.config.js`).

`ToolLinks` links to the first article, how to give a birth chart to ChatGPT or Claude, on the English pages. Its example is checked against the real file the site makes (`blog.test.ts`), so a change to the file's format means a change to the article.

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
npm install
npm run dev        # http://localhost:5173
npm test           # unit tests, including checks against JPL Horizons, Astronomy Engine and Astro.com
npm run check      # type check
npm run lint       # ESLint and Stylelint across the project
npm run format     # format changed JS, TS, Svelte and CSS files with Prettier
npm run verify     # lint, check formatting, type check and run tests
npm run build      # Vercel build: prerendered pages plus one function for readings
```

Readings need `ANTHROPIC_API_KEY` in the environment (`.env` locally, project settings on Vercel). Without a key, `npm run dev` plays a canned sample reading instead, so the reading view can still be worked on. `READING_OFF=1` turns readings off and shows "Readings are resting right now".

The blog API needs `BLOG_API_KEY` and a Blob store connected to the project (Vercel adds the store's own settings). The pages learn the key when the site is built, so a new key needs a new deploy. Without a store the blog has only the articles in the code. To work on it here, set `BLOG_API_KEY` to anything and `BLOG_STORE_DIR` to a folder such as `.blog-store`, which then is the store. To check it on a real deployment, run `node scripts/blog-check.mjs <address>`: it asks for the key, sends a made-up article, publishes, corrects and takes it down, and looks at the pages after each step. For a preview, switch on Protection Bypass for Automation in the project's Deployment Protection first and redeploy: without it the site can't refresh its own saved pages behind Vercel's login.

- `npm run build:places` rebuilds the city data in `static/data/places/` from GeoNames (downloads about 220 MB into `.cache/`). The result is committed. `npm run check:places` checks its size.
- `scripts/fetch-horizons.mjs` refreshes the JPL Horizons test fixtures in `tests/fixtures/`.
- Reference charts from Astro.com are in `tests/reference/`.
- The astrocartography map's data in `static/data/map/` is built by scripts and committed: `node scripts/build-map-cities.mjs` (the cities it ranks, from the places data), `python3 scripts/build-map-outlines.py` (each city's outline, from Natural Earth's urban areas; needs numpy, pillow, scipy, scikit-image), `python3 scripts/build-map-names.py` (the cities' names in each language, from Natural Earth's places) and `bash scripts/build-basemap.sh` (the basemap, one PMTiles file from Natural Earth, built with tippecanoe and read with range requests: no map service is asked for anything).

Where things live in `src/lib/`:

| Folder | What |
|---|---|
| `astro/` | Chart calculation on top of Swiss Ephemeris |
| `time/`, `places/` | Time zones and the city search |
| `form/` | Birth data form and settings |
| `wheel/`, `sky/` | The wheel and the background sky |
| `table/` | Chart and pair data tables |
| `map/` | The astrocartography map: places ranked by theme, the MapLibre engine, the city check and map links |
| `result/` | The result page: actions, reading button and view, pair view |
| `reading/` | What a reading sends (computed chart only) and the client that streams it |
| `server/reading/` | The one server route (`src/routes/api/reading/`): prompt, Claude call, checks on the output |
| `export/`, `share/` | Pictures, text for AI, links and sharing |
| `blog/` | The blog's list, the frame around each article, and the text of those from the blog API |
| `server/blog/` | The blog API: checks, Markdown, the store, the calls and the refresh of the pages |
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

- `docs/blog-api.md`: the blog API's calls, for whoever uses them.
- `docs/superpowers/specs/`: designs of each feature (first launch, languages, share pictures, compatibility, home tabs, on-site reading).
- `docs/superpowers/plans/`: the implementation plans that went with them.
- `docs/backlog.md`: noted and postponed items (in Russian).
- `docs/known-timezone-differences.md`: where our time zones differ from Astro.com and why.

## License

[GNU Affero General Public License v3.0](LICENSE).

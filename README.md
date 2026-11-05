# project-webway

A free natal chart site: enter a birth date, time and place, get an accurate chart in seconds, then read it on the site or hand it to your own AI.

> Status: first launch built. Live at https://project-webway.vercel.app.

## The idea

- **Free, no signup.** The chart is calculated in the browser. Birth data is not sent to or stored on a server.
- **Made for AI.** One click copies the chart plus a ready-made prompt for ChatGPT, Claude or any other chat. People already paste their charts into AI chats; we make that step instant.
- **Read it here, for $3.** For people who don't want to use their own AI: a deep reading made on the site, with the year ahead and compatibility. One-time payment, no subscription.
- **Tip jar.** For people who just want to support the project.
- **Share a link.** A friend opens your chart. Comparing two charts comes in the next round.

## Decisions so far

| Topic | Decision |
|---|---|
| Calculation engine | [Swiss Ephemeris](https://www.astro.com/swisseph/) (WebAssembly build in the browser) |
| License | AGPL-3.0, required by Swiss Ephemeris; the whole site is open source |
| First launch | No real payments yet: the $3 button only measures interest |
| Language | English first; the first audience comes from Reddit |
| Look | Astrolabe-style wheel with a light and a dark theme, chosen by the visitor |
| Chart data | Full chart as on Astro-Seek: positions, houses, retrograde marks, Node, Lilith, Chiron, Fortune, Vertex, ASC/MC, aspect grid with orbs and applying/separating, elements and modes |
| Privacy | No real birth data in this repository, including tests and fixtures |

## Mockup

[`mockups/natal-chart.html`](mockups/natal-chart.html) is a single self-contained HTML file. Open it in a browser and press **Cast my chart** to see the animation: the rings spin into place, the houses and planets appear, aspect lines are drawn, and the table below fills in as each planet lands.

All chart data in the mockup is made up. It contains no real calculation.

## Develop

Requires Node 24 (see `.tool-versions`).

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # unit tests, including checks against NASA JPL Horizons and Astronomy Engine
npm run check      # type check
npm run build      # static site in build/
```

- `npm run build:places` rebuilds the city data in `static/data/places/` from GeoNames (downloads about 220 MB into `.cache/`). The result is committed.
- `scripts/fetch-horizons.mjs` refreshes the JPL Horizons test fixtures.
- Reference charts from Astro.com go in `tests/reference/charts.json`; see `docs/reference-charts-to-collect.md`.

## Deploy

The site is a static build on Vercel (project `project-webway`, team `sandroguras`):

```bash
vercel deploy --prod --scope sandroguras
```

## License

[GNU Affero General Public License v3.0](LICENSE).

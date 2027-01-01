# Phase 8 · Swiss-free NatalView rehearsal

Keep the production fallback. The candidate improves JPL agreement for longitudes and map coordinates, starts faster and transfers fewer bytes in this experiment. Station timing depends on the sample. The standalone Explorer still lacks heliacal visibility and several other calculations need validation.

## Chart benchmark

Median milliseconds in Chrome 159 on one Mac. Each pair gives **Sizuste / Swiss**. See [raw timings and sizes](chrome.json).

| Synthetic epochs | Cold initialization | Through first full chart | 500 warm full charts | 500 warm standard charts |
| --- | ---: | ---: | ---: | ---: |
| 1900–2100 | 23.45 / 38.05 | 32.70 / 40.15 | 32.25 / 48.90 | 13.20 / 33.35 |
| Earlier and later through 2198 | 23.95 / 38.35 | 29.60 / 40.45 | 31.45 / 55.00 | 13.25 / 37.70 |
| 2199–2399 | 23.50 / 37.90 | 28.95 / 39.95 | 31.25 / 49.45 | 13.20 / 34.10 |

| Engine and data in bytes | Sizuste | Swiss |
| --- | ---: | ---: |
| Raw | 2,366,831 | 2,857,909 |
| Gzip | 2,105,446 | 2,216,364 |
| Brotli | 2,034,276 | 2,088,850 |

The [Phase 7 protocol](../phase7/README.md) uses ten alternating fresh-page trials per engine and profile on localhost with HTTP caching disabled. Sizuste fetches its data and module concurrently and checks SHA-256. Swiss uses the swisseph-wasm 0.1.0 loader. Initialization ends when the engine resolves. First chart includes lazy decoding and NatalView buildChart with 21 points, 12 cusps and aspects. Warm batches follow 100 warmups. These measurements exclude browser launch, app rendering and Explorer. Other networks and devices may change the ranking. Phase 7 took 28.65 ms through the modern first chart and 1,698,842 bytes Brotli. The new features narrow the size advantage to 2.6%.

## Accuracy

| Absolute error against JPL | Sizuste median | Swiss median | Sizuste p95 | Swiss p95 |
| --- | ---: | ---: | ---: | ---: |
| [Longitude](accuracy.json), 9,030 samples | 0.00316″ | 0.42488″ | 0.02222″ | 2.31054″ |
| [Equatorial separation](sky-results.json), 1,920 samples | 0.03268″ | 0.20977″ | 0.11339″ | 0.80401″ |
| Original 64 stations | 11.35 s | 8.73 s | 161 s | 1,842 s |
| Separate 128 stations | 8.40 s | 38.09 s | 181 s | 2,319 s |

[Horizons](https://ssd.jpl.nasa.gov/horizons/) supplies the grids and the off-grid references. These comparisons measure agreement with that source at equal terrestrial time. They cannot establish absolute accuracy or validate future civil times. Quantity 31 covers 15 bodies at 602 epochs over 1800–2399. Quantity 2 checks ten map bodies through 2198. Maximum errors fell to 0.804″ and 0.445″ respectively versus Swiss at 13.438″ and 3.482″. Phase 7 median map error was 1.397″.

The longitude decoder packs signed differences in groups of 16. The latitude model interpolates corrections to Astronomy Engine quantized at 0.05″. A cubic blend spans 30 days around each period boundary. Mars through Pluto change from centers to system barycenters at 2199 and some early padding uses barycenters. Blending smooths the transition while retaining that physical ambiguity.

The generator scans daily Mars–Pluto longitudes during 1900–2100 and stores 13 residuals around each of 2,142 reversals. It never reads the event fixtures. Both Phase 3 fixtures estimate station times near known Swiss events using quartics fitted to JPL samples spaced by 0.05 day. With 0.10-day spacing the [128-event fixture](heldout.json) gives medians of 10.39 s and 29.09 s. The fitted times shift by up to 278 s on slow bodies. Neither test counts missed or extra events.

## Migration gates

- The production suite remains separate. Injecting the replacement into Vitest yielded 2,947 passes, seven failures and 45 skips. Three tests exercise routing, one exercises Swiss retry and three pin Saturn returns to differing Swiss and Sizuste timestamps. Obtain independent event references before revising expectations.
- Claude contributed the observer calculations. The optional Explorer uses an independent [HYG 4.1](https://github.com/astronexus/HYG-Database) extract by David Nash under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Its 566 stars differ from the existing 520. Star parallax and apparent corrections, photometry, sidereal offsets and vector flags require further work. Heliacal visibility is unavailable.
- Swiss passed all 1,484 Explorer tests. The replacement passed 1,476. Failures cover two catalogue checks, London daylight and dawn, lunar phase geometry, eclipse contacts, solar barycentric crossings and Sirius visibility. Preserve these tests while checking the discrepancies against independent observations.
- [Offline Explorer](explorer-results.json) reached its ready signal in 274.15 ms versus 427.85 ms median across six alternating fresh pages per build with network blocked. The signal is the hidden loading notice. The event calendar requests only longitude and speed. The entire HTML file was 11,055,847 versus 11,609,737 bytes raw and 5,468,766 versus 5,633,666 bytes at Brotli quality 6. Feature coverage differs. These builds are separate from the chart benchmark.

## Reproduce

Use Node 24.18.0, npm ci, full Git history, Chrome, Python 3, curl and playwright-core as in Phase 7. Set PLAYWRIGHT_ROOT to its project directory. Network access is required to generate synthetic grids and the star catalogue. Generated assets stay in .cache. The measured sky8.bin was 2,210,560 bytes with SHA-256 3e561d4853c9b1f6c6f701d59f430d6c1bfc24dcf4cf81872e2aa493bd989e17.

```sh
mkdir -p .cache
export PLAYWRIGHT_ROOT=../sizuste-ephemeris
node scripts/phase7/source.mjs
node scripts/phase7/edges.mjs
node scripts/phase7/refine.mjs
node scripts/phase6/reference.mjs
node scripts/phase7/pack.mjs
node scripts/phase8/source.mjs
node scripts/phase8/daily.mjs
node scripts/phase8/lat-pack.mjs
node scripts/phase8/pack.mjs
node scripts/phase8/check.mjs
node scripts/phase6/accuracy.mjs --phase8
node scripts/phase7/sky-check.mjs --phase8
node scripts/phase7/stations.mjs --phase8
node scripts/phase8/events.mjs
node scripts/phase6/browser.mjs --phase8
python3 scripts/phase8/stars.py
node mockups/time-explorer/build.mjs .cache/control8.html
node mockups/time-explorer/build.mjs .cache/explorer8.html --phase8
node scripts/phase8/preview.mjs
node --test --test-concurrency=4 mockups/time-explorer/*.test.mjs
npm run verify
```

Run each migration gate separately. Both currently exit with failures.

```sh
node_modules/.bin/vitest run --config scripts/phase8/rehearsal.mjs
node --import ./scripts/phase8/inject.mjs --test --test-concurrency=4 mockups/time-explorer/*.test.mjs
```

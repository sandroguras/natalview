# Phase 7 · Swiss-free natal engine experiment

**Retain the Phase 5 fallback.** The compact engine improves cold startup, warm throughput, transfer size and sampled natal longitude agreement with JPL across six centuries. The full application still needs better sky coordinates, consistent event timing and replacements for Time Explorer’s embedded Swiss runtime. This experiment leaves production routing untouched.

## Browser benchmarks

[All 60 Chrome runs](chrome.json) · [Longitude statistics by body](accuracy.json) · [Sky comparison](sky-results.json)

| Median elapsed time in ms | Compact | Swiss |
|---|---:|---:|
| Initialization, modern | 22.95 | 38.40 |
| Through first chart, modern | 28.65 | 40.40 |
| Through first chart, extended | 27.95 | 40.65 |
| Through first chart, late | 27.10 | 40.80 |
| 500 warm full charts, modern | 31.70 | 48.90 |
| 500 warm full charts, extended | 31.70 | 55.10 |
| 500 warm full charts, late | 31.60 | 49.60 |
| 500 warm default charts, modern | 13.15 | 33.55 |

| Engine and table bytes | Compact | Swiss |
|---|---:|---:|
| Raw | 2,307,724 | 2,857,909 |
| Gzip | 1,979,348 | 2,216,364 |
| Brotli | 1,698,842 | 2,088,850 |

Chrome 159 on one Mac, localhost, ten fresh pages per engine per profile in alternating order. Both use NatalView’s buildChart. The baseline uses the original Swiss adapter from the parent of 525e93d with swisseph-wasm 0.1.0. The candidate downloads the table alongside the module and verifies its SHA-256. Swiss uses its package loader. The server verifies actual Brotli bytes, blocks assets from the competing engine and disables HTTP caching. This measures the loading strategies together with the engines. It excludes launching Chrome, rendering, the rest of the app and Explorer.

Initialization ends when the engine resolves. First chart includes lazy decoding, all 21 points, 12 cusps and aspects with a true node and four optional asteroids. Default charts use the mean node. Each batch follows 100 warmups. Modern samples fall in 1900–2100, extended samples fall on either side through 2198 and late samples fall in 2199–2399. The three cold inputs are fixed synthetic epochs. The earlier Phase 6 modern full batch took 21.30 ms with its larger specialized model. Its first chart took 53.40 ms. The compact engine trades some of that warm speed for a faster first chart and broader coverage.

## Accuracy and limits

| Absolute error | Compact | Swiss |
|---|---:|---:|
| Median longitude | 0.00315″ | 0.42488″ |
| 95th percentile longitude | 0.02218″ | 2.31054″ |
| Largest longitude | 0.80398″ | 13.43807″ |
| Median equatorial angular separation | 1.397″ | 0.210″ |
| Median station time | 11.81 s | 8.73 s |
| 95th percentile station time | 164.76 s | 1,842.10 s |

- [JPL Horizons](https://ssd.jpl.nasa.gov/horizons/) quantity 31 supplied both the source and 602 separate off-grid epochs at equal TT, 9,030 longitudes for 15 bodies. This measures interpolation against JPL. The Swiss package uses its own defaults, including some system barycenters. The first 391 epochs target planet centers. From 2199, Mars through Pluto use system barycenters because planet-center coverage varies. Outer-planet padding at the beginning of 1800 also uses barycenters. This is not uniform physical-center accuracy. The largest measured jump at a table boundary was 0.773″ for Uranus at 2199. Resolve that switch before running continuous searches across it.
- One fixed download avoids revealing a date through asset selection. The decoder reconstructs only the requested bodies and periods using signed variable-length differences. The Moon uses daily samples. Mercury uses two-day samples, as do Venus through Pluto in 1900–2100. Other samples use four-day spacing. All 1,169,400 in-range source positions round-trip to half a microdegree. The clock uses pinned Sizuste metadata in the modern interval and an experimental 50-year transition to the Espenak–Meeus model outside it. Future civil time remains uncertain.
- Claude contributed sky.mjs. Combining table longitude with Astronomy Engine latitude reduced median separation from 3.234″ to 1.397″ across 1,920 separate quantity 2 references through 2198, still behind Swiss. Both used the Swiss clock for this isolated comparison. The 300 lunar illumination and sidereal samples and 2,700 heliocentric states measure disagreement with Swiss only.
- The station fixture contains 64 Phase 3 JPL quartics fitted to five TT samples spaced by 0.05 day around Swiss station estimates. The finite resolution limits precision, especially for slow planets. This is a timing comparison near known stations. It does not check for extra or missing events. Maximum errors were 268 s compact and 2,503 s Swiss.
- Injecting the replacement at the ephemeris boundary in the unmodified Vitest suite yielded **2,947 passed, 7 failed, 45 skipped**. Three routing tests and one retry test require the old engine paths. Two Swiss and one Sizuste Saturn-return fixtures exceeded the two-second tolerance. Their expected times differ by design. Independent event references are needed before changing any regression contract. The normal test suite remains intact.
- Time Explorer still embeds Swiss for fixed stars, rise and set calculations, visibility, photometry, eclipse geometry and other features. The [Phase 6 eclipse tests](../phase6/README.md) remain separate. The benchmark bundle cannot establish a site-wide size or speed win.

## Reproduce

Run in the NatalView root with repository Node, npm ci, full Git history, Chrome and playwright-core 1.66.1 in PLAYWRIGHT_ROOT. First generation uses network access for synthetic ephemeris samples. All generated tables stay in .cache. The measured sky7.bin SHA-256 was a2e49a1c829029518db428fc56a1d624320da356d8a5d120d01f36a69ff06687.

```sh
node scripts/phase7/source.mjs
node scripts/phase7/edges.mjs
node scripts/phase7/refine.mjs
node scripts/phase6/reference.mjs
node scripts/phase7/pack.mjs
node scripts/phase7/check.mjs
node scripts/phase6/accuracy.mjs --compact
node scripts/phase7/sky-check.mjs
node scripts/phase7/stations.mjs
PLAYWRIGHT_ROOT=../sizuste-ephemeris node scripts/phase6/browser.mjs --compact
npm run verify
node_modules/.bin/vitest run --config scripts/phase7/rehearsal.mjs
```

The last command deliberately exposes the unresolved migration failures. Raw reruns write .cache/accuracy7.json, .cache/sky-check.json and .cache/benchmark7/natal-browser.json.

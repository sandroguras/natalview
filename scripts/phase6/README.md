# Phase 6 · Can NatalView drop Swiss Ephemeris?

Keep the Phase 5 fallback. The experimental browser bundle calculates full natal charts without Swiss. It wins on sampled longitude error, warm throughput and compressed transfer. The first chart is slower, the uncompressed bundle is larger, and several other NatalView features still require Swiss. Nothing here changes the deployed app.

## Measured results

| Measure | Sizuste plus dense extension | Swiss 0.1.0 WASM package |
|---|---:|---:|
| Median absolute longitude error | 0.00362″ | 0.25364″ |
| 95th percentile | 0.02162″ | 1.33999″ |
| Maximum | 0.80398″ | 9.41887″ |
| 500 full charts, modern | 21.30 ms | 48.95 ms |
| 500 full charts, extended | 30.95 ms | 55.10 ms |
| 500 default charts, modern | 12.95 ms | 33.40 ms |
| 500 default charts, extended | 13.10 ms | 37.60 ms |
| First full chart on loopback, modern | 53.40 ms | 40.65 ms |
| First full chart on loopback, extended | 55.20 ms | 40.75 ms |
| Brotli bytes | 1,931,925 | 2,088,850 |
| Gzip bytes | 2,183,909 | 2,216,364 |
| Raw bytes | 4,069,017 | 2,857,909 |

[Accuracy by body](accuracy.json) · [Chrome runs](chrome.json) · [Eclipse comparison](eclipses.json)

### Method and boundaries

- The reference contains 391 off-grid epochs from February 1800 through 2198 at 373-day intervals, 15 longitudes per epoch. Both engines use the same TT instants. [JPL Horizons](https://ssd.jpl.nasa.gov/horizons/) observer quantity 31 at the geocenter supplies the training and held-out data. This measures agreement with the source series at new times. It cannot establish absolute physical accuracy. Swiss uses its shipped defaults, including outer-planet system barycenters where applicable. The reference targets planet centers. The harness checks that Swiss really used its ephemeris files.
- Modern means 1900–2100 inclusive, using Sizuste b6029f5. Outside that interval, the dense prototype uses apparent longitude samples spaced one day for the Moon, two for Mercury and four for the remaining bodies. Twelve-point interpolation shares weights across bodies. The differentiation check and exact recovery of 349,192 interior samples are separate from the held-out test. The first weeks of 1800 lack padding and dates beyond 2198 are outside the tested common interval. The dense prototype cannot serve the full 1800–2399 app range. The coarse experiment uses Astronomy Engine and a ten-day minor-body table. Its extended 95th percentile error was 12.76″ against 1.70″ for Swiss.
- Chrome 159 on one Mac, six alternating rounds, median times, fresh pages, 100 warmups before each batch. Identical NatalView buildChart code with interchangeable imports. The Swiss-only adapter comes from the parent of 525e93d. Each full tropical Placidus chart includes the true node, all four optional asteroids, 21 points, 12 cusps and aspects. The default chart uses the mean node. Cold includes module loading, transfer, table initialization and the first calculation. The server verifies compressed response bytes and rejects assets from the other engine. These sizes cover the chart engine and tables, excluding the UI and separate Explorer. Timing excludes rendering.
- Only the Sun, Moon, Mercury through Pluto, Chiron, Ceres, Pallas, Juno and Vesta have independent longitude checks here. House cusps, lunar nodes, Lilith, station times, sidereal offsets and aspects need separate accuracy tests. The seam between clock models needs continuity tests before a transit or return search can cross it.

### Eclipse test and remaining work

Claude contributed the geometry prototype in eclipse6.mjs. The test starts one day before each catalog maximum and compares the calculated peak in TT against Fred Espenak’s [NASA solar](https://eclipse.gsfc.nasa.gov/SEcat5/SE2001-2100.html) and [lunar](https://eclipse.gsfc.nasa.gov/LEcat5/LE2001-2100.html) catalogs for 1900–2100. The solver does not read the catalog. It recovered all 454 solar and 459 lunar cases with matching types. Median errors were 1.66 s solar and 2.63 s lunar versus 0.64 s and 2.12 s for Swiss. This test cannot rule out extra events or validate local contact times and paths.

Before switching, cover the missing years, validate maps and three-dimensional states, and replace Explorer’s embedded WASM, fixed stars, visibility, photometry and observer routines. Test interval searches through both table boundaries. Measure first load again with only the necessary date tables loaded.

## Reproduce

Use the repository Node version, npm ci, Chrome, and a directory with playwright-core 1.66.1 installed. Run from the NatalView root with full Git history. The first data generation requires network access. Requests contain synthetic dates and body IDs only.

```sh
mkdir -p .cache
node scripts/phase6/reference.mjs
node scripts/phase6/dense.mjs
node scripts/phase6/check.mjs
node scripts/phase6/accuracy.mjs --dense
PLAYWRIGHT_ROOT=../sizuste-ephemeris node scripts/phase6/browser.mjs --dense
python3 scripts/phase6/catalog.py
node scripts/phase6/eclipses.mjs
```

The browser and accuracy harnesses write .cache/dense6/natal-browser.json and .cache/accuracy-dense.json. The eclipse commands regenerate maxima.json and eclipses.json. To reproduce the coarse run, generate its table with node scripts/phase6/extended.mjs and omit --dense from the two comparison commands. The house and mean-element routines in houses.mjs come from [Sizuste Ephemeris](https://github.com/sandroguras/sizuste-ephemeris/tree/b6029f5d2352cc0bfc73da54b3b48a990bc6ee18) under GPL-3.0-only.

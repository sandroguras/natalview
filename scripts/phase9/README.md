# Phase 9 · Running NatalView without Swiss

A separate Node 24.18.0 installation built the SvelteKit app, server routes and Time Explorer with swisseph-wasm removed from both manifests and the installed dependencies. The default app still uses the hybrid. Keep that fallback until the remaining Explorer discrepancies and the larger download for common dates are resolved.

## Three full builds

| Median on a fresh chart link | Phase 9 | Swiss only | Current hybrid |
| --- | ---: | ---: | ---: |
| Navigation to chart controls | 143.1 ms | 155.2 ms | 169.1 ms |
| Responses served, Brotli quality 6 | 2,560,551 B | 2,654,263 B | 1,907,611 B |

[Raw page measurements](page.json) cover nine fresh Chrome pages per build after one excluded round to populate the server's compression cache. Order rotated each round. Each used the same synthetic J2000 link, 1440 × 900 viewport and reduced motion. The marker is insertion of the return controls into the DOM. Response bytes include same-origin assets through a 250 ms settling period, excluding headers. Browser caching and outside requests were disabled. These are local measurements on one Mac. They exclude browser launch and cannot predict mobile or slow-network performance.

[Before starting the fixed download early](before.json), Phase 9 took 152.5 ms versus 154.3 ms for Swiss. The staged template now starts fetching a single versioned table when the existing code recognizes a chart link. The request contains no chart inputs. The runtime checks the digest, shares initialization between callers and retries on failure. The hybrid already uses a smaller Sizuste model on this route. Phase 9 saves 3.5% against Swiss and costs **34.2% more bytes than the hybrid**. Consider a common-date core with optional extensions while preserving date privacy.

The [offline Explorer](explorer-results.json) reached its ready signal in 275.35 ms versus 429.95 ms in six alternating fresh pages. Standalone HTML was 11,122,147 versus 11,611,257 bytes, or 5,491,981 versus 5,633,407 bytes at Brotli quality 6. Its feature accuracy differs. The embedded version also passed a separate readiness check after removing an unused second engine import from the geometry bundle.

## Engine benchmark

[Raw Chrome 159 measurements](chrome.json) follow the [Phase 8 protocol](../phase8/README.md) with ten alternating fresh-page trials per engine per interval, concurrent JS and data loading for Sizuste and the Swiss package loader for the baseline. Times are median milliseconds. Each pair gives Sizuste / Swiss. First chart includes initialization and lazy decoding. Warm batches follow 100 warmups.

| Synthetic epochs | Cold initialization | First full chart | 500 warm full charts | 500 warm standard charts |
| --- | ---: | ---: | ---: | ---: |
| 1900–2100 | 24.30 / 38.95 | 33.80 / 40.95 | 32.05 / 48.80 | 13.20 / 33.35 |
| Earlier and later through 2198 | 24.15 / 38.70 | 30.25 / 40.80 | 31.00 / 54.55 | 13.25 / 37.30 |
| 2199–2399 | 23.75 / 37.70 | 29.40 / 39.80 | 30.80 / 49.25 | 13.10 / 33.80 |

Engine and data measured 2,413,898 / 2,857,909 bytes raw, 2,124,670 / 2,216,364 gzip and 2,049,761 / 2,088,850 Brotli. The engine harness excludes the app shell, UI and Explorer.

## Accuracy and independent checks

| Absolute disagreement with JPL | Phase 9 median | Swiss median | Phase 9 p95 | Swiss p95 |
| --- | ---: | ---: | ---: | ---: |
| [9,030 longitudes](accuracy.json) | 0.00316″ | 0.42488″ | 0.02222″ | 2.31054″ |
| [1,920 equatorial positions](sky-results.json) | 0.03268″ | 0.20977″ | 0.11339″ | 0.80401″ |
| [192 station estimates, denser fit](timing.json) | 2.43 s | 18.16 s | 49.71 s | 2,222.88 s |
| Original 64, legacy fit | 11.35 s | 8.73 s | 161 s | 1,842 s |
| Additional 128, legacy fit | 8.40 s | 38.09 s | 181 s | 2,319 s |

- [JPL Horizons](https://ssd.jpl.nasa.gov/horizons/) supplies the grid and separate test samples. The results measure agreement with Horizons at equal TT. They do not establish absolute accuracy. Longitude covers 15 bodies at 602 off-grid epochs in 1800–2399. Equatorial positions cover ten bodies through 2198. The Phase 8 planet-center and barycenter conventions, date limits and clock uncertainties still apply.
- Mercury and Venus now use local corrections near reversals, adding 47,058 bytes to the table. The six-hour speed scan matched all 3,660 reversals and directions in the 1900–2100 daily samples across Mercury through Pluto. This internal consistency check uses the generator's daily series and could miss very short events.
- The old five-point quartic fits use 0.05-day spacing. The new calculation uses [15 fresh samples per event](samples.json) at three-hour spacing and a sixth-degree least-squares fit to reduce sensitivity to rounded longitudes. The same 192 events were centered on Swiss estimates. Dropping the outer four samples changes the reference by a median 1.38 s and up to 24.55 s. Phase 8 also scores 2.43 s overall under this method. Only the Mercury and Venus subset improved from 0.241 s to 0.091 s median, against 0.316 s Swiss. The fixture generation is separate from the model generator.
- [Six synthetic Saturn passes](returns.json) use [five JPL samples per crossing and a J2000 anchor](saturn.json). With the same TT conversion and Lahiri shift applied to both engines, absolute errors range from 0.07 to 0.93 s for Phase 9 and 2.51 to 56.33 s for Swiss. This isolates longitude interpolation. It does not verify each package's clock or sidereal convention.

## Remaining migration checks

- The fresh install omits Swiss assets, fails on Swiss package imports and scans compiled output. Browser checks passed for a chart, a return in 2103 and embedded Explorer with zero Swiss requests or page errors. API requests succeeded for 1900, 2000 and 2020. The app correctly rejected 1801 and 2398 as birth dates. The standard hybrid remains the typed production source. Temporary builds use JavaScript adapters and Vite compilation, without a separate strict type check.
- The unmodified app suite with Phase 9 injected yielded 2,947 passes, seven failures and 45 skips. Three routing tests and one retry test require the previous loaders. Three Saturn tests pin incompatible Swiss and earlier Sizuste timestamps. The independent loader test covers HTTP failure, corrupted data, subsequent recovery and concurrent callers.
- The Swiss Explorer passed 1,484 tests. Phase 9 passed 1,477. The seven discrepancies involve two HYG catalogue assumptions, London daylight rounding, lunar distance, eclipse timing, solar barycentric crossing time and Sirius visibility. The twilight path now preserves both calculated endpoints exactly.
- Claude contributed an experimental naked-eye star visibility model. The London Sirius first dawn agrees to the minute and last dusk differs by one day. Seasonal windows, circumpolar and unknown-star cases have separate checks. Atmospheric assumptions, photometry, stellar corrections and observer geometry still need independent validation. The [Phase 8 HYG credits and limits](../phase8/README.md) apply.

## Reproduction

Use the repository Node version, npm ci, full Git history, Python 3, Chrome and playwright-core. Follow [Phase 8](../phase8/README.md) through its data generation, including daily grids, sky8.bin and stars8.json. Network access is needed for initial JPL and HYG sampling. The Phase 9 table has 2,257,618 bytes and SHA-256 83a8d9edf2f78cbfa87bf641e3c9ee8344a32ca4e77b8aef2bd83ab9a4220e6e. Investigate source changes before repinning the digest.

```sh
export PLAYWRIGHT_ROOT=../sizuste-ephemeris
node scripts/phase9/daily.mjs
node scripts/phase8/pack.mjs --phase9
node scripts/phase8/check.mjs --phase9
node scripts/phase9/retry.mjs
node scripts/phase9/visibility-check.mjs
node scripts/phase9/scan.mjs
node scripts/phase9/reference.mjs
node scripts/phase9/timing.mjs
node scripts/phase9/returns.mjs
node scripts/phase7/stations.mjs --phase9
node scripts/phase8/events.mjs --phase9
node scripts/phase6/accuracy.mjs --phase9
node scripts/phase7/sky-check.mjs --phase9
node scripts/phase6/browser.mjs --phase9
npm run verify
npm run build
python3 scripts/check-open-graph.py
node scripts/phase9/stage.mjs
(cd "$(cat .cache/stage9.txt)" && npm run build)
node scripts/phase9/smoke.mjs
node scripts/phase9/control.mjs
node scripts/phase9/page.mjs
cp "$(cat .cache/stage9.txt)/static/time-explorer.html" .cache/explorer9.html
cp "$(cat .cache/control9.txt)/static/time-explorer.html" .cache/control8.html
node scripts/phase8/preview.mjs --phase9
node --test --test-concurrency=4 mockups/time-explorer/*.test.mjs
```

The two temporary builds install offline from the npm cache in separate system temporary directories. The Swiss control uses the adapter preceding 525e93d with initialization and position aliases for current consumers. The following two migration suites still exit with failures. Run them individually.

```sh
node_modules/.bin/vitest run --config scripts/phase9/rehearsal.mjs
node --import ./scripts/phase9/inject.mjs --test --test-concurrency=4 mockups/time-explorer/*.test.mjs
```

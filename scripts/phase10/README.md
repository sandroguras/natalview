# Phase 10 · Swiss-free NatalView

The default app and its server build use the typed [ephemeris adapter](../../src/lib/astro/ephemeris.ts). The historical comparison scripts and test fixtures still refer to Swiss. The application package manifest and lockfile omit it. A clean checkout is important because older working trees may contain ignored Swiss assets.

## Evidence

- [Engine runs](chrome.json) use ten alternating fresh Chrome pages per engine. The measured time starts before download and module import. The first complete chart includes 21 points, 12 cusps and aspects. After 100 warmups the harness casts 500 charts per configuration. The same synthetic modern epochs and chart builder are used for both engines. Sizes are 1,491,524 versus 2,857,909 bytes raw, 1,315,845 versus 2,216,364 gzip and 1,280,929 versus 2,088,850 Brotli. This comparison covers the ordinary chart path.
- [Full page runs](page.json) compare the Phase 10 build, Swiss-only adapter and previous hybrid. Nine trials per build follow one excluded server-cache warmup, rotating order on each round. Browser contexts are fresh with caching disabled and outside requests blocked. The marker is insertion of the return controls. Byte counts cover same-origin Brotli quality 6 responses through a 250 ms settling period. On localhost the medians were 142.0, 157.3 and 169.0 ms respectively. The common page used 33.5% fewer bytes than Swiss and 7.5% fewer than the hybrid.
- A clean offline install from a populated npm cache built the API, browser and standalone Explorer. The smoke test checks three accepted and two rejected synthetic dates, one initial download, a second download during a return search in 2250, embedded Explorer readiness and zero Swiss requests or browser errors. This is a local production build. Browser launch, mobile hardware and public network latency are outside the test.
- The initial split stopped at the end of 2100 and missed the adjacent period used during interpolation. The final common file includes the fourth longitude period so the same 1900–2100 stress workload succeeds. The extension holds the last two periods and all latitude corrections. The full model covers 1800–2399. The standalone Explorer uses the complete table, so it does not receive the common chart transfer savings.
- [Table checks](check.mjs) verify both digests and exact reconstruction of the Phase 9 table, compare positions and velocities every 31 days and exercise transitions. The [accuracy archive](../phase9/accuracy.json) and [map comparison](../phase9/sky-results.json) therefore apply to the complete model. Late samples switch to system barycenters for Mars through Pluto from 2199. This and the shared JPL source limit physical accuracy claims.
- [Station estimates](../phase9/timing.json) against a denser fit of 192 JPL events yielded median errors of 2.43 s versus 18.16 s for Swiss. Reference sensitivity was 1.38 s at the median. The earlier five-point fit on 64 events gave 11.35 s versus 8.73 s. Keep both results visible. The new loader does not change the underlying station calculation.
- App tests now check both loaders against the same [off-grid Saturn samples](../phase9/saturn.json) using the two-second limit. The prior tests encoded different engine-specific timestamps. Loader tests check retry, concurrency, extension failures and the original end-of-2100 boundary.
- Claude contributed the [atmospheric refraction model](observer.mjs). It integrates dry-air bending for rises and sets. London sunset shifted about eight seconds and now matches the rounded minute in the reference. This single case cannot validate an atmosphere model. Temperature inversions and humidity remain sources of uncertainty.
- The unmodified Explorer test files run through a Node import hook that supplies the candidate for their historical package import. **1,478 passed and six failed**. Two failures assume the former catalogue instead of 566 HYG stars. Others cover the Moon’s J2000 distance, January 2000 eclipse timing, a 2027 solar barycentric crossing and Sirius last dusk. Preserve these discrepancies for review. The catalogue extract in stars.json is adapted from HYG 4.1 by David Nash under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) using [stars.py](../phase8/stars.py).

## Reproduce

Use Node 24.18.0 and full Git history. The app needs no external astronomy download. Run the following from a clean checkout.

```sh
npm ci
npm run verify
npm run build
python3 scripts/check-open-graph.py
node scripts/phase10/check.mjs
npm run test:explorer
```

The last command exposes the six remaining differences. To recreate the binary split, follow the [Phase 9 generation steps](../phase9/README.md) through sky9.bin, then run `node scripts/phase10/split.mjs`. The source hash is pinned.

For the comparison only, use a separate checkout of the Phase 9 baseline with its historical dependencies and full history. Install Chrome and set PLAYWRIGHT_ROOT to a project with playwright-core. Run the following from the Phase 10 root after building. Temporary checkout paths remain in .cache for repeat runs.

```sh
mkdir -p .cache
printf %s "$PWD" > .cache/stage10.txt
export PLAYWRIGHT_ROOT=../sizuste-ephemeris
node scripts/phase10/smoke.mjs
git worktree add --detach .cache/hybrid10 c0989cc
(cd .cache/hybrid10 && npm ci && npm run build && node scripts/phase9/control.mjs)
cp .cache/hybrid10/.cache/control9.txt .cache/control9.txt
node scripts/phase10/page.mjs
node scripts/phase6/browser.mjs --phase10
```

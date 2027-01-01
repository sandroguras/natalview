# Phase 11 · Explorer accuracy and station timing

The [chart engine](chrome.json), [chart page](page.json) and [standalone Explorer](explorer.json) were measured separately. Chrome 159 ran on one Mac with outside requests blocked. The chart harness used ten fresh pages per engine and the page harness used nine measured rounds after one warmup. The standalone harness alternated six local file loads per build. Browser launch, mobile hardware and internet latency are outside these tests.

## Six Explorer differences

All 1,484 checks passed in a checkout without Swiss. Three original assertions now pass through calculation changes. Three checks use model-specific references and still run the original assertions on Swiss.

- Lunar distance now compares the Moon at emission with the Earth at reception. The J2000 result rounds to 402,417 km. Eclipse geometry uses the same apparent equatorial directions as the phase view. The January 2000 eclipse passes the original timing and contact tests.
- Claude isolated the Sirius issue to a shallow visibility maximum on the correct night. The previous estimate was 113 seconds early. The new model uses [Kasten–Young relative air mass](https://pvlib-python.readthedocs.io/en/stable/reference/generated/pvlib.atmosphere.get_relative_airmass.html) for gas and haze, with pressure in the gas coefficient and a separate ozone path as in [SPECTRL2](https://pvlib-python.readthedocs.io/en/stable/_modules/pvlib/spectrum/spectrl2.html). Dusk and dawn are now 23 and 52 seconds early within the original 86.4-second tolerance. The [sensitivity experiment](visibility-sensitivity.mjs) shows that changing haze can move dates by a day. This checks model agreement for London, not observed visibility worldwide.
- The two catalogue tests check all 566 HYG IDs and magnitudes and independently project stars against plane normals. There are 120 marks in the test scene including one planet. Swiss has 520 catalogue entries and 159 marks. The 12 tests across the three adapted files also passed on Swiss.
- The solar crossing uses the [JPL DE440s kernel](https://ssd.jpl.nasa.gov/ftp/eph/planets/bsp/de440s.bsp) and a 695,700 km radius. Direct bisection gives JD 2461472.5737037472 TDB, about 01:45 UTC on March 8, 2027 with the pinned clock. The historical Swiss result was 23:40 the previous day. The new check requires agreement within two seconds. The separate J2000 distance test also uses the kernel.

Only Explorer loads the 130,124-byte correction table. It stores third differences for daily lunar range and 16-day solar vectors. Corrections taper to the analytical model near the kernel limits around 1850 and 2150. TT approximates TDB. On 1,016 off-grid samples the maximum absolute lunar range error was 78 m and maximum solar vector error was 8 m. These measure interpolation against the same kernel. The measured Explorer file grew from the [Phase 9 comparison](../phase9/explorer-results.json) to 5,590,499 bytes compressed, still 42,908 bytes below Swiss.

## Original station benchmark

The [five-point fixture](../phase7/stations.json) samples JPL longitudes every 0.05 days around each Swiss station estimate. The original median, 95th percentile and maximum absolute errors in seconds were 11.35, 161.27 and 216.29 for Sizuste versus 8.73, 1842.10 and 2502.57 for Swiss. [Alternative fits](stations.json) list those three statistics in order. Resampling the model at 5, 7, 9, 11 and 13 daily points gave a best median of 10.87 seconds with seven points but raised the 95th percentile to 170.19 seconds. The production solver remains unchanged.

On the [denser reference](../phase9/timing.json) the same 64 events favor Sizuste at 2.15 versus 17.29 seconds median. Across 192 events the medians are 2.43 and 18.16 seconds. These are different estimators. Neither constitutes an absolute measurement of station time.

## Reproduce

Use the [clean checkout and browser instructions](../phase10/README.md#reproduce) for the current revision. The historical harness still labels the candidate phase10. Run the following in the built checkout with PLAYWRIGHT_ROOT set as there.

```sh
npm run test:explorer
node scripts/phase11/stations.mjs
node scripts/phase11/footer.mjs
node scripts/phase11/visibility-nights.mjs
node scripts/phase11/visibility-sensitivity.mjs
cp static/time-explorer.html .cache/explorer9.html
cp "$(cat .cache/control9.txt)/static/time-explorer.html" .cache/control8.html
node scripts/phase8/preview.mjs --phase9
```

For optional regeneration, put de440s.bsp in .cache (SHA-256 c1c7feeab882263fc493a9d5a5b2ddd71b54826cdf65d8d17a76126b260a49f2). Use a little-endian machine with NumPy and jplephem installed in a Python environment.

```sh
python3 scripts/phase11/vectors.py
node scripts/phase11/pack.mjs
node scripts/phase11/validate.mjs
```

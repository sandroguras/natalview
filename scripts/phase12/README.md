# Phase 12 · Retrograde stations

Mercury through Pluto use a sixth-degree fit of ten JPL Horizons apparent longitudes spaced six hours apart. The samples sit 3, 9, 15, 21 and 27 hours on either side of the existing daily reversal estimate. A record still takes 31 bytes. It stores the body, centre and seven coefficients. The high bit distinguishes it from the previous daily residuals. The runtime evaluates longitude and speed together. From 15 to 27 hours away, a smooth weight returns both quantities to the regular model, including the derivative of the weight.

## Timing evidence

Median absolute errors in TT seconds from [the full results](results.json), including the 95th percentile, maximum and per-body results for every comparison.

| Reference | Phase 12 | Phase 11 | Swiss |
| --- | ---: | ---: | ---: |
| Original 64, five points | 7.74 | 11.35 | 8.73 |
| Existing 192, fifteen points | 1.99 | 2.43 | 18.16 |
| Additional 256, hourly midpoint, five points | 13.80 | 19.14 | 55.58 |
| Additional 256, hourly midpoint, fifteen points | 2.59 | 2.26 | 22.74 |
| Same 256, Phase 11 centre, five points | 2.77 | <0.01 | 22.64 |
| Same 256, Phase 11 centre, fifteen points | 2.40 | 2.36 | 24.30 |

The original five-point quartics and the earlier dense samples were used to compare candidate windows and degrees. The original 64 are included in the 192. For the additional set, the fit was frozen before fetching 32 other events per planet across 1900–2100. Those events have local production fits like every other station. Their verification epochs are separate from the fitting samples. The new dense median is slightly worse than Phase 11, while its hourly-grid 95th percentile fell from 79.53 to 27.82 seconds. The six-hour scan matched all 3,660 daily reversals. CI checks each transition and the derivative at the blend boundaries.

Five observations at 0.05-day spacing are sensitive to Horizons rounding to seven decimal places. The original epochs centre on Swiss estimates. Centring on Phase 11 yielded an implausibly small Phase 11 median, so we also ran the same events around the midpoint of the containing TT hour. The denser reference uses fifteen observations at three-hour spacing and a degree-six fit. Claude contributed the [rounding simulation](uncertainty.mjs). In [400 simulations](rounding.json) a perfect model under the assumed dense fit still had about 6.25 seconds of median error on the short window. The 0.99-second lead on the original benchmark alone cannot establish physical superiority. Both model and references share JPL data.

## Accuracy, size and speed

[Longitude](accuracy.json) median error across 9,030 positions moved from 0.00315664″ to 0.00315680″. The 95th percentile and maximum were unchanged. [Equatorial separation](sky.json) stayed at 0.03268″ median. The [engine](chrome.json) gained 43,249 compressed bytes over Phase 11 but remains 36.6% smaller than Swiss. The [page](page.json) used 1,807,242 bytes versus 2,654,263 for Swiss. The [standalone Explorer](explorer.json) is only 1,427 bytes smaller than Swiss at Brotli quality 6. Treat that as near parity. See the [Phase 11 protocol](../phase11/README.md) for test conditions. Local Chrome results on one Mac exclude public network and mobile costs.

## Reproduce

Run these offline after npm ci with Node 24.18.0.

```sh
node scripts/phase12/verify.mjs
node scripts/phase10/check.mjs
npm run verify
npm run test:explorer
npm run build
python3 scripts/check-open-graph.py
```

For regeneration use a full checkout including 08b8f0a. The following commands query JPL sequentially, cache responses under .cache and generate candidate binaries there. The two validation modes regenerate their respective JSON fixtures. Live Horizons data may change.

```sh
node scripts/phase12/sample.mjs
node scripts/phase12/pack.mjs
node scripts/phase12/sample.mjs --validation
node scripts/phase12/sample.mjs --hourly
```

Only the comparison harnesses need swisseph-wasm 0.1.0. Install it in a separate benchmark checkout with npm install --no-save --package-lock=false swisseph-wasm@0.1.0. Run node scripts/phase12/verify.mjs --compare and node scripts/phase12/uncertainty.mjs there. Use the [Phase 9 reference setup](../phase9/README.md) for the longitude, map and daily caches, then run scripts/phase6/accuracy.mjs, scripts/phase7/sky-check.mjs and scripts/phase9/scan.mjs with Node and --phase12. Browser harnesses retain the [Phase 10 commands](../phase10/README.md#reproduce) and historical output labels.

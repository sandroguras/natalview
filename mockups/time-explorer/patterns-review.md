# V111 Planet Rose and Threads of Time review

Claude, 31 December 2026. Source read at 1005997. Nothing was run and Astrocogy was not opened. The screenshot is known only from the brief. Repo notes name both reference views (`app-review.md:292`), not their behaviour.

## Requirements

- **Rose (brief):** central Sun, two orbits, glowing chords. This matches the prototype's Sun-centred mode (`explorer.html:8076`), not its Earth-centred default.
- **Rose (prototype):** Mercury to Pluto, eight years, closest approaches with date and AU that set the clock.
- **Threads (brief):** multi-coloured trails in a time tunnel.
- **Threads (prototype):** Jupiter to Pluto, 10, 30 or 100 years within a century of birth, vertical scrubbing (`explorer.html:6528`).

## Gaps and reuse

- **Rose:** `bodyPosition` returns longitude and speed only. Add typed heliocentric vectors. Port `encounters.mjs`, whose tests are synthetic.
- **Threads:** `SkyTunnel` already draws ten trails. Extend it before adding a second tunnel. `tunnelTracks.ts` stops at 366 days, so long spans need coarser sampling.
- **Shared:** reuse `moment`, `choose`, `planet` and the tunnel's planet colours.

## Interaction tests

1. Changing the clock moves both Rose bodies. Choosing an approach sets its minute.
2. One approach matches an independent date and distance.
3. A selected planet is highlighted in every view that shows it. Selecting the Sun or Moon leaves Rose on its last planet.
4. Threads stops at the 1800 and 2400 limits and draws no false lines across 0° Aries.
5. Unknown birth time, keyboard, 44px touch, reduced motion, both themes, 320px and 13 locales work.

## Design risks

- **False closure:** the prototype joins the last approach to the first. Leave the figure open.
- **Span:** eight years suits Venus. A second Rose drawing in the source uses 15 for Mars and 248 for Pluto (`explorer.html:10088`). Choose one rule per planet.
- **Jumping:** the prototype re-anchors its window. Keep it stable while scrubbing.
- **Privacy:** birth-anchored ages and dates stay on the device, outside readings and analytics.

**Open question:** is the reference Threads view separate from its Tunnel?

# V103 Connections review

Claude reviewed source at 3d83fb2 plus uncommitted V103 edits on 31 December 2026. No browser or live SkyStudio check.

## Reference evidence

- **Recorded hands-on** ([comparison](competition.md), [app review](app-review.md)): SkyStudio shows Connections, Tunnel and timing bands together, with a shared cursor and AC/MC tracks.
- **Not recorded:** Connections ring order, colours, orbs, contact list and gestures. The prototype's version is our design, not evidence of theirs.
- **Assumption:** linked selection matters more than visual imitation.

The new biwheel already has a keyboard contact list, visible orb limits, marked conjunctions and app colour tokens.

## Inconsistencies in `src/lib/table`

| Area | Source finding |
| --- | --- |
| Uncertain Moon | `TimingConnections` marks only the natal Moon `≈`. Without a birth time, progressed and solar arc Moons are uncertain too. |
| Selection | Tunnel and settings can clear a planet. Connections cannot. Paired wheels can select ASC, which the others cannot show. |
| Placement | Connections replaces the paired wheels and their position readout. The small pane hides its toggle and orb limits. |
| Orbs | Connections defaults to 1°. The app's transit list uses 1.5–2° for Jupiter to Pluto. |
| Styling | Tunnel colours each planet. Wheels use ink and metal. Pressed buttons are filled in wheels, outlined elsewhere. |

## Follow-ups, highest impact first

1. **Moon uncertainty.** Pass if, without a birth time, contacts from progressed and solar arc Moons show `≈`, while transiting Moon contacts to other natal planets do not.
2. **One selection rule.** Pass if choosing and clearing Mars matches in both wheel views, Tunnel and settings. Choosing ASC gives an explicit unsupported state. Minute, method and focus changes preserve the planet.
3. **Stable list.** Contacts re-sort by orb as time moves. Pass if playback neither drops keyboard focus nor moves the list unexpectedly.
4. **Small pane.** Pass if view switching and orb limits stay reachable, and glyphs stay distinct, at 1440 × 900 and 320 × 780 in both themes and German.
5. **Orb difference.** Pass if a 1.5° Saturn transit missing from Connections is explained beside the view.
6. **Shared styling.** Pass if planet colours and pressed states follow one documented rule.

Before claiming parity, compare both apps using one synthetic chart, minute, zodiac and orb setting.

# Chart API: the saved chart picture

Date: 2026-11-12. Status: draft for the owner's review. Extends `2026-11-11-chart-api-design.md`.

## Why

The Telegram bot is moving from the fingerprint picture to the whole chart: the same picture the site's "save
picture" button makes. The bot must not draw its own copy of the chart, so the site gives it the picture through the
private Chart API, drawn by the site's own code.

## Goal

`POST /api/chart-picture`: the same input as `/api/chart` (date, time, place, optional overlap) plus `lang` (any site
locale). It answers a PNG of the site's Instagram-format picture (`buildInstagramSvg` in
`src/lib/export/chartImage.ts`, 1080×1350) in **incognito** (`hidden: true`), in that language, with the light
colours the site uses for saved pictures. Same key (`Authorization: Bearer <CHART_API_KEY>`), same firewall rule as
the other Chart API paths, same "keeps nothing, logs no birth data" rules.

`zh` and `ja` answer like an unknown `lang` (400 bad_request) until CJK faces are vendored (owner's choice, 2026-11-12).

## Anti-goals

- A picture that differs from what the site's save button produces for the same chart, language and incognito.
- Birth date, time or place on the picture.
- A second copy of the wheel's drawing code for the server.

## Constraints

- The site's picture takes the wheel as rendered markup (today it is read from the page). On the server the same
  Wheel component has to produce that markup without a browser (Svelte server rendering), with no animation state.
- The picture names fonts the server doesn't have (Cormorant Garamond, Instrument Sans, Golos Text for Cyrillic,
  IBM Plex Mono). The server rasteriser (resvg, already used for the fingerprint) needs those fonts embedded so the
  PNG looks like the site's. Cold start and function size must stay reasonable.
- The planet, sign and aspect symbols use the system symbol fonts on a Mac or phone; the server has none. They are
  drawn as paths from the site's own glyph shapes (`src/lib/fingerprint/glyphPaths.ts`, already used by
  `/api/fingerprint`), or with an embedded symbol font under an open licence: the builder's call, as long as every
  symbol shows.
- Settings: the site's defaults only, like `/api/chart` (the bot sends none).
- The bot waits up to 20 seconds; the function's time limit must leave room for a cold start.
- Unknown time: what the site draws for an unknown time.

## Testing

- For the site's reference charts, the server's SVG has the same layout and text as the SVG the page builds (the
  picture fixtures in `src/lib/i18n/__fixtures__/`), wheel included, apart from how symbols are drawn; the PNG
  matches a stored reference image closely (small pixel tolerance).
- No birth details in the picture's text (incognito), in every locale.
- Without the key: 401 and nothing computed.

## Left to the builder

- How the Wheel component is rendered on the server and how the fonts are bundled.
- Error answers, matching the other Chart API calls.

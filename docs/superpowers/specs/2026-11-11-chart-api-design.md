# Chart API and site changes for the Telegram bot

Date: 2026-11-11. Status: draft for the owner's review.

## Why

NatalView is getting a Telegram bot (a separate project in its own repository). The bot needs the site's chart
engine: the same positions, aspects and place search that natalview.com uses, so a chart made in Telegram matches the
one on the site to the arc minute. Instead of copying the engine into the bot, the site exposes a small, private API
and the bot calls it over the network. The engine stays in one place, under the site's AGPL licence, and every fix to
it reaches both.

## Goals

- One call turns birth details into a chart: positions, houses, aspects.
- One call searches places, the same way the site's birth-place field does, in the person's language.
- One call returns the chart's **fingerprint picture**: the aspect web from the centre of the wheel, as a PNG.
- One call returns the link that opens the full chart on natalview.com (the existing short link format).
- Only the bot can use it.

## Non-goals

- A public API for other developers. No docs page, no signup, no versioned public contract.
- Storing anything. The API is stateless, like the rest of the site: birth details come in, a chart goes out,
  nothing is logged or kept. (Vercel's request logs must not contain request bodies; birth data goes in the POST
  body, never in a URL.)
- The AI reading. The bot sends people to the site for that.
- New astrology. Settings, orbs and aspect rules are the site's defaults (`DEFAULT_SETTINGS`: tropical, Placidus,
  mean node); the API does not take other settings in its first version.

## Anti-goals

- A chart from the API that differs from the site's chart for the same input.
- Birth data in URLs, query strings or logs.
- An endpoint anyone can call to run up the site's function bill.

## Endpoints

All are Vercel functions (`prerender = false`), like `/api/reading`. All require
`Authorization: Bearer <CHART_API_KEY>` (a new environment variable shared with the bot) and answer 401 without it.
All take and return JSON, except the picture.

### `POST /api/chart`

Input: `{ date: "YYYY-MM-DD", time: "HH:MM" | null, placeId: number }`, or `lat`, `lon`, `tz` in place of `placeId`.

The server resolves the place, the time zone and the UTC offset exactly as the site's form does (same code). If the
local time is ambiguous or skipped (a clock change), the answer says so and gives the choices, so the bot can ask;
it does not guess silently.

Output: the bodies (longitude, sign, house, retrograde), house cusps, Ascendant and MC (only when the time is known),
the aspects the site's wheel draws (the two points, type, orb, the orb limit, and the line's thickness tier and
dotted flag from `aspectStroke`), `timeKnown`, the resolved place label in the requested language, the UTC offset
used, and `siteUrl`: the short share link (`src/lib/share/short.ts`) in the requested language.

With an unknown time the site's own unknown-time behaviour applies (no houses, no angles), and the answer carries
the same "Moon position is approximate" flag the site's result panel shows a note for, so the bot can show that note
too. The lines themselves are drawn as the site draws them.

### `GET /api/places?q=…&lang=…`

The site's place search (`src/lib/places/search.ts` over `static/data/places*`), up to 5 results: id, label in the
requested language (`label.ts`, `countryName`), country. A GET is fine here: a city name alone is not birth data.

### `POST /api/fingerprint`

Same input as `/api/chart`, plus `size` (default 1080) and `theme` (`light` or `dark`). Returns a square PNG of
the aspect web only: the inner circle, the aspect lines with their tones, thickness tiers and dotted weak lines, and
the aspect glyphs on the lines, exactly as the wheel draws them (`src/lib/wheel/aspectLines.ts`, `geometry.ts`), with
no zodiac ring, no planet glyphs and no degrees. "natalview.com" sits in a corner, as on the site's other pictures.

The site's pictures are rasterised in the browser today (canvas). On the server the SVG needs a server-side
rasteriser (for example resvg); the builder picks one that runs in a Vercel function and keeps the cold start
reasonable. The glyphs on the lines must render the same as on the site, so the font has to be embedded or the
glyphs drawn as paths.

## Protection

- The key is checked first, before any parsing or computing.
- A Vercel firewall rule limits these paths (my call: 300 requests per minute per IP). The bot is the only caller,
  calls from Vercel's shared addresses and makes 3 or 4 calls per chart, so the cap must sit well above a launch-day
  spike; it is a guard against a leaked key, not the bot's rate limit (the bot limits each Telegram user itself).
- If the key leaks, rotating it in both projects is the whole fix.

## Other site changes for the bot

### Opening inside Telegram

The bot's **Full chart** button opens `siteUrl` as a Telegram Mini App. Telegram adds its own launch parameters
(`tgWebAppData`, `tgWebAppVersion` and others) to the URL fragment, where the short link already sits, and
`parseShort` rejects a fragment with anything extra. The site must find its short link in such a fragment and ignore
Telegram's parameters, so the chart loads. Check the exact shape Telegram produces on iPhone, Android and desktop.

My call: nothing more in the first version. The site does not load `telegram-web-app.js` (it keeps the site free of
third-party scripts) and does not follow Telegram's theme or back button. It already works as a normal web page inside
Telegram's browser.

### Bot privacy policy page

A page at `/bot-privacy` (and `/ru/bot-privacy`, `/uk/bot-privacy`) in English, Russian and Ukrainian, linked from the bot and set as its privacy
policy in BotFather. The text comes from the bot's spec and the owner reviews it. It's a plain prerendered page in the
site's style, reachable from the bot only (not added to the site's header or footer).

## Testing

- The chart from `/api/chart` equals the site's chart for the same input (reuse the site's reference fixtures in
  `src/lib/astro/__fixtures__`).
- Unknown time, a skipped hour and an ambiguous hour each give the documented answer.
- Without the key every endpoint answers 401 and computes nothing.
- The fingerprint PNG for a fixture chart matches a stored reference image closely (pixel diff with a small tolerance).
- A short link with Telegram's launch parameters added to its fragment opens the same chart as without them.

## Left to the builder

- The exact JSON field names and the error format.
- How the shared code is split so the form, the wheel and the API call the same functions.
- The rasteriser and font handling for the picture.

# Astrocartography

Status: design, 2026-11-24. The owner brought the idea and asked for a plan ("let's plan out astrocartography"). Decisions the owner took are marked "owner". Everything marked "my call" is mine, with the reason, and can be overruled. The questions for the owner are listed under "For the owner".

## Why

The owner's case, in short: astrocartography is a world map of where each planet of a birth chart was rising, setting, overhead or underfoot at the moment of birth, used to choose where to live or travel. Interest is rising (Bloomberg and National Geographic covered it in 2026), the paid tools are small (Maphrodite, $14.99), a chatbot cannot draw it reliably, and people pay around decisions: a chart is read once, while each move or trip is a new question. Demand is not proven; there are no search-volume numbers.

Unlike the paused Big three calculator, which only repeated what the home chart already shows, this is a new thing people search for and share, so it can bring visitors itself.

What the site has already:

- Swiss Ephemeris in the browser (`src/lib/astro/ephemeris.ts`). It can give each planet's position on the sky's equator (right ascension and declination, flag `SEFLG_EQUATORIAL`), the sidereal time (`sidtime`), and altitude above the horizon (`azalt`). Those three are all the line maths needs.
- The birth form, places from GeoNames with population figures (`static/data/places/`, loaded by first letter, as the home form does), short share links (`src/lib/share/short.ts`), the reading flow (`src/lib/server/reading/`), the picture maker (`src/lib/export/`), and the Vedic page as the model for a separate page with its own address (`src/routes/[[lang=lang]]/vedic/`).

## Goals

1. **A separate page** at `/astrocartography` (and `/ru/astrocartography` and so on), with its own title, description and "Questions people ask" in all 13 languages, built like the Vedic page and using the same birth form.
2. **The map**: the visitor's 40 lines (10 planets × rising, setting, overhead, underfoot) on a world map. Tap a line to read what it means.
3. **Check a city**: search a city, see which lines pass near it and how far away they are, and the chart's Rising and Midheaven as they would be there.
4. **Find my places**: pick what you want more of (love, work, calm, creativity, growth) and get a ranked list of cities near the matching lines.
5. **A reading for a city**: the same reading flow as today, written about the visitor in that place.
6. **A picture to share**: the map as an image, through the picture maker.
7. **Paid**, later: a full report for one city, two or three cities compared, "your places for 2027". In the bot for Stars first.

## Steps

My call, so that the first step can go live and be posted about while the rest is built:

- **Step 1: the map.** The page, the form, the map with the 40 lines, a planet filter, line meanings, check a city, links, the entry from the home page, titles, descriptions and questions for search, the sitemap, all 13 languages.
- **Step 2: find my places and the picture.** The theme picker with the ranked city list, the map picture (Download and Share, the incognito variant), the text for your own AI.
- **Step 3: the reading for a city.** A new reading mode, its prompt and request check, the bot entry on this page's result panel, and an interest button for a paid city report (it measures, as the Deep reading button does, and charges nothing).
- **Step 4: paid**, a separate decision once steps 1 to 3 have had visitors: the city report, the comparison and "your places for 2027" for Stars in the bot, which needs a new mode in the bot's API (`src/routes/api/chart-reading/`). Taking money on the site itself is a separate project (payment provider, receipts, tax, refunds) and not part of this design.

## Non-goals

- Parans (the places where two planets are on angles at once, along lines of latitude), local space lines, and maps for a later date (progressed or transit lines). Possible later.
- Chiron, the Node, Lilith and other points on the map. The ten planets only in the first version (my call: 40 lines are already a lot on a phone).
- A map service or map tiles. The map is drawn from a world outline shipped with the site.
- A map for an unknown birth time (see below).
- Compatibility maps (two people's lines together) and Vedic maps.
- Any change to the home chart, the pair view or the Vedic page beyond the entry to this page.

## Anti-goals

- Telling anyone to move. Moving is a big decision. The page keeps the site's "for self-reflection" framing, the texts describe tendencies, and no text calls a place good or bad for the visitor.
- Lines labelled "bad". Saturn, Mars, Pluto and the other demanding lines are described by what they ask of a person, not as dangers.
- Places leaving the browser. No city the visitor looks at is sent anywhere: not to a map service, not to analytics, not to the reading.
- False precision: a map drawn from a birth time the visitor only guessed, without saying what that does to the lines.

## How it behaves

### Where it lives and how people get there

- **One page at `/astrocartography`** (my call). It is the word people search for in English, and most of the other languages use the same word in their own spelling (Astrokartografie, астрокартография, astrocartografía). The title and description in each language lead with that language's usual term and add a plain phrase ("where your planets are strongest on the map"), because many visitors know the idea without the word.
- **The entry from the home page is a question for the owner** (see "For the owner"). The two candidates:
  - **A. A fourth pill** in the switch on the home and Vedic screens ("Natal", "Match", "Vedic", "Map"). Seen by everyone, but the switch then has to fit four labels at 375 px in all 13 languages, which is already tight with three.
  - **B. A row on the result panels** of the home and Vedic charts, beside the bot entry ("Your planets on the world map →"), which opens this page with the chart already cast; plus the footer and a line in the home page's "Questions people ask". Seen only after a chart is cast, by the people the map is for: someone who just entered a birth time. The page itself is still found by search.
  - My recommendation is B, shown in mockups before the owner decides, as with the Vedic entry.
- What was typed carries over between the pages, as it does between home and Vedic (`src/lib/form/draft.ts`). Nothing about the person goes into the address or to the server.

### The form

The same birth form, with no settings block: zodiac, house system and node do not change the lines (my call: the lines come from where the planets really were in the sky, which is the same in the tropical and sidereal zodiac).

**The birth time is required.** If "time unknown" is ticked, the page says that the map needs it, and why: the Earth turns one degree every four minutes, so four minutes of error move every line about 110 km at the equator (about 70 km at 50° north), and an unknown time could put a line anywhere around the globe. It offers the home chart, which works without a time.

Under the time field, one quiet line: "Each 4 minutes of error moves the lines about 100 km." (my call: most people know their time only to the quarter hour, and they should know what that means before they trust a line through a city.)

### The map

- **The projection** is the plain one (equirectangular: longitude across, latitude up, both even), cropped from 60° south to 75° north (my call). In it the overhead (MC) and underfoot (IC) lines are straight north-south lines, as people expect from pictures of astrocartography, and the rising and setting lines are smooth curves. Mercator, which most map apps use, swells the far north and squeezes the lines there.
- **The outline:** Natural Earth land and country borders at the 1:110 million scale (public domain; the `world-atlas` package has it as about 110 KB of TopoJSON, about 30 KB gzipped once reduced to SVG paths). A finer outline (1:50 million, about 550 KB before reduction) is loaded only when the visitor zooms in. The builder decides the exact files; the rule is that nothing is fetched from a map service.
- **Lines:** each planet in its own colour, the same in light and dark theme and readable in both. Rising and overhead lines solid, setting and underfoot lines dashed (my call: two kinds a newcomer can tell apart without a legend for each of the four). The planet's glyph and the line's short name ("♀ AS", "♀ MC") at the ends and where the line enters the view.
- **Near the poles** a planet can stay above or below the horizon all day, so its rising and setting lines stop where that begins. The two curves meet there; the map draws them up to that point and no further.
- **A planet filter:** one chip per planet above the map, all on at first. Tap a chip to show only that planet, tap more to add them (my call: 40 lines on a phone is a tangle; one planet at a time is how people explore).
- **Zoom and pan:** pinch, drag and double tap on a phone; buttons for + and −, and the mouse wheel on a computer. Keyboard: the map can be focused and moved with the arrow keys; every line can also be reached from a list under the map (see below), so nothing depends on tapping a thin line.
- **Tap a line** to open its meaning in the same kind of sheet the chart table's tooltips use: the line's name ("Venus rising"), two or three sentences, and the themes it touches. A line is hard to hit with a finger, so a tap picks the nearest line within about 24 px.
- **The list under the map:** the 40 lines grouped by planet, each opening the same meaning. It is also what a screen reader uses.
- The birth place is not marked on the map (my call: pictures of the map get shared, and the birth place is personal).

### Check a city

- A city search field above or beside the map, using the place search the form has (GeoNames towns of 1,000+ people; coordinates by hand too).
- The answer, for the chosen city: each line within 700 km with its distance, nearest first ("Venus setting · 180 km west"), the line's meaning a tap away; the chart's Rising sign and Midheaven sign as they would be in that city ("In Lisbon your Rising would be Leo"), which is what astrologers call the relocated chart; a plain line when no line is within 700 km.
- The city is marked on the map, and the map moves to it.
- **The birth place is checked first**, on its own, when the map opens (my call: it is already in the browser, and "what is near where I was born" is the first question people have). It is labelled "Where you were born" and is not drawn on the map.

**Distances** (my call; the owner's note said "within a few hundred kilometres"): under 300 km a line is described as strong there, from 300 to 700 km as felt, beyond 700 km it is not listed. Distance is the shortest distance over the Earth's surface from the city to the line.

### Find my places (step 2)

- The visitor picks what they want more of: **love**, **work and recognition**, **calm and home**, **creativity**, **growth and luck**. One or more.
- Each theme is a set of lines, drafted here and checked against the line texts when they are written:

| Theme | Lines |
|---|---|
| Love | Venus rising, setting and overhead; Moon setting; Jupiter setting |
| Work and recognition | Sun, Jupiter and Venus overhead; Sun rising; Saturn overhead (with its note: it rewards hard work) |
| Calm and home | Moon, Venus and Jupiter underfoot; Moon rising |
| Creativity | Venus and Neptune rising and overhead; Moon overhead; Sun rising |
| Growth and luck | Jupiter on all four |

- **The cities:** a separate list of the about 2,000 cities of 300,000 people or more from the same GeoNames data (about 100 KB, about 40 KB gzipped), built by the places script. A score per city from how close each matching line runs (closer counts more, nothing beyond 700 km); the top 20 shown with the lines that put them there and their distances.
- **A region filter** (the whole world, or one continent) and **at most three cities per country** in the list (my call: without these the list fills with Chinese and Indian cities, which have most of the world's large cities).
- Demanding lines are not hidden: when a listed city also sits near Saturn, Mars or Pluto, the city's entry says so, in the same calm words the line texts use.
- The theme chosen goes to analytics; the cities never do.

### Unknown and approximate birth time

- Unknown: no map (above).
- Approximate: in step 1 only the line under the time field. A later option could draw each line as a band ("my time is ±15 minutes"); not in this design.

### The texts

- **40 line meanings** (10 planets × 4 lines), each a name, two or three sentences on what the place brings forward, and the themes it touches. About 520 texts across the 13 languages, the largest piece of work, as the Vedic texts were.
- **The page's own strings:** the heading and lede, the form note, the map's controls and labels, the planet filter, the city check, find my places, the unknown-time message, the title, description and FAQ for search.
- The English texts go to the owner before they are translated. Translations are not checked by native speakers, as with the rest of the site. No long dashes.
- Tone: "for self-reflection", as across the site. Lines describe tendencies; no text tells anyone to move or to stay away.

### The reading for a city (step 3)

- Offered on the city check's result: "Get my reading for this place", with focuses fitting the question: living there, a stay or trip, love, work (my call; the owner adjusts).
- **What is sent:** the computed chart as today, the chart's angles and houses as they would be in that city (the relocated chart), and the lines within 700 km with their distances rounded to 25 km and their side (east or west). **Not the city's name or coordinates.** The model writes "this place"; the page puts the city's name in the reading's heading and anywhere a mark asks for it, the way it puts in people's names today (`src/lib/reading/marks.ts`). This keeps the promise that places never leave the browser.
- What this does not claim: the relocated angles, with the planet positions, let someone with an ephemeris work back to roughly where the city is, just as the positions already let someone work back to the birth moment. Nothing beyond that is sent.
- A new mode in the reading request (`mode: 'place'` beside `single`, `pair`, `question`, `vedic`, `sky`), checked as strictly as the others (`src/lib/server/reading/validate.ts`), its own prompt beside `prompt.ts`, sharing the rate limit.
- Tests as for the other modes: what the prompt must and must not contain (no city name, no coordinates, no advice to move).

### The picture (step 2)

- The map as an image through the picture maker: the 4:5 picture for Instagram and a tall one, with the visible lines, the planet colours and a short legend. No birth place on it. The incognito variant drops the date and time line as the chart pictures do (the lines themselves still encode the birth moment, as a chart picture's positions do; that is unchanged).

### Links

- The page's address with the same short form after the `#` as home and Vedic links (`src/lib/share/short.ts`), so birth data never reaches the server. Settings in such a link are ignored here. Pair links open the empty form.
- A checked city is not put in the link (my call: a shared link should show the map, not where the sender is thinking of moving).

### Analytics

Event names and settings only: `cast` with a mode property for this page, the planet filter, a line opened (planet and line kind), a city checked (no name, no coordinates, no distances), a theme picked in find my places, the reading's mode. `track()` already drops anything that looks like a date or time; a city name would not look like one, so the builder must make sure no city or place name is ever passed to it, and add a test.

## Calculation

Standard and public; the builder confirms each rule with the tests below, not with this list alone.

- For the birth moment: each planet's right ascension α and declination δ (Swiss Ephemeris, `SEFLG_EQUATORIAL`, apparent positions, the planet's real place in the sky rather than projected onto the ecliptic, which is the usual "in mundo" way), and Greenwich apparent sidereal time θ (`sidtime`).
- **Overhead (MC) line:** the meridian where local sidereal time equals α, at longitude λ = α − θ (normalised to −180°…180°). **Underfoot (IC):** λ + 180°.
- **Rising (ASC) and setting (DSC) lines:** at latitude φ, the hour angle H at which the planet is on the horizon satisfies cos H = −tan φ · tan δ. Rising at λ = α − θ − H, setting at λ = α − θ + H. Defined only where |tan φ · tan δ| ≤ 1; past that latitude the planet does not rise or set that day. Sample every 0.5° of latitude, finer near the end, and split where a curve crosses the 180° meridian.
- The horizon is the geometric one, without refraction, as astrocartography programs draw it (the builder confirms with reference maps and writes down the choice).
- **Distance from a city to a line:** the shortest distance over a sphere of radius 6,371 km to the line's points, refined between the nearest samples.
- **The relocated chart:** today's chart calculation with the same moment and the city's coordinates (houses and angles only).

## Tests

- Unit tests for the pure parts: the MC and IC longitudes, the rising and setting curves, where they stop near the poles, the 180° split, distances, the theme scores, the region and per-country limits.
- **Independent checks:** at points on each line, the planet's altitude and direction from Swiss Ephemeris's own `azalt` (on the horizon in the east for rising, in the west for setting, highest in the south or north for MC) and from Astronomy Engine (already a test dependency: `Horizon`), for several invented moments across 1800 to 2399.
- **Reference maps:** a few invented moments compared with an established astrocartography program (candidates: Astro.com's maps, Solar Fire, Astro-Seek), kept as `tests/reference/` keeps its charts, differences of convention written down.
- The analytics test that no place name is ever sent, the reading's request check, and the prompt test.
- By hand at 375 px and 1440 px, light and dark, English and Russian, and on the owner's iPhone through a preview: the map with all lines and with one planet, zoom and pan, tapping thin lines, the list under the map, a city on a line and a city far from any, the birth place check, unknown time, a shared link, all 13 languages' titles and longest strings.

## For the owner

1. **The entry from the home page:** a fourth pill (A) or a row on the result panels plus the footer (B). My recommendation: B, after you see mockups of both.
2. **The address:** `/astrocartography`. Alternatives: `/map`, `/relocation`.
3. **The order:** step 1 (the map, line meanings, city check) goes live first; find my places and the picture come second; the reading third; paid last and separately.
4. **The English line texts:** you read the 40 before they are translated.

## My calls the owner has not looked at closely

1. The ten planets only; no Chiron or Node.
2. No settings on this page; the map is the same for tropical and sidereal.
3. Equirectangular map cropped to 60° S to 75° N.
4. Solid rising and overhead lines, dashed setting and underfoot.
5. A planet filter with all planets on at first.
6. Distances: strong under 300 km, felt to 700 km, beyond that not listed.
7. The birth place checked first but never drawn on the map.
8. Find my places: cities of 300,000 people or more, a region filter, at most three per country.
9. A checked city is not put in the share link.
10. The reading sends no city name or coordinates; the page puts the name in.

## Left to the builder

- Component structure (a map component beside `src/lib/wheel/`, how much of the Vedic page's route it shares).
- The outline files and how they are reduced and loaded.
- The exact colours (checked for contrast in both themes), line widths, labels and animation (keep it calm).
- The city list's build step in `scripts/build-places.mjs`.
- The order of work inside each step. Suggested for step 1: the line maths with its tests, then the map, the city check, the page, the texts in English for the owner, then the languages.

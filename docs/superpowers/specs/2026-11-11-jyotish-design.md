# Vedic chart (Jyotish)

Status: **scaffold**, 2026-11-11. Not approved, nothing is built from this yet. The owner asked whether the site could build charts the Jyotish way, "maybe separately, maybe as an option", and then asked for this document to be scaffolded. Decisions the owner took are marked "owner"; every other choice is marked "my call" with the reason and can be overruled, and the open questions are collected in one list near the end. Once they are answered this becomes the design, a reviewer reads it as the builder would, and then it goes to a plan.

## Why

To be confirmed by the owner. My guess: Jyotish has its own large audience (strong among Russian speakers, the site's second priority language, and it is the main tradition in India), people search for it by its own words ("vedic birth chart", "джйотиш карта онлайн"), and the site already has most of the calculation.

What the site has today:

- The sidereal zodiac with the Lahiri ayanamsa and Whole Sign houses are already settings (`Zodiac`, `HouseSystem` in `src/lib/astro/types.ts`, the flags in `src/lib/astro/ephemeris.ts`), offered in the closed settings block of the form.
- Mean and true node, short share links that carry the settings (`src/lib/share/short.ts`), the on-site reading (`src/lib/server/reading/prompt.ts`).

So the "as an option" version exists already, and that is the argument against it: a Western wheel moved by about 24 degrees is not what someone looking for Jyotish expects, and they would not recognise it as Jyotish. The first testers were also baffled by the three settings there are now; more of them on the Western page would hurt it.

Timing (owner, 2026-11-11): build it now. The owner splits the work: building goes on in the mornings while the owner posts on social media. This reopens the feature set that was closed on 2026-11-08, for this feature.

## Goals (all my calls until the owner confirms)

1. **A separate Vedic mode**, not a setting (owner, 2026-11-11): its own page at `/vedic`, with its own title and description in every language, so it can be linked from posts and found by search. It reuses today's birth form (date, time, place) and the same engine.
2. **The square chart** in place of the wheel: the rashi chart (D1) with the lagna, drawn in the North Indian or the South Indian style, with a switch between the two.
3. **The nine grahas and the lagna** in the table: Sun, Moon, Mars, Mercury, Jupiter, Venus, Saturn, Rahu, Ketu. For each: sign, degree, house, nakshatra and pada, retrograde mark.
4. **Vimshottari dasha**: the current mahadasha and antardasha shown first ("you are in Saturn / Mercury until …"), then the timeline of all mahadashas for the life.
5. **Navamsa (D9)** as a second chart next to the first.
6. **The on-site reading in Jyotish terms**, with the same topics as today (personality, love, work).
7. **Shared links open in Vedic mode**: a link made from a Vedic chart opens the Vedic chart.
8. **All 13 languages** for every new string.

## Non-goals for the first version

- Compatibility in Vedic mode. Left out of this document for now (owner, 2026-11-11).
- Static interpretation texts for the placements. Today's texts in `src/lib/content/texts/<lang>.json` are Western and cannot be reused, and writing a Jyotish set in 13 languages is the most expensive part of the whole idea. The first version relies on the reading. (my call; open question 2)
- Other ayanamsas (Raman, Krishnamurti and so on). Lahiri only, as the engine is set up now.
- More divisional charts than D9, yogas, shadbala, ashtakavarga, panchanga (tithi, karana, yoga of the day), other dasha systems, transits (gochara).
- Hindi or other Indian languages. Worth a separate decision if Indian visitors arrive.
- Any change to the Western chart, the pair view, or the existing settings block. The "Sidereal (Lahiri)" setting stays where it is.

## Anti-goals

- A Western chart with a Vedic label on it: the wheel, the outer planets, orb aspects and Western house systems shown as "Jyotish".
- The Western page getting harder to use: no new choices on it.
- Dates in the dasha timeline shown with confidence they do not have (see "Unknown birth time").

## How it behaves

### Where it lives

Owner, 2026-11-11, on my recommendation:

- **One page, at `/vedic`** (and `/ru/vedic` and so on for the other languages), reached from the home screen by a third entry next to "Natal chart" and "Compatibility".
- **`/jyotish` redirects to it** with a permanent redirect (308, as the old domains do), in every language (`/ru/jyotish` to `/ru/vedic`). Vedic astrology and Jyotish are two names for the same system, so there is one page and either address can be used in a post.
- **Both words in the title and description**, because many visitors do not know the two names mean the same thing: in English along the lines of "Vedic chart (Jyotish)", in Russian "Джйотиш: ведическая карта рождения", and each language in its own usual wording. The word leading the title is the one that language's audience searches for.

Why `/vedic` is the address and not `/jyotish`: in English, and in most of the site's other languages, "Vedic" in its local form is the common search term; "Jyotish" is known mostly to people already familiar with it. Why a page and not a third tab with a `#vedic` address: search engines need a page with its own title, and the Vedic result has a different layout from the wheel page.

How the redirect is made is for the builder; note that host redirects in `vercel.json` are not applied with `adapter-vercel` (see `docs/backlog.md`), so check that a path redirect really works on a preview.

### The form

Today's form without the settings block's zodiac and house system (fixed: sidereal Lahiri, Whole Sign). Whether the node setting (mean or true) stays visible is for the builder to propose; the default stays as on the rest of the site unless the reference software says otherwise.

### The chart

- North Indian style: the diamond layout, houses in fixed places, the lagna on top, sign numbers written in the houses.
- South Indian style: the 4 by 4 square, signs in fixed places, the lagna marked.
- **North Indian is the default**, with a switch to South Indian above the chart; the choice is remembered in the browser. (my call: the owner saw mockups of both on 2026-11-11 and left the choice to me.) Reasons: it is the picture most people recognise as a Vedic chart, so it serves shared pictures and posts better, and its houses sit in fixed places, which is how the reading speaks ("your 7th house").
- Its two weaknesses need care from the builder. Signs are shown as numbers, which a newcomer cannot read: the table under the chart names every sign, and the builder may add a quiet aid (for example the sign's name on tap). The corner houses are tight: the layout must hold four grahas in one corner house at 375 px without overlap.
- The mockups (throwaway, not in the repository) used two-letter abbreviations for the grahas (Su, Mo, Ma …), "As" for the lagna, a tinted first house in the North Indian chart, and sign names in the element colours plus a corner stroke on the lagna's box in the South Indian one. These are a starting point, not decisions.
- D9 is drawn in the same style, smaller or under a tab. To be designed with the mockups.
- Spacing and touch targets as on the rest of the site (44 px, air between groups; checked on phone and desktop).

### The table

One row per graha and the lagna. Columns: name, sign, degree, house, nakshatra, pada. How the grahas and nakshatras are named in each language (Sanskrit names, the familiar planet names, or both) is open question 1.

### Dasha

- First a single line with the current mahadasha and antardasha and when each ends.
- Then the nine mahadashas as a timeline with their start years, the current one marked. Antardashas of the current mahadasha open on tap.
- Layout to be designed with the mockups.

### Unknown birth time

Jyotish leans on the birth time more than the Western chart does. The lagna changes sign about every two hours and the navamsa lagna about every 13 minutes. The dasha dates follow the Moon's exact place inside its nakshatra: each hour of error in the birth time moves every date in the timeline by 3 to 10 months, depending on the nakshatra. The place matters for the lagna and for the time zone; the grahas, nakshatras and dashas depend only on the moment.

The form still allows "time unknown", as today, and the page then shows only what is true for the whole day (owner, 2026-11-11, on my recommendation):

- **Grahas by sign**, as today, with the Moon marked uncertain on a day it changes sign.
- **The chart is drawn from the Moon's sign** as the first house when the Moon stays in one sign all that day (a bit more than half of all days). This is Chandra lagna, a traditional way to read a chart beside the lagna, and the page labels it so. On a day the Moon changes sign: signs only, no houses.
- **The Moon's nakshatra:** a day almost always spans two; both are shown ("Rohini or Mrigashira, depending on the time").
- **No dasha timeline and no D9.** One line says why and invites the visitor to add the birth time. An approximate timeline is not offered: with a day of uncertainty it can be wrong by the whole length of the first period, 6 to 20 years.
- The reading is told the same, as it is today for the Western chart.

### The reading

- The request gets a marker for the tradition, and the prompt gets a Jyotish variant: sidereal signs, Whole Sign houses, nakshatras, the lagna lord, the current dasha, sign-based aspects. Same structure of the answer as today (sections, basis, summary), same languages, same rules about tone and gender.
- **What the reading is told about the dashas** (owner, 2026-11-11, on my recommendation): the lords of the current mahadasha and antardasha, and the time left in each, rounded (years for the mahadasha, months for the antardasha). No dates. The page itself shows the exact dates, which the browser has worked out, next to the reading.
  - Why not the dates: the README promises that the birth date, time and place never leave the browser. Dasha dates are not the birth date, but they are counted straight from the birth moment, so they stay in the browser as well. A model can also misquote or miscount a date; the page cannot.
  - What this does not claim: the request already carries the positions at full precision, and someone with an ephemeris could work the birth moment back from those. That is true today and the dashas change nothing about it.
- Cost: readings are paid from a fixed monthly budget; a second mode means more readings. The existing rate limit applies unchanged.

### Sharing and pictures

- Links: a marker in the short link so it opens in Vedic mode; old links keep working.
- The share picture (`src/lib/export/chartImage.ts`) draws the wheel. A Vedic picture with the square chart is wanted, but may come as a second step. (my call; for the plan to size)
- The text export for AI (`src/lib/export/aiText.ts`): a Vedic variant, or left out of the first version. For the plan to size.

### Analytics

Event names only, nothing about the person: a `cast` property for the mode, the chart-style switch, and the reading's mode.

## Calculation

All of this is standard and public; the builder should confirm each rule against the reference software below rather than trust this list.

- **Zodiac and houses:** sidereal, Lahiri ayanamsa; Whole Sign houses counted from the lagna's sign. Both exist in the engine.
- **Grahas:** the seven visible bodies plus Rahu (the lunar node, mean or true as set) and Ketu (Rahu plus 180 degrees, always retrograde with it). Uranus, Neptune, Pluto, Chiron, Lilith, the Part of Fortune and the Vertex are not shown.
- **Nakshatras:** 27 equal parts of 13°20′ starting at 0° sidereal Aries (Ashwini); each has four padas of 3°20′.
- **Navamsa:** each sign divided into nine parts of 3°20′; the navamsa sign is the count of 3°20′ parts from 0° Aries, taken modulo 12.
- **Vimshottari dasha:** 120 years in the order Ketu 7, Venus 20, Sun 6, Moon 10, Mars 7, Rahu 18, Jupiter 16, Saturn 19, Mercury 17. The first lord is the lord of the Moon's nakshatra (the same order, repeated three times from Ashwini); the part of that first period already passed at birth equals the part of the nakshatra the Moon has already crossed. Antardashas divide each mahadasha in the same order and proportions, starting with the mahadasha's own lord.
- **Year length for dasha dates:** programs differ (365.25 days, the tropical year, 360 days). To be settled by the builder by matching the chosen reference software, and stated on the page if it matters.
- **Aspects (graha drishti):** by sign, not by orb. Every graha looks at the seventh sign from its own; Mars also at the fourth and eighth, Jupiter at the fifth and ninth, Saturn at the third and tenth. Whether the page shows them at all in the first version (they matter mostly for the reading) is for the builder to propose.

## Languages

- New interface strings in `src/lib/i18n/messages/<lang>.ts`, covered by the existing completeness test.
- 27 nakshatra names and the Sanskrit graha names need a spelling in every language's script (Cyrillic, Chinese, Japanese and so on). The usual spelling in each language's own Jyotish literature should be used, not a letter-by-letter transliteration.
- No long dashes in any text, as on the rest of the site.

## Tests

- Unit tests for the pure parts: nakshatra and pada from a longitude (including the borders), the navamsa sign, the dasha sequence and balance at birth, Ketu, sign-based aspects.
- **Reference charts:** a handful of charts compared with established Jyotish software (candidates: Jagannatha Hora, Astro-Seek's Vedic chart), in the style of `tests/reference/`: graha longitudes, lagna, nakshatras and padas, the first dasha lord and the dasha start dates. The differences that are a matter of convention (node type, year length) get written down, as `docs/known-timezone-differences.md` does for time zones.
- `npm run check` and the full suite pass.
- By hand at 375 px and 1440 px, light and dark, English and Russian, on the owner's iPhone through a preview link.

## Open questions for the owner

1. **Names.** Sanskrit (Surya, Chandra, Mangala …), the familiar ones (Sun, Moon, Mars …), or the familiar ones with Sanskrit next to them? My call: familiar first, Sanskrit beside it, nakshatras always by their Sanskrit names.
2. **Reading only, or short static texts too?** For example a few lines per nakshatra of the Moon. My call: reading only at first.

Answered: when to build (now; see "Why"); chart style (North Indian first; see "The chart"); where it lives (own page at `/vedic`, `/jyotish` redirects; see "Where it lives"); unknown birth time (see "Unknown birth time"); what the reading is told about the dashas (see "The reading").

## Left to the builder

To be filled in when the questions above are answered. Expected: the component structure (a square-chart component beside `src/lib/wheel/`), how the Vedic chart type extends `Chart` in `src/lib/astro/types.ts`, the form of the link marker, the reading payload's new fields, and the order of work (calculation and table first, then charts, dasha, reading, sharing).

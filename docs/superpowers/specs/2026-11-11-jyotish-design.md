# Vedic chart (Jyotish)

Status: design, 2026-11-11. Decisions the owner took are marked "owner"; where the owner followed my recommendation it says so. Everything marked "my call" is mine, with the reason, and can be overruled. The list of my calls the owner has not looked at closely is near the end. A reviewer has read this as the builder would (2026-11-11); what that turned up is worked in, and its one question for the owner is answered under "Getting there and back".

A note on words: "Vedic astrology" and "Jyotish" are two names for the same system. This document says "Vedic" for the page and the mode, and uses the Sanskrit terms (graha, lagna, nakshatra, dasha) for the things themselves.

## Why

The owner asked whether the site could build charts the Jyotish way, "maybe separately, maybe as an option", and gave no further reason. My reading: Jyotish has its own large audience (strong among Russian speakers, the site's second priority language), people search for it by its own words ("vedic birth chart", "джйотиш карта онлайн"), and the site already has most of the calculation.

What the site has today:

- The sidereal zodiac with the Lahiri ayanamsa and Whole Sign houses are already settings (`Zodiac`, `HouseSystem` in `src/lib/astro/types.ts`, the flags in `src/lib/astro/ephemeris.ts`), offered in the closed settings block of the form.
- Mean and true node, short share links (`src/lib/share/short.ts`), the on-site reading (`src/lib/server/reading/prompt.ts`).

So the "as an option" version exists already, and that is the argument against it: a Western wheel moved by about 24 degrees is not what someone looking for Jyotish expects, and they would not recognise it as Jyotish. The first testers were also baffled by the three settings there are now; more of them on the Western page would hurt it.

Timing (owner, 2026-11-11): build it now. The owner splits the work: building goes on in the mornings while the owner posts on social media. This reopens the feature set that was closed on 2026-11-08, for this feature. The owner does not know Jyotish and asked for the traditional, natural way to be chosen and explained, not for choices between terms.

## Goals

The scope below was proposed by me; the owner went ahead with it and then decided the points marked "owner".

1. **A separate Vedic mode**, not a setting (owner): its own page at `/vedic`, with its own title and description in every language, so it can be linked from posts and found by search. It reuses today's birth form (date, time, place) and the same engine.
2. **The square chart** in place of the wheel: the rashi chart (D1) with the lagna, in the North Indian and the South Indian style, with a switch between the two.
3. **The nine grahas and the lagna** in a table: Sun, Moon, Mars, Mercury, Jupiter, Venus, Saturn, Rahu, Ketu. For each: sign, degree, house, nakshatra and pada, retrograde mark.
4. **Vimshottari dasha**: the current mahadasha and antardasha shown first, then the timeline of the mahadashas.
5. **Navamsa (D9)** as a second chart.
6. **The on-site reading in Jyotish terms**, with the same topics as today (personality, love, work).
7. **Links**: a link made from a Vedic chart opens the Vedic chart.
8. **All 13 languages** for every new string.

## Two steps

My call, so that the first step can go live and be posted about while the second is built:

- **Step 1:** the page, the form, both chart styles, the table, the dasha block, D9, the reading, links, the redirect, the titles and descriptions for search, all 13 languages.
- **Step 2:** the share picture with the square chart, the text export for the visitor's own AI, and the incognito variants of both. Until then the Vedic result offers "Copy link" only, where the Western result has its Share and Download menus.

## Non-goals

- Compatibility in Vedic mode. Left out of this document for now (owner).
- Static interpretation texts for the placements (owner, on my recommendation). Today's texts in `src/lib/content/texts/<lang>.json` are Western and cannot be reused, and writing a Jyotish set in 13 languages is the most expensive part of the whole idea. The reading covers it. Short texts can be added later if visitors miss them.
- Other ayanamsas (Raman, Krishnamurti and so on). Lahiri only, as the engine is set up now.
- More divisional charts than D9, yogas, shadbala, ashtakavarga, panchanga (tithi, karana, yoga of the day), other dasha systems, transits (gochara).
- Hindi or other Indian languages. Worth a separate decision if Indian visitors arrive.
- Links from a person's Western result to their Vedic one and back. Later.
- Any change to the Western chart, the pair view, or the existing settings block. The "Sidereal (Lahiri)" setting stays where it is. (The home screen's switch does change; see "Getting there and back".)

## Anti-goals

- A Western chart with a Vedic label on it: the wheel, the outer planets, orb aspects and Western house systems shown as "Jyotish".
- The Western page getting harder to use: nothing new on it beyond the third pill in the switch.
- Dates in the dasha timeline shown with confidence they do not have (see "Unknown birth time").

## How it behaves

### Where it lives

Owner, on my recommendation:

- **One page, at `/vedic`** (and `/ru/vedic` and so on for the other languages).
- **`/jyotish` redirects to it** with a permanent redirect (308, as the old domains do), in every language (`/ru/jyotish` to `/ru/vedic`). There is one page, and either address can be used in a post.
- **Both words in the title and description**, because many visitors do not know the two names mean the same thing: in English along the lines of "Vedic chart (Jyotish)", in Russian "Джйотиш: ведическая карта рождения", and each language in its own usual wording. The word leading the title is the one that language's audience searches for.

Why `/vedic` is the address and not `/jyotish`: in English, and in most of the site's other languages, "Vedic" in its local form is the common search term; "Jyotish" is known mostly to people already familiar with it. Why a page and not a third tab with a `#vedic` address: search engines need a page with its own title, and the Vedic result has a different layout from the wheel page.

How the redirect is made is for the builder; note that host redirects in `vercel.json` are not applied with `adapter-vercel` (see `docs/backlog.md`), so check on a preview that the path redirect really works.

The page gets what the home page has for search engines and link previews: title, description, Open Graph tags, the language alternates, in all 13 languages (`src/lib/i18n/head.ts`).

### Getting there and back

- **Three short pills in one row** (owner, 2026-11-11, variant C of `mockups/vedic-home-entry.html`): today's switch on the home screen (`src/lib/form/HomeTabs.svelte`) gets a third pill, and all three labels are shortened so that they fit on a phone. In the mockup: "Natal", "Match", "Vedic"; in Russian "Натальная", "Пара", "Джйотиш". The owner's reason for accepting vaguer words: the third pill is for people who already know what they are looking for and will recognise it; it does not have to explain itself to the others.
- The labels are drafts. The English ones go to the owner before translation; each language uses the word its audience knows for the third pill ("Vedic" or "Jyotish"). All 13 languages must fit at 375 px without being cut; the builder checks every one, and a language that cannot fit gets a shorter word, not smaller type. (my call)
- Screen readers keep today's full names ("Natal chart", "Compatibility") and get a full name for the third pill; only the visible labels are short. (my call)
- This changes two labels on the Western home page in every language. It is the one change to that page this design makes.
- The third pill is a link to `/vedic`, not an in-page tab. The Vedic page shows the same switch with the third pill selected; its other two lead back to `/` and `/#compatibility`. (my call)
- What was typed carries over both ways, so a visitor who filled in the form and then tries the other page does not type it again. The language switch already carries the form (`src/lib/form/draft.ts`); the same idea serves here, and nothing about the person goes into the address or to the server. (my call)
- The language switch on the Vedic page stays on the Vedic page.

**Kept in reserve** (owner: "we might return to that later"): variant A of the same mockup. Today's two-pill switch stays exactly as it is, with its full labels, and one quiet line under it leads to the Vedic page: "Looking for Jyotish? Vedic chart →" (in Russian "Ищешь Джйотиш? Ведическая карта →"), at least 44 px tall; the Vedic page has the same kind of line back. It was my recommendation, because it leaves the Western page's first screen and its labels untouched. Variant B (a second row with one wide pill) was turned down: it pushes the form down for every visitor.

### The form

Today's form, with the settings block reduced to the node (mean or true): zodiac and houses are fixed (sidereal Lahiri, Whole Sign). The node's default is the site's default unless the reference software used for the tests clearly does otherwise; the builder decides and writes down why. (my call)

Before a chart is cast, an empty square chart stands where the home page has its idle wheel. (my call)

### The chart

- **North Indian style:** the diamond layout, houses in fixed places, house 1 on top, sign numbers written in the houses.
- **South Indian style:** the 4 by 4 square, signs in fixed places starting with Pisces in the top left corner and going clockwise, the lagna's box marked.
- **North Indian is the default**, with a switch to South Indian above the chart; the choice is remembered in the browser. (my call: the owner saw mockups of both and left the choice to me.) Reasons: it is the picture most people recognise as a Vedic chart, so it serves shared pictures and posts better, and its houses sit in fixed places, which is how the reading speaks ("your 7th house").
- Its two weaknesses need care. Signs are shown as numbers, which a newcomer cannot read: the table names every sign, and the builder may add a quiet aid (for example the sign's name on tap). The corner houses are tight: the layout must hold four grahas in one corner house at 375 px without overlap.
- The mockups (`mockups/vedic-chart-style.html`) used two-letter abbreviations for the grahas (Su, Mo, Ma …) and "As" for the lagna, a tinted first house in the North Indian chart, and sign names in the element colours plus a corner stroke on the lagna's box in the South Indian one. A starting point, not decisions. Abbreviations in the chart follow each language (my call: Latin letters where the language has no settled abbreviations).
- **D9** is a second chart in the same style and under the same switch, with its own heading that says in plain words what it is. On a phone it comes after the table; on a desktop under the first chart. It shows the navamsa lagna. (my call)
- Layout as in the mockups: on a phone the chart, then the current period, then the table; on a desktop the chart on the left, the period and the table on the right.
- Spacing and touch targets as on the rest of the site (44 px, air between groups; checked on phone and desktop).

### The table

One row for the lagna and one per graha. Columns: name, sign, degree, house, nakshatra with its pada.

Names (owner, on my recommendation):

- **Grahas by their familiar names first, the Sanskrit name beside it:** "Sun (Surya)", "Moon (Chandra)", and so on. A newcomer is not lost, and someone who knows Jyotish sees the words they expect. Rahu and Ketu have no other names.
- **The lagna** is named "Lagna" with the language's word for the rising sign beside it.
- **Nakshatras always by their Sanskrit names** (Rohini, Anuradha): they have no others.
- Signs by the names the site already uses.

### Dasha

- First the block "your period now": the current mahadasha and antardasha, and the date each ends. For example: "Ketu period, Moon sub-period", with "Ketu until Aug 2031 · Moon until Feb 2027" under it. (The figures in the mockups are invented; do not copy them into tests.) The page's words for mahadasha and antardasha are plain ones ("period", "sub-period") with the Sanskrit term available beside them. (my call)
- Then the mahadashas as a timeline: the periods from birth through the 120-year cycle, each with its start year, the current one marked. The antardashas of the current mahadasha open on tap.
- "Now" is the visitor's own clock, worked out in the browser.
- Exact layout is for the builder; the owner checks it on a preview.

### Unknown birth time

Jyotish leans on the birth time more than the Western chart does. The lagna changes sign about every two hours and the navamsa lagna about every 13 minutes. The dasha dates follow the Moon's exact place inside its nakshatra: each hour of error in the birth time moves every date in the timeline by 3 to 10 months, depending on the nakshatra. The place matters for the lagna and for the time zone; the grahas, nakshatras and dashas depend only on the moment.

What the site does today with an unknown time: it casts the chart for 12:00 local time (`src/lib/time/resolve.ts`), shows every position with its degrees, drops the houses, and flags the Moon on every such chart ("may be off by up to 7°"). It does not look at the rest of the day. So the rules below are new calculation and new display, for the Vedic page only: the builder works out the positions at the start and the end of the local calendar day at the birth place and compares them.

The form still allows "time unknown", and the page then says nothing as certain that is not true for the whole day (owner, on my recommendation):

- **Signs:** a graha that is in one sign all day is shown in it. One that changes sign that day (the Moon on a bit under half of all days, the others rarely) is shown with both signs and marked uncertain; the chart draws it in its noon sign with the same mark. Degrees are the noon ones and are marked approximate, as the Western page treats them. (the detail is my call)
- **The chart is drawn from the Moon's sign** as the first house when the Moon stays in one sign all that day. This is Chandra lagna, a traditional way to read a chart beside the lagna, and the page labels it so. On a day the Moon changes sign: signs only, no houses. The South Indian style needs no first house and draws as usual without a marked box; the North Indian style cannot be drawn without one, so on such a day the page shows the South Indian chart and says why. (the last sentence is my call)
- **Nakshatras:** the Moon's is shown as every nakshatra it touches that day: usually two, on a slow day one, on a fast day three ("Rohini or Mrigashira, depending on the time"). The same goes for any other graha whose nakshatra changes that day. Padas are shown only where they are the same all day. (my call)
- **No dasha block or timeline and no D9.** One line says why and invites the visitor to add the birth time. An approximate timeline is not offered: with a day of uncertainty it can be wrong by the whole length of the first period, 6 to 20 years.
- The reading is told the same: houses from the Moon only when the chart is drawn so and named as such, no lagna, no dasha, and the signs and nakshatras that are uncertain named as uncertain.

### The reading

- Offered on the Vedic result as on the Western one, with the same three topics, the same view and loader, the same languages and rules about tone and gender, and the same answer structure (sections, basis, summary).
- The request gets a marker for the tradition, and the prompt gets a Jyotish variant that works from: sidereal signs, Whole Sign houses, the lagna and its lord, nakshatras, sign-based aspects, D9 where it helps, and the current dasha.
- The "basis" under each section (today: placements and Western aspects, looked up by the page) needs Jyotish kinds: a graha's placement with its nakshatra, a sign-based aspect, the current period. How the types grow is for the builder; the rule stays that the model names things and the page looks the figures up.
- **What the reading is told about the dashas** (owner, on my recommendation): the lords of the current mahadasha and antardasha, and the time left in each, rounded (whole years for the mahadasha, whole months for the antardasha, "less than a year" and "less than a month" at the ends). No dates. The page itself shows the exact dates, which the browser has worked out, next to the reading.
  - Why not the dates: the README promises that the birth date, time and place never leave the browser. Dasha dates are not the birth date, but they are counted straight from the birth moment, so they stay in the browser as well. A model can also misquote or miscount a date; the page cannot.
  - What this does not claim: the request already carries the positions at full precision, and someone with an ephemeris could work the birth moment back from those. That is true today and the dashas change nothing about it.
- The server checks a Vedic request as strictly as it checks today's (`src/lib/server/reading/validate.ts`).
- Cost: readings are paid from a fixed monthly budget; a second mode means more readings. The existing rate limit applies unchanged and counts both modes together.

### Links

- The address of a Vedic chart is the Vedic page with the same short form after the `#` that the home page uses (`src/lib/share/short.ts`), so the page itself says which mode to open and birth data still never reaches the server. Zodiac and house system in such a link are ignored on the Vedic page. Old links keep working and keep opening the Western chart.
- Pair links are not understood on the Vedic page; it opens its empty form.

### Analytics

Event names only, nothing about the person: the cast on the Vedic page (a property for the mode on the existing `cast`), the chart-style switch, the reading's mode, and `tab_switch` for the new entry.

## Calculation

All of this is standard and public; the builder should confirm each rule against the reference software named under "Tests" and not trust this list alone.

- **Zodiac and houses:** sidereal, Lahiri ayanamsa; Whole Sign houses counted from the lagna's sign. Both exist in the engine.
- **Grahas:** the seven visible bodies plus Rahu (the lunar node, mean or true as set) and Ketu (Rahu plus 180 degrees). Rahu and Ketu are shown without a retrograde mark when the mean node is used, since it always moves backwards; with the true node the mark follows its motion. Uranus, Neptune, Pluto, Chiron, Lilith, the Part of Fortune and the Vertex are not shown and not sent to the reading.
- **Nakshatras:** 27 equal parts of 13°20′ starting at 0° sidereal Aries (Ashwini); each has four padas of 3°20′. The lagna has a nakshatra and pada as the grahas do.
- **Navamsa:** each sign divided into nine parts of 3°20′; the navamsa sign is the count of 3°20′ parts from 0° Aries, taken modulo 12. Houses in D9 are Whole Sign from the navamsa lagna.
- **Vimshottari dasha:** 120 years in the order Ketu 7, Venus 20, Sun 6, Moon 10, Mars 7, Rahu 18, Jupiter 16, Saturn 19, Mercury 17. The first lord is the lord of the Moon's nakshatra (the same order, repeated three times from Ashwini); the part of that first period already passed at birth equals the part of the nakshatra the Moon has already crossed. Antardashas divide each mahadasha in the same order and proportions, starting with the mahadasha's own lord.
- **Year length for dasha dates:** programs differ (365.25 days, the tropical year, 360 days). The builder settles it by matching the reference software and writes the choice down.
- **Aspects (graha drishti):** by sign, not by orb. Each of the seven visible grahas looks at the seventh sign from its own; Mars also at the fourth and eighth, Jupiter at the fifth and ninth, Saturn at the third and tenth. Rahu and Ketu are given no aspects: sources disagree about them, and counted like the others they would always aspect each other. (my call) They are worked out for the reading; the page does not draw or list them in the first version. (my call: the square chart has no place for aspect lines, and a list means little to a newcomer)

## Languages

- New interface strings in `src/lib/i18n/messages/<lang>.ts`, covered by the existing completeness test: the switch entry, the page's heading and lede, the title and description for search, the chart-style switch, the table headings, the Sanskrit graha names, the 27 nakshatra names, the period block and timeline, the D9 heading, the lines for an unknown birth time and Chandra lagna, and whatever the reading view needs.
- The Sanskrit graha names and the 27 nakshatra names need a spelling in every language's script (Cyrillic, Chinese, Japanese and so on). Use the usual spelling in each language's own Jyotish literature, not a letter-by-letter transliteration.
- The English strings go to the owner before they are translated. The translations are not checked by native speakers, as with the rest of the site (see `docs/backlog.md`).
- No long dashes in any text, as on the rest of the site.

## Tests

- Unit tests for the pure parts: nakshatra and pada from a longitude (including the borders), the navamsa sign, the dasha sequence, balance at birth and the antardashas, the rounding of "time left", Ketu, sign-based aspects, the unknown-time rules (one sign or two; one, two or three nakshatras), a Vedic address opening in Vedic mode, the redirect.
- **Reference charts:** a handful of charts compared with established Jyotish software (candidates: Jagannatha Hora, Astro-Seek's Vedic chart), kept as `tests/reference/` keeps its charts: graha longitudes, lagna, nakshatras and padas, D9 signs, the first dasha lord and the dasha dates. The moments are invented ones typed into the reference software, not anyone's birth (today's `tests/reference/astrocom.json` uses public figures from Astro-Databank; the new charts do not follow it in that). Differences that are a matter of convention (node type, year length, small differences between programs' Lahiri values near a border) get written down, as `docs/known-timezone-differences.md` does for time zones.
- The Jyotish prompt is tested as today's is (`src/lib/server/reading/prompt.test.ts`: assertions on what the prompt must and must not contain, for example no dates and no outer planets), and the request check likewise (`validate.test.ts`).
- `npm run check` and the full suite pass; the Western page's tests pass unchanged.
- By hand at 375 px and 1440 px, light and dark, English and Russian, and on the owner's iPhone through a preview link: both chart styles, a chart with four grahas in a corner house, unknown time on a day the Moon changes sign and on a day it does not, the reading, a shared link, the redirect, typing carried between the pages, and the three pills in all 13 languages at 375 px.

## My calls the owner has not looked at closely

For the owner to skim when approving:

1. Two steps: pictures and the text export come after the page itself is live.
2. What was typed carries over between the home page and the Vedic page, and the Vedic page shows the same three-pill switch.
3. The Vedic form keeps one setting, the node.
4. D9 sits after the table on a phone and under the first chart on a desktop.
5. The page says "period" and "sub-period", with the Sanskrit words beside them.
6. On a day the Moon changes sign and the time is unknown, the page shows the South Indian chart, since the North Indian one cannot be drawn without a first house.
7. Sign-based aspects feed the reading but are not shown on the page.

## Left to the builder

- Component structure (a square-chart component beside `src/lib/wheel/`, the dasha block, how much of the home page's route and `ResultPanel` the Vedic page shares).
- How the Vedic chart is typed beside `Chart` in `src/lib/astro/types.ts`, and the new fields of the reading request and its basis.
- How typing is carried between the two pages.
- How the redirect is made.
- The exact look of the dasha timeline and of D9, the idle square, animation (keep it calm).
- The order of work. Suggested: calculation with its tests, then the page with the table, the charts, the dasha block, the reading, links and the redirect, the languages.

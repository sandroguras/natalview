# Compatibility of two charts (synastry), first version

Status: design, 2026-11-07, revised the same day with the owner's answers (see "Owner's decisions" at the end; they override anything above them). Decisions not taken by the owner are marked "my call" with the reason.

## Why

Many people come to astrology for one question: how do we fit together. Today the site answers only "who am I": one chart, its Big Three, its table, and a ready-made prompt for the visitor's own AI. The paid "Deep reading, year ahead, compatibility" button already counts how many people want more, and compatibility is the part we can give for free with what we have: two charts computed in the browser, the aspects between them, and the same "Ask ChatGPT" hand-off that already works.

It is also the best free growth channel we have. A chart is personal; a pair is social by nature. "Look what our charts say" is sent to exactly one person, who then opens the site with their own chart already in it. And the receiver of any shared chart is one tap away from adding themselves.

## Goals

1. **Under a cast chart, "Compatibility: add a second person".** It opens a second birth form: date, time or "I don't know the birth time", place. Same fields and checks as the first form.
2. **The pair result:** both people's Sun, Moon and Rising; a short summary; a table of the aspects **between** the two charts (whose planet, aspect, whose planet, orb); "Ask ChatGPT about our compatibility" with both charts and a ready-made prompt, with Perplexity, Gemini and Copy text beside it, as today; a topic choice: love, friendship, work.
3. **A link for the pair** (Share and Copy link) that opens both charts at once, with a clear note that it carries the birth data of two people.
4. **Old links keep working exactly as today.** A single-chart link (short or the older base64 one) opens the same chart as before.
5. **All 13 languages** for every new string (en, ru, uk, pl, ro, it, es, pt, fr, de, tr, zh, ja).
6. **Free**, like the rest of the site, inside the existing AGPL project.

## Non-goals (now)

- A bi-wheel (two charts on one wheel). The pair picture shows two wheels side by side, not one on top of the other.
- A paid deep reading of the pair.
- Composite and Davison charts.
- Written interpretations of each cross-aspect (a text library in 13 languages is a content project of its own; the AI hand-off does this job for now).
- House overlays shown on the page (whose planet falls in whose house). They go into the AI text only.
- Names of the two people. They are named by their Sun signs (see "Owner's decisions").
- More than two people; minor aspects; saving pairs or any history.

## How it behaves

**Starting.** Under a cast chart, a full-width button "Compatibility: add a second person" sits after the Download / Share row and before the Deep reading button. It is also in the repeated actions under the chart data table (that copy exists so nobody scrolls back up; my call: the same holds here). Tapping the bottom one scrolls to the panel and opens the form there.

The same button, same words, is on a chart opened from someone else's link (my call: "add a second person" reads right both for "add my partner" and "add myself to the chart I was sent", and one label is one string to translate). This is the receiver's path into the product: open a friend's chart, add yourself, see the pair. No special "invite" link is needed for it.

**The second form** replaces the panel's content, the way "Edit details" brings the form back today. On top: a small heading "Second person" and one line: "Their chart is calculated in your browser. Nothing is stored or sent." Then date, time with "I don't know the birth time", place: the existing `BirthForm` in a second mode (my call: one form, one set of checks, no drift):
- **No settings block.** The second chart always uses the first chart's zodiac, house system and node (my call: aspects between a tropical and a sidereal chart mean nothing, and nobody wants to set this twice). A quiet line names them: "Same settings as the first chart: Tropical, Placidus, mean node."
- The cast button reads "Show compatibility".
- The "why is the button disabled" lines speak about "their" date, time and place, not "your" (new strings).
- A "Cancel" link goes back to the first chart unchanged.

On phones the panel scrolls to the top of the form when it opens.

**The pair view.** After "Show compatibility" the panel shows, top to bottom:

1. *(Only when opened from a pair link)* a caption "Shared compatibility" with both people's date, time and place, one line each, marked A and B.
2. **Big Three of both**, as one small grid: a header row with the chips **A** and **B** (Latin letters in every language, matching the AI text; each chip in its own quiet colour, used again in the table), then rows Sun, Moon, Rising. If a person's time is unknown, their Rising cell says "time unknown". Smaller type than the single chart's Big Three, so two columns fit a 375 px phone; the same flare-in animation, row by row, both columns together.
3. **The summary** (below).
4. **Notes**, one line per person whose time is unknown: "B's birth time is unknown: B's Moon is approximate, B's Rising and houses are left out."
5. **Topic** select (Love, Friendship, Work; **Love** by default, my call: it is why most people come) and **"Ask ChatGPT about our compatibility"**, with the sub-line "both charts + ready-made prompt: Love". Under it, as today: "or Perplexity · Gemini · Copy text", and the same "text copied too" note.
6. **Share** (one full-width button; the drawer is described under "The pair link").
7. Quiet links: "Change second person" (the second form, filled in), "Back to one chart" (drops B, shows A as before), and on a shared pair "Make your own chart".

The Deep reading button is not shown in pair view (my call: the pair panel is long enough, and its label promises the very thing on screen; see open questions).

**The wheel.** Above the wheel, a two-segment switch **A | B** (my call: someone who opens a pair link wants to see their own chart too, and the wheel component already takes any chart). It shows A first. Switching redraws at once, no build animation. The cast strip under the wheel follows it.

**Below the hero**, the data section gets a new first block, "Aspects between the charts", with the count in the corner as today ("23 aspects"), then the cross table. Under it, the existing "Chart data" table for whichever person the switch shows, with the heading "Chart data · A" or "· B". Then the pair actions again (topic, Ask ChatGPT, Share), as the single chart does.

**Leaving.** "Back to one chart", "Edit details" on A (which drops B, my call: editing A changes every cross-aspect, so the pair is recast from scratch anyway), a new single cast, or "Make your own chart" all leave pair view.

## The cross-aspects

New module `src/lib/astro/synastry.ts`, `findCrossAspects(a: Chart, b: Chart)`, next to `findAspects` and sharing its angle list and `separation`. Each result: A's body, B's body, aspect type, orb, and an `approx` flag. Both charts are the ordinary `buildChart` output; nothing in the natal code changes.

**Bodies** (my call): Sun to Pluto, the Node, ASC and MC. Not Lilith, Chiron, Fortune or Vertex: they double the table for little that most people ask about, and Fortune and Vertex depend on the exact time. ASC and MC count only for a person whose time is known (`buildChart` already leaves them out otherwise).

**Generational contacts are left out** (my call): Uranus, Neptune and Pluto with each other (A's Pluto conjunct B's Pluto and the like). For two people of similar age these are near-certain and say something about a generation, not about the pair. Outer planets to personal planets and angles stay.

**Orbs: tighter than the natal ones** (my call: with 13 bodies on each side, natal orbs give a wall of weak contacts; synastry practice uses smaller orbs, and these are about two thirds of ours). A separate table in `aspects.ts`, same columns and the same "a point wins over a luminary" rule as `ORBS`:

| Aspect | Sun or Moon involved | Planets | Node, ASC, MC involved |
|---|---|---|---|
| Conjunction, opposition | 6° | 5° | 3° |
| Trine, square | 5° | 4° | 3° |
| Sextile | 4° | 3° | 2° |

`orbLimit` takes the table as a parameter (natal by default), so there is one rule in one file.

**No applying / separating** (my call): both charts are frozen moments; "applying" between two people means nothing. The cross table and AI text show the orb only.

**Unknown time.** For a person with an unknown time the chart is cast at noon as today, so their Moon can be off by up to about 7°. Aspects to that Moon are kept (Moon contacts are central to compatibility) but flagged `approx`: an "≈" before the orb in the table and "approximate" in the AI text. No angles for that person, no houses for them in the AI text.

**Order:** tightest orb first. All of them are shown (my call: with these orbs a pair has roughly 15 to 35; a "show more" fold would hide the very list people came for).

**The table** (`src/lib/table/CrossTable.svelte`): a real `<table>` with a caption, four columns: **A** (glyph and name), **aspect** (glyph and name; glyph only on narrow screens, with the name for screen readers), **B**, **orb** (`0°42'`, with "≈" when approximate). Column heads carry the A and B chips. Aspect colours by `ASPECT_TONE` as in the natal table; orbs under 1° framed as there. Rows at least 44 px tall on touch screens with comfortable padding; nothing in it is tappable in v1.

## The summary

No server, no LLM, and no aspect texts: so the summary is what we can say honestly from the numbers, in two sentences (my call):

> 23 aspects between your charts: 9 harmonious, 8 tense, 6 conjunctions. The closest: A's Venus trine B's Moon (0°42'), A's Sun square B's Mars (1°10'), A's Moon conjunct B's ASC (1°55').

(Figures illustrative; the format is what is decided.)

- **Counts by aspect type**: trines and sextiles are "harmonious", squares and oppositions "tense", conjunctions counted on their own (they blend, for better or worse). This is the standard simplification and we say no more than it.
- **The three closest contacts among the topic's key bodies**, so the summary changes with the topic (my call: the topic select then visibly does something on the page, not only in the prompt):
  - Love: Sun, Moon, Venus, Mars, ASC.
  - Friendship: Sun, Moon, Mercury, Venus, Jupiter.
  - Work: Sun, Mercury, Mars, Jupiter, Saturn, MC.
  A contact counts if either side is a key body. If fewer than three qualify, the closest overall fill the rest.
- The percentage: see "Owner's decisions", 1.
- No per-person placement blurbs in pair view: each chart's own summary is one switch away on the single chart.

In every language this is two message functions (counts; the closest list) plus the existing sign, body and aspect names. New module `src/lib/content/pair.ts`, `pairSummary(...)`, tested like `chartSummary`.

## The AI text

New `buildPairAiText(a, metaA, b, metaB, cross, topic, m)` in `src/lib/export/pairText.ts`, same shape as `buildAiText`: the prompt in the visitor's language, then the data in English (which AIs read unambiguously). No names: "Person A", "Person B".

**The prompt** (new `aiPair` block in the messages):
- Intro: you are a thoughtful, experienced astrologer; read the two natal charts below (Person A and Person B) and the aspects between them, and explain in plain, warm language how these two people fit together.
- Focus: the topic, worded for a pair: "Love & romance", "Friendship", "Working together" (new `pairTopics`; the single chart's "Work & purpose" does not fit a pair).
- Guidelines: astrology as a tool for reflection, not fate; no verdicts that a relationship is doomed or destined; no medical, legal or financial advice; start with the big picture of both (Sun, Moon, Rising), then the strongest cross-aspects; name the specific contacts behind each point; give strengths and frictions both, with how to work with the frictions; end by inviting follow-up questions.
- One line per person with unknown time: "Person B's birth time is unknown: ignore B's houses, Ascendant and MC, and treat B's Moon as approximate."
- "Answer in <language>" as today (`ai.answerIn`, reused).

**The data:**

```
PERSON A
Born: 1979-08-23 14:30 (UTC+03:00, Europe/Kyiv), Kyiv, Kyiv City, Ukraine, 50.4547, 30.5238
Sun <deg> <sign>, house <n>, in B's house <n>
Moon …
ASC … | MC …

PERSON B
Born: 1992-06-03 07:40 (UTC+01:00, Europe/Lisbon), Lisbon, Lisbon, Portugal, 38.7251, -9.1498
…

Settings (both): tropical zodiac, Placidus houses, mean node

ASPECTS BETWEEN THE CHARTS (Person A's body first, orb)
A Venus trine B Moon (0°42')
A Sun square B Mars (1°10')
A Moon conjunction B ASC (1°55', approximate)
…
```

(Positions illustrative.) Decided:
- **Each person's planets and points** (the full natal list, Lilith, Chiron and the rest included, since the AI may use them), each line ending with the house it falls in **in the other person's chart** when that person's time is known (my call: house overlays are a core of synastry, cost one short phrase per line, and spare us sending both cusp lists).
- **No natal aspects and no house cusps** of either chart (my call: length; the pair reading lives in the cross-aspects).
- **No column padding** (my call: in a `?q=` link every padding space costs three bytes).
- All cross-aspects, tightest first.

**Length.** ChatGPT and Perplexity get the text in `?q=`, and Russian single-chart texts of about 7 KB already work. Ceiling: the encoded ChatGPT link for the test pair below, in Russian, at most **8 KB** (my call: a little room over what is proven, not a leap). A test pins it. If a real pair goes over, the widest cross-aspects are dropped from the **link only** until it fits, with a closing line "(N wider aspects left out; copy the full text for all)"; Copy text and Gemini always carry the full text. My estimate for a typical pair: 6 to 8 KB in Russian, under 4 KB in English.

## The pair link

**Format** (my call): the two short fragments joined by `~`, A first:

```
#1979-08-23_1430_kyiv-703448~1992-06-03_0740_lisbon-2267057
#1979-08-23_1430_kyiv-703448_whole-sign~1992-06-03_x_lisbon-2267057
#1979-08-23_1430_kyiv-703448~1992-06-03_0740_38.7251,-9.1498,Europe/Lisbon_utc+0100
```

- `~` never appears in a short fragment (dates, times, slugs, coordinates, zone names and tokens use digits, letters, `-`, `_`, `.`, `,`, `/`, `+`), is not percent-encoded by browsers, and keeps the link readable.
- **Settings tokens appear only in A's part and apply to both** (the second chart always shares them). B's part may carry only its own hand-set offset (`utc±hhmm`); any other token there makes the link invalid (my call: one meaning per link).
- **Backward compatible by construction:** a fragment without `~` goes through today's `parseShort`, and then the base64 fallback, unchanged. The existing link tests stay as they are, untouched. A pair link opened on an older cached copy of the site fails both parsers and shows the empty form, as any unknown link does.
- **Reading:** `parsePair` splits on the single `~`, parses each part with `parseShort` (B with A's settings), resolves both places. If A's part is broken, it is an invalid link. If only B's place cannot be found, A's chart opens with a note "We couldn't open the second chart from this link" (my call: show what we can).
- A pair opened from a link appears complete at once, without the build animation, as a shared chart does today. The address keeps the pair fragment while pair view is on screen, so a reload brings it back; the language switcher carries it (`onScreen.fragment` holds the pair fragment).
- In `src/lib/share/short.ts`: `encodePair`, `parsePair`, `pairFragment(shareA, shareB)`; `chartUrl` as today. No pair form of the old base64 links.

**The Share drawer in pair view:** replaced by "Owner's decisions", 3 (the single chart's drawer with the pair picture). The original text-only design is kept below for the record.

**The Share drawer in pair view** (my call: text and link only, sent to a person, not a feed):
- **Telegram, WhatsApp, More apps** (the system share sheet) and **Copy link**. No Instagram (no pair image), and **no X, Threads, Facebook or Reddit**: the link carries a second person's birth data, and posting it to a public feed needs their consent, which we cannot check. The owner may want the feeds back for growth; see open questions.
- The post text in the sender's language: "Our charts side by side: Sun in <sign> and Sun in <sign>. Open both:" plus the link (new `pair.post`).
- Always visible in the drawer, in the warning colour, not the faint privacy colour: **"This link carries the birth data of two people. Share it only with the other person."**
- No image and format ticks, no "hide" tick: there is no picture to hide data on.

## Privacy

- **Entering someone else's data.** The second form says, under its heading, that the chart is calculated in the browser and nothing is stored or sent. The share drawer then says plainly that the link holds both people's data. We do not ask for consent in a dialog (my call: a dialog nobody reads is not consent; the right moment is the share, and the warning sits there).
- **Nothing is stored.** No account, no server, no upload; the second person's data lives in the page's memory until the tab is closed or they leave pair view. It is not written to the language-switch draft in `sessionStorage` either (my call: a half-filled second form is not carried across a language switch; the page returns to A's chart; a finished pair is carried by its fragment like any chart).
- **The fragment never leaves the browser** (after `#`), as today, and `scrubUrl` keeps it out of analytics.
- **Analytics** (no birth data, the existing guard applies): new events `pair_start` (second form opened; `place: top|bottom`), `pair_cast`, `open_shared_pair`, `share_pair` (`network`). The existing `ask_ai` and `copy_ai` get `mode: 'pair'` in pair view, with the topic (`friendship` is new). No signs, no counts, no time-known flags.
- **Examples and fixtures** use test data only: 23 Aug 1979 14:30 Kyiv and 3 Jun 1992 07:40 Lisbon (and a no-time variant of the second). Never the owner's data.

## Constraints

- Everything stays in the browser. The second chart is one more synchronous `buildChart` on the already loaded ephemeris; the cross-aspects are 13 × 13 comparisons. No new dependency.
- No change to how a single chart is computed or shown; the single-chart English fixtures in `src/lib/i18n/en-snapshot.test.ts` must not change. Pair fixtures are added, not swapped in.
- Phones: every target at least 44 px (the A | B switch, the topic select, the Share and quiet links, the network buttons); generous spacing is a hard rule for this owner: 8 px steps inside a group, clearly more between groups (Big Three, summary, AI, Share, links), as the single panel does. No horizontal scroll at 375 px, including the cross table.
- Reduced motion and both themes keep working; the A and B chip colours pass contrast in both themes.
- The completeness test enforces all 13 languages for the new `pair`, `aiPair`, `pairTopics` and second-form strings.
- Tests that must exist: cross-aspect bodies and orbs (one case per orb column), the generational rule, no angles and `approx` Moon with unknown time, pair link round trip (city, coordinates, hand-set offset, settings in A only, B with a settings token rejected), every existing single-link test unchanged, the summary's topic choice, the Russian pair link under 8 KB for the test pair, and that no pair event carries birth data.

## Left to the builder

- Exact wording of the new strings within the meaning above, and their translations.
- The chip colours for A and B, and the Big Three grid's type size (the target: two columns at 375 px without wrapping "Sagittarius").
- Component split (a `PairPanel` beside `ResultPanel`, or one panel with a mode), as long as `ResultActions` does not become a tangle of `if pair`; the pair actions may be their own component reusing `aiLinks` and `social.ts`.
- Whether the A | B switch sits above the wheel or under the cast strip.
- Checking that `~` survives link detection in Telegram, WhatsApp, iMessage and Gmail. If any of them cuts the link at `~`, pick another separator before release (nothing is shipped yet, so it is free to change).

## Owner's decisions (2026-11-07)

These replace what the sections above say on the same points.

### 1. A compatibility percentage, as a test

The pair view and the pair picture show one number, "Compatibility 78%" (my call: one overall number, not one per topic, so the picture people send does not depend on a select they may not have touched). It is a test: if it hurts more than it helps, it goes.

New module `src/lib/astro/score.ts`, `compatibilityScore(cross: CrossAspect[]): number`, pure and tested. My call on the formula, tunable in one place:

- **Value of a contact:** trine or sextile +1; square or opposition -1; conjunction +0.5, or -0.5 when either body is Mars, Saturn or Pluto.
- **Weight of a body:** Sun, Moon, Venus, Mars, ASC 2; Mercury, Jupiter, Saturn, MC 1; Uranus, Neptune, Pluto, Node 0.5. A contact weighs the mean of its two bodies, halved when it is `approx`.
- **Tightness:** `0.25 + 0.75 × (1 - orb / limit)`, so an exact contact counts four times a contact at the edge of its orb.
- **Harmony** `h = (Σ value·weight·tightness / Σ weight·tightness + 1) / 2` (0 to 1; 0.5 with no contacts). **Intensity** `i = min(1, Σ weight·tightness / 10)`.
- **Score** `round(40 + 45·h + 13·i)`: from 40 to 98. No pair scores below 40 (my call: a "12%" sent to a partner hurts and says nothing astrology can stand behind) and none reaches 100.
- Tests pin: a pair of only tight trines between personal bodies scores in the 90s; only tight squares scores in the 40s; no contacts scores 63 (`40 + 22.5`, rounded half up); `approx` contacts weigh half; the result is always an integer from 40 to 98.

The summary's first sentence becomes "Compatibility 78%: 23 aspects between your charts, 9 harmonious, 8 tense, 6 conjunctions."; the closest-contacts sentence stays as specified.

### 2. People are named by their Sun signs

No names and no bare "A" / "B" on screen: each person is shown by their Sun sign, the pair as "Gemini and Virgo" ("Близнецы и Дева"). The switch above the wheel, the Big Three column heads, the cross table's column heads and the picture use the sign glyph and name. If both Suns share a sign, the labels become "Gemini 1" and "Gemini 2" (my call). Internally, in the link and in the AI text the two stay A and B; the AI text adds the sign: "Person A (Sun in Gemini)".

The A and B chips keep their two quiet colours, now around the sign name.

### 3. The pair picture: two wheels and both Big Threes

The pair view gets the single chart's Download and Share, with a pair picture, built like the single one (`buildPairSvg` and `buildPairInstagramSvg` in `src/lib/export/pairImage.ts`, light colours, PNG at most 700 KB):

- **Standard:** the title "Compatibility" and the pair ("Gemini and Virgo") in the top-left corner, the percentage large beside it; the two wheels side by side, each with its sign label; the Big Three of both as a two-column grid; the three closest contacts; the settings line and the footer with the site address.
- **4:5 for Instagram:** title, pair and percentage; the two wheels; the Big Three grid. No contacts list.
- **No dates, times or places on the pair picture** (my call: it would print a second person's birth data on a picture meant for feeds; the wheels show the charts anyway).

**Share in pair view** is the single chart's drawer: the format (Standard or 4:5), every network, Copy link and Download image; each share hands over the picture and the pair link where the network takes one, exactly as `planShare` does for one chart. My call, as the owner did not choose: the same networks as a single chart, including public feeds, because the picture carries no birth data; the link does, so the drawer's note stays in the warning colour: "This link carries the birth data of two people." This replaces the text-only drawer and the `pair.post` text described above.

### 4. The paid button loses "compatibility"

The fake-door button now reads "Deep reading, year ahead" in all 13 languages (its `deep` texts and any title or analytics label that names compatibility). The owner will revisit its wording later, possibly for readings by real astrologers.

### 5. A serious test before release

Besides the unit tests listed under Constraints:
- The cross-aspects of the test pair (23 Aug 1979 14:30 Kyiv and 3 Jun 1992 07:40 Lisbon) are checked by an independent computation in the test (plain angular differences of the two charts' longitudes), so the module can not agree with itself by construction.
- English pair fixtures: the pair summary, the pair AI text and both pair pictures, recorded once and pinned like the single-chart ones.
- A browser run at 375 px and on desktop, in both themes: the second form, the pair view, the switch, the cross table, Share and Download.
- A Vercel preview for the owner's iPhone before "Merge and deploy".

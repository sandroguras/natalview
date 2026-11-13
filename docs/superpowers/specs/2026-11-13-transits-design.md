# Transits: your sky on your chart

Status: design, 2026-11-13. Written from a mockup session with the owner. The owner's decisions are listed under "Owner's decisions" and override anything else here. Everything marked "my call" is the designer's choice, with the reason, and is open to change.

Mockup: `mockups/transits.html` (open it in a browser; the top section "Your pick" is the design, the three cards below it are the rejected first ideas, kept for comparison). The chart in it is invented (17 March 1994, 08:40, Berlin); the sky is real, from Swiss Ephemeris.

## Why

Everything NatalView does today is a one-time visit: you cast your chart, read it, share it, and there is no reason to come back. Astro-Seek, the biggest free chart site, puts forecasting right after the birth chart ("Transit chart", "Personal transit calendar", "Solar return"), because "what is happening in my chart now" is the question people return with.

Transits answer it: where today's planets stand compared with the planets of your birth. The slow ones (Jupiter to Pluto) touch a natal point for months, so a visitor can see what is active, when it peaks, and what is coming.

This is item 1 of the roadmap the owner approved on 2026-11-13 (then: Sade Sati on the Vedic page, a calendar file of your year, Ascendant and Moon sign pages, solar return, a retrograde calendar, relocation). The calendar file (item 3) will reuse this feature's transit calculation, so the calculation should not be tied to the page.

## Goals

1. On the **Natal** view of a single chart, a switch under the wheel: **Birth chart** / **With today's sky**.
2. With the sky on: today's planets as an **outer ring** around the wheel, a **date with a slider** right under the switch, a **Your sky** block in the panel, a **12-month timeline** of the slow transits, and a **reading of your sky on the chosen date**.
3. The **Birth chart** state is exactly today's page: the same wheel, the same panel, the same pictures and links.
4. Calculated in the browser like the chart itself; nothing about the visitor is stored or sent, except the chart data a reading already sends (plus the sky, see "Reading").
5. All 13 languages for every new visible string.

## Non-goals (now)

- Transits in **Match** (the pair view) or on the **Vedic** page. Sade Sati is its own roadmap item.
- Transits in **pictures** (Download, Share, Instagram) and in **links**: the switch and the date are never saved in a link or a picture (my call: a picture of a passing day ages fast, and the plain chart stays the thing people share).
- The fast planets in the list or timeline (Sun to Mars, the Moon): they are on the ring, but their contacts last hours or days and would crowd the list. The Moon gets its own line instead (see "Your sky").
- Secondary progressions, solar returns, the calendar file: later roadmap items.
- Changing the paid "Deep reading, year ahead" button: it stays as it is, measuring interest.
- Anything in the Telegram bot. A forecast subscription there is a separate, private piece of work.

## Anti-goals (would make this a failure even if it works)

- The default chart page looking or behaving differently from today when the switch is off.
- A cluttered wheel: the ring must read as a quiet outer layer, not a second chart fighting the first.
- Predictive, fearful wording ("a hard year", "danger"). Same tone rules as the reading: self-reflection, not fate.
- A wrong date or planet position anywhere on screen. Every number comes from the ephemeris, never from the AI.

## How it behaves

### The switch

Directly under the wheel, centered: a two-part pill switch in the style of the Natal / Match / Vedic switch, **"Birth chart"** and **"With today's sky"** (the second with a small gold dot in front). Each part is at least 44 px tall.

- Every chart opens on **Birth chart** (owner's decision). Nothing changes on the page until the visitor turns the sky on.
- The switch is shown only on the Natal view of a single chart: not in Match, not on the Vedic page.
- Its state is not remembered across charts, reloads or links (my call). A new cast, Edit details, opening a shared link or switching language returns to Birth chart and today.
- With an **unknown birth time** the switch is still there; see "Unknown birth time".

### The ring

With the sky on, the wheel gains an outer ring outside its current outer edge, drawn in the wheel's own language. The mockup has no angle degrees, but the real wheel writes the ASC, DSC, MC and IC degrees on an arc just outside its outer circle (about r 501 to 527, `degreeArc` in `Wheel.svelte`). Those stay where they are, and the ring goes outside them (my call; values in the wheel's 1000×1000 units, to be fine-tuned on the prototype):

- a faint band (gold at about 7% opacity) between radius about 532 and 592, framed by thin lines at both edges;
- each transit planet as its glyph in gold (`--metal`), at radius about 562, with a short tick across the band's inner edge at its exact longitude; glyphs that would collide are spread apart like the natal ones (`spreadLabels`, gap about 11°);
- a small "R" in the hard-aspect red beside a planet that is retrograde on that day;
- the ten planets, Sun to Pluto (no Node, Lilith or Chiron on the ring; my call, to keep it quiet).

The wheel's viewBox grows to fit the ring (about −104 to 1104), while the wheel element keeps its size on the page, on phones and computers alike (my call: the layout around it does not move when the switch is flipped). So the natal wheel draws about 17% smaller while the sky is on; its glyph sizes in wheel units stay as they are. The owner judges this on the preview; if it reads too small on a computer, the wheel column may grow there instead.

**The selected transit's laser line** starts at the transit planet's tick on the band's inner edge.

**A selected transit** (see "Your sky" and "Timeline") is drawn as a laser line from the transit planet's tick to the natal point it touches, in `--laser` with the wheel's glow filter: solid for a conjunction, dashed for the other aspects. The two glyphs it joins get a soft laser halo; the other natal glyphs and the natal aspect lines dim to about half. With nothing selected, nothing is dimmed.

**Animation**: turning the sky on builds the ring in the wheel's style (band and frame lines drawn in, glyphs arriving, the laser line last); turning it off removes it. Moving the date does not animate: the ring follows the slider instantly. The build is tuned on a slider prototype with the owner before it goes into the component (owner's habit from the Vedic chart), and `prefers-reduced-motion` skips it. A chart page plays its build once per tab today ("natal-built"); the ring's build plays each time the sky is turned on (my call, it is short).

### Date and slider

Directly under the switch, only while the sky is on (owner's decision: "right below the wheel"):

1. **The date**, centered, in the serif display face: the full date in the page's language ("Friday, 13 November 2026", via `Intl.DateTimeFormat`), and under it a small line: "Today", or how far it is: "12 days from now", "4 months ago" (`Intl.RelativeTimeFormat`, in days under 60 days, months after; my call).
2. **The slider row**: a 44 px "‹" button, the slider, a 44 px "›" button. ‹ and › move one day; dragging moves through the whole range. Under the slider, the two ends of the range as short month and year, in the faint mono style.
3. **Two buttons** side by side: **Play** (turns into **Pause** while playing) and **Today**.

Rules (my calls unless marked):
- **Range**: from 12 months before today to 24 months after today, in whole days. ‹ and › stop at the ends.
- **Time of day**: "today" is the visitor's current moment; another day is the same clock time that many days away. So "Today" matches the sky right now, and stepping a day moves the Moon about 13°.
- **Play** advances two days every 60 ms (a year in about 11 seconds), and stops at the end of the range. Any touch on the slider, ‹, › or Today stops it.
- The slider is a native range input with an accessible name ("Date") and the date as its spoken value; arrow keys move a day, Page Up/Down a month.
- The page's other sections never re-render the slider itself while it is dragged (a re-render under the finger breaks the drag; the mockup keeps the slider outside the parts it redraws).

On a computer the date and slider sit under the switch in the wheel's column, as wide as the switch area (max about 420 px). On a phone they come right after the switch, before the panel.

### The panel

**Birth chart**: the panel is exactly today's (owner's decision): pills, chart line, Big Three, summary, Reading focus (Personality, Love & relationships, Work & purpose), "Get my reading / written here, just for you: …", the privacy line, Download and Share, Compatibility, Deep reading ($3), Make your own chart, Edit details.

**With today's sky**: from the top, the pills, the chart line and the Big Three stay. Then a divider and the **Your sky** block takes the place of the summary and the reading:
- the label **YOUR SKY** (the panel's small gold caps);
- the **Moon line**: "Moon in ♑ Capricorn, your 8th house" (the sign glyph in its element colour; without a birth time, just "Moon in ♑ Capricorn");
- **STRONGEST ON THIS DAY**: up to four transit rows (see below), or "No big transits on this day. A quiet stretch.";
- on phones only, **THE NEXT 12 MONTHS**: the timeline (see below);
- the **Reading focus** select and the reading button (see "Reading");
- the privacy line, and every action below it exactly as in the Birth chart state.

On a computer the timeline is its own box under the panel, labelled **THE NEXT 12 MONTHS**, shown only while the sky is on.

**The second action block under "Chart data"** (the page repeats the reading button, Download and Share there, `ResultActions place="bottom"`, so nobody scrolls back up) follows the same switch (my call): with the sky on it offers the sky reading (Overall / Love / Work, "for your sky on …"), with it off the natal reading. One page never shows two reading buttons for different things.

**Readings are kept per state** (my call): the natal topic and the sky topic are separate selections, and readings written in one state survive a trip to the other and back (sky readings per date and topic). Turning the sky on or off, or moving the date, never clears a reading; changing the chart clears all of them, as today. Today's session clears every reading when its context changes, so the builder splits or keys it accordingly.

**A transit row** (at least 56 px tall, tappable):
- left: three glyphs: the transit planet in gold, the aspect in its colour (soft blue for sextile and trine, hard red for square and opposition, dim for conjunction), the natal point in ink ("AC" / "MC" in small caps for the angles);
- middle: the name, e.g. **"Uranus on your Ascendant"**, **"Saturn squares your Sun"**; under it, dim, a meaning line, e.g. "sudden change in how you come across", and the span: "Sep 2026 to Mar 2028 · exact 20 May" (the next exact day in gold; if every exact day has passed, "was exact 4 Oct");
- right: a short closeness bar (full when exact, empty at the edge of the orb).

Tapping a row selects it (soft gold background) and draws its laser line on the wheel. The first row is selected when the sky turns on and whenever the date changes (mockup behaviour; my call).

### Timeline: the next 12 months

A small chart of the slow transits that are active at any time in the 12 months starting on the chosen date (owner's decision: "A plus C's timeline"):
- a header row of 12 month initials from the chosen month on (`Intl`, narrow month names), with thin month lines;
- one row per transit (at most 7, sorted by start; my call), 44 px tall: the three glyphs on the left, a rounded bar from start to end, and a 2 px gold mark on each exact day;
- a dashed laser-coloured line at the start: the chosen date;
- under the rows, the selected transit written out: name, meaning, span.

Tapping a row selects it and shows its laser line on the wheel (the ring stays as it is; selecting in the timeline clears the selection in the list and the other way round). A transit that is not yet within orb on the chosen date is still drawn on the wheel from where the transit planet is that day.

### Reading: your sky on the chosen date

Owner's decision: the first build includes a reading, and it is about the **chosen date**.

- **Button**: "Get my reading", sub-line **"for your sky today"** or **"for your sky on 21 October 2027"** (my wording; the owner said wording can be discussed). Same primary button as today.
- **Reading focus** in the sky state: **Overall**, Love & relationships, Work & purpose (my call: "Personality" means something else here; "Overall" is a new string).
- The reading opens in the existing reading view (full-screen sheet on phones, centered column on desktop), with the title "Your sky · <date>" (the date is shown on the page only, never sent).
- Same rules as today's reading: streamed section by section, nothing kept, copy and save as .txt, other topics as buttons at the end, the same rate limit and kill switch, the same tone rules. Readings already written stay in the page's memory per date and topic; changing the chart clears them.
- Length: about 600 to 800 words, 4 to 5 sections and a summary (my call: one day's sky is a narrower subject than a whole chart).

How it is built: see "Reading request".

### Unknown birth time

- No houses, no Ascendant or Midheaven in the natal chart, so: the Moon line has no house, and the angles are not targets.
- **The natal Moon is not a target either** (my call): without a birth time it may be off by up to 7°, far more than the orbs, so its spans and exact days could simply be wrong. It is still drawn on the wheel as today.
- Everything else works the same.

### Sidereal charts

If the chart's settings use the sidereal zodiac (Lahiri), the transits are sidereal too, and **aspects compare sidereal with sidereal** (my call, the usual practice in sidereal and Vedic astrology, and what Sade Sati will need): the natal positions keep the ayanamsa of the birth moment, the transit positions use the ayanamsa of the chosen moment, as the ephemeris already gives them. The ayanamsa grows about 0.014° a year, so this is not the same as comparing tropical positions: for a 30-year-old chart every angle shifts by about 0.4°, enough to move exact days of the slowest planets by weeks. A tropical chart compares tropical with tropical. The calculation module therefore takes the chart's zodiac and compares positions within it.

## The calculation

All in the browser, with the site's existing Swiss Ephemeris (`src/lib/astro/ephemeris.ts`), in a module that does not depend on the page (the calendar file will reuse it). My calls unless marked:

- **Ring**: Sun, Moon, Mercury, Venus, Mars, Jupiter, Saturn, Uranus, Neptune, Pluto at the chosen moment, with retrograde from the speed.
- **Transits for the list and the timeline**: transit planets Jupiter, Saturn, Uranus, Neptune, Pluto; natal targets Sun, Mercury, Venus, Mars, Jupiter, Saturn, and with a birth time the Moon, the Ascendant and the Midheaven; aspects conjunction, sextile, square, trine, opposition.
- **Orbs**: 2° for Jupiter and Saturn, 1.5° for Uranus, Neptune and Pluto.
- **Spans**: sample once a day; a transit is active on days inside the orb. Passes of the same transit less than about 220 days apart (a retrograde loop) join into one span from the first day in orb to the last.
- **Exact days**: the days where the orb reaches a local minimum below 0.3° within a span (there can be up to three in a retrograde loop).
- **Strongest on this day**: the transits in orb on the chosen day, ordered by closeness relative to their orb, first four.
- **Moon line**: the transit Moon's sign and the natal house it falls in.
- **Performance**: about 5 planets × 1,100 days of positions for the whole slider range, computed once when the sky turns on (the mockup does the same in a page without trouble). If it costs more than about 100 ms on a phone, compute in steps or in a worker (builder's call).

**Checks**: unit tests compare transit positions with the existing JPL Horizons fixtures, and exact days for a few invented charts with Swiss Ephemeris at a finer step (a bisection to the minute should land on the sampled day).

## Texts

All in 13 languages, dash-free (the owner reads Russian; same rule as all copy).

New strings (wording mine unless marked):
- switch: "Birth chart", "With today's sky";
- date line: "Today"; the relative forms come from `Intl.RelativeTimeFormat`;
- slider: "Date" (accessible name), "Previous day", "Next day", "Play", "Pause", "Today";
- panel: "Your sky", "Moon in {sign}, your {house} house" (ordinal per language), "Strongest on this day", "No big transits on this day. A quiet stretch.", "The next 12 months", span "{start} to {end}", "exact {day}", "was exact {day}";
- transit names: one pattern per aspect per language ("{transit} on your {natal}", "{transit} squares your {natal}" …), with the natal point names in whatever form the pattern needs in that language (Russian, Ukrainian and Polish need cases; the builder may store a separate name form per pattern). If a language cannot make a clean sentence, use the plain form "{transit} · {aspect} · {natal}" there;
- meaning lines: one short theme per transit planet (Jupiter: growth and luck; Saturn: tests and structure; Uranus: sudden change; Neptune: dreams and fog; Pluto: deep change) and one area per natal point (Sun: who you are; Moon: your feelings; Mercury: how you think and talk; Venus: love and money; Mars: drive and anger; Jupiter: your luck; Saturn: your duties; Ascendant: how you come across; Midheaven: career and reputation), joined by a per-language pattern ("{theme} in {area}");
- reading: "for your sky today", "for your sky on {date}", "Overall", the view title "Your sky · {date}".

## Reading request

A new reading mode next to `single`, `pair` and `vedic` in `src/lib/reading/types.ts`:

- `mode: 'sky'`, `topic: 'overall' | 'love' | 'work'`, `locale`, `chart` (today's `ChartPayload`, unchanged), and `sky`:
  - `daysFromToday`: a whole number, the chosen date relative to the visitor's today (my call: like the Vedic reading, no calendar date is sent);
  - `transits`: the ten ring planets: id, longitude, retrograde, and the natal house they fall in (null without a birth time);
  - `contacts`: the active slow transits on that day: transit id, natal id, aspect, orb, applying or separating, and in whole months: since the span started, until the next exact day (or null), until the span ends;
  - `coming`: up to five slow transits starting within the next 12 months: transit, natal, aspect, months until start.
- The server checks it strictly like the other modes (known ids, ranges, bounded counts) and builds the prompt itself from it (a new `src/lib/server/reading/skyPrompt.ts` beside `prompt.ts` and `vedicPrompt.ts`). No free text, as today.
- **Basis line**: sections name what they rest on; a transit contact is a new kind of basis reference (transit planet, aspect, natal point) that the page draws as the gold transit glyph, the aspect glyph and the natal glyph, looked up from the request it sent. A reference that is not in the request is dropped, as today.
- The model, effort, structured output, streaming and limits stay as they are for the other modes. The Telegram bot's `/api/chart-reading` is not touched.
- The privacy line under the button stays true as written (the chart's planet positions are sent); the builder checks it in all 13 languages.

## Analytics

New events (no dates, no birth data; the existing guard applies):
- `sky_on`: the switch turned to "With today's sky";
- `sky_move`: once per page visit, the first time the date leaves today (prop: `way`: slider, step or play);
- `sky_pick`: a transit row or timeline row tapped (prop: `from`: list or timeline);
- the existing `reading_request`, `reading_done`, `reading_fail`, `reading_save` get `mode: 'sky'`.

## Where things live

- the switch, date and slider under the wheel: the result area of `src/routes/[[lang=lang]]/+page.svelte` (a new component beside `Wheel.svelte`);
- the ring and the laser line: `src/lib/wheel/Wheel.svelte` gains the ring as an option;
- the Your sky block and the timeline: new components in `src/lib/result/`, swapped into `ResultPanel.svelte` while the sky is on;
- the calculation: a new module under `src/lib/astro/` (e.g. `transits.ts`), page-free;
- the reading: `src/lib/reading/` (types, payload), `src/lib/server/reading/` (validate, skyPrompt), `src/routes/api/reading/+server.ts`.

The builder may organise this differently; the module boundary for the calculation is the part that matters.

## Testing

- Unit (vitest): transit positions against the Horizons fixtures; spans, exact days, orbs and the retrograde-loop join on invented charts; the "strongest" order; unknown time drops the angles and the Moon's house; sidereal settings; payload building and server validation for `mode: 'sky'` (bad ids, out-of-range numbers, oversize lists refused); the sky prompt built from a sample; i18n completeness; `ANALYTICS_EVENTS`.
- In a browser, phone (iPhone 17 Pro simulator) and desktop, both themes: the default page identical to today with the switch off; the ring, the slider (drag, ‹ ›, Play, Today), the list and the timeline with taps and laser lines; 44 px targets and the spacing between groups; the ring build animation watched, not judged from code.
- Sample sky readings in a few languages, with the owner reading Russian; the timing of a Russian reading.
- A Vercel preview for the owner's phone, as for every change.

## Calls made after the review

A builder read this design before it was handed over and raised four points; all four were settled as my calls, written into the sections above:
- **Sidereal charts** compare sidereal with sidereal (each position with the ayanamsa of its own moment), not tropical with tropical.
- **Unknown birth time**: the natal Moon is not a transit target (it may be off by up to 7°).
- **Ring placement**: outside the angle degrees the wheel already writes around its edge; the wheel element keeps its size, so the natal wheel draws about 17% smaller with the sky on.
- **The bottom action block** follows the switch like the panel; natal and sky readings are kept separately, so flipping the switch never throws a reading away.

## Owner's decisions

- Layout **A plus C's timeline** (from the mockups): transits live on the Natal view under a switch, not in a fourth pill ("Now") and not on a separate page.
- The **date slider** with ‹ ›, Play and Today is part of the design, **right below the wheel** (under the switch).
- With **Birth chart** selected, the right panel is today's default panel; the Your sky block appears only with the sky on.
- The first build includes a **reading for the selected date** ("Get my reading" with a sub-line naming the date; wording open to discussion).
- Roadmap order after this: Sade Sati, the calendar file, sign pages, solar return, retrograde calendar and Venus animations, relocation.

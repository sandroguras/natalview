# Compatibility (Synastry) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Under a cast chart, "Compatibility: add a second person" opens a second birth form and shows the pair: a test percentage, both Big Threes, the aspects between the charts, a pair prompt for the visitor's AI, and a pair picture (two wheels) shared like a single chart.

**Architecture:** Pure modules first (cross-aspects, score, labels and summary, pair link, pair AI text, pair picture), each unit-tested with the test pair. Then the Share drawer is lifted out of `ResultActions` so a new `PairActions` can reuse it, the birth form gains a "second person" mode, and the page gains a pair state (`PairPanel`, `CrossTable`, an A | B switch). Nothing in how a single chart is computed or drawn changes.

**Tech Stack:** SvelteKit (adapter-static), Svelte 5 runes, TypeScript, Vitest, swisseph-wasm, UPNG.js.

**Spec:** `docs/superpowers/specs/2026-11-07-compatibility-design.md`. Its last section, "Owner's decisions (2026-11-07)", overrides the sections above it.

## Global Constraints

- Work on branch `feat/compatibility`, cut from `main`, with `docs/compatibility-spec` merged into it first (`git merge --no-ff docs/compatibility-spec`). Commit as `Guras <sandro.guras@pm.me>`: `git -c user.name=Guras -c user.email=sandro.guras@pm.me commit …`. End every commit message with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Test data only: A = 23 Aug 1979 14:30 Kyiv (GeoNames 703448, 50.4547, 30.5238, Europe/Kyiv, UTC+3 that day, so `julianDayUT(1979, 8, 23, 11.5)`); B = 3 Jun 1992 07:40 Lisbon (2267057, 38.7167, -9.1333, Europe/Lisbon, UTC+1, `julianDayUT(1992, 6, 3, 6 + 40 / 60)`, as `FIX_DATE`). The no-time variant of B is the same day with `timeKnown: false` (noon). Never any real person's birth data.
- No birth data, signs, counts or scores in analytics events.
- All 13 languages (en, ru, uk, pl, ro, it, es, pt, fr, de, tr, zh, ja) get every new string in the same commit that adds it; `src/lib/i18n/completeness.test.ts` must stay green. Russian, Ukrainian and Polish plurals use `Intl.PluralRules` as `table.counts` does.
- The single-chart English fixtures in `src/lib/i18n/__fixtures__/` must not change. Pair fixtures are new files.
- Phones: every interactive target at least 44 px (2.75rem under `pointer: coarse`); 8 px steps inside a group, clearly more between groups; no horizontal scroll at 375 px.
- Both themes and `prefers-reduced-motion` keep working. The A and B chip colours pass contrast in both themes.
- The pair picture prints no dates, times or places. Pictures are PNG at most 700 KB (`svgToPng`, as today).
- Labels on screen are Sun signs, never "A"/"B"; the link and the AI text keep A and B.
- Run `npm test` and `npm run check` before every commit; both must be clean.

## Review Focus

1. Both people with the same Sun sign: labels must read "Gemini 1" / "Gemini 2" everywhere (switch, Big Three heads, table heads, picture, summary). Pinned in Task 4.
2. A pair link where only B's place can't be found: A's chart opens with the note `pair.linkPartial`, not an error page. Pinned in Task 10.
3. B with unknown time and A with known time (and the reverse): no ASC/MC contacts for the unknown side, `approx` Moon contacts, Rising cell "time unknown", the AI text's unknown-time line names the right person. Pinned in Tasks 2, 4 and 6.
4. Switching language while the pair is on screen keeps the pair (fragment carried by `onScreen.fragment`); a half-filled second form is dropped. Pinned in Task 10.
5. Old single links (short and base64) open exactly as before. Pinned in Task 5 by leaving `short.test.ts` and `link.test.ts` untouched and adding a guard case.

---

### Task 1: The paid button loses "compatibility"

**Files:**
- Modify: `src/lib/i18n/messages/*.ts` (all 13): `buttons.deep`, and any `deep.*` text that names compatibility
- Test: `src/lib/i18n/locales.test.ts`

- [ ] **Step 1: Write the failing test** in `locales.test.ts`:

```ts
it('the paid button no longer promises compatibility (owner, 2026-11-07)', async () => {
	const words = /compatib|kompatib|kompatyb|zgodno|dopasow|совмест|сумісн|uyum|相性|合盘|配对/i;
	for (const l of LOCALES) {
		const m = await loadMessages(l);
		expect(m.buttons.deep, l).not.toMatch(words);
		expect(JSON.stringify(m.deep), l).not.toMatch(words);
	}
});
```

- [ ] **Step 2:** `npx vitest run src/lib/i18n/locales.test.ts` → FAIL (English "Deep reading, year ahead, compatibility").
- [ ] **Step 3:** English `buttons.deep` = `'Deep reading, year ahead'`; each language drops its compatibility word and the comma before it, nothing else. Same for any `deep.*` text that names it.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5: Commit** `feat(i18n): the paid button no longer promises compatibility`.

### Task 2: Cross-aspects between two charts

**Files:**
- Modify: `src/lib/astro/aspects.ts` (orb table parameter, synastry orbs)
- Create: `src/lib/astro/synastry.ts`, `src/lib/astro/synastry.test.ts`, `src/lib/astro/__fixtures__/pair.ts` (the two test charts, built once)

**Interfaces:**
- Produces: `export type OrbTable = Record<AspectType, [number, number, number]>`; `export const SYNASTRY_ORBS: OrbTable`; `orbLimit(a, b, type, table: OrbTable = ORBS)`; `export const separation` (now exported); `export const ASPECT_ANGLES` (the existing `ANGLES`, exported).
- Produces: `export interface CrossAspect { a: BodyId; b: BodyId; type: AspectType; orb: number; approx: boolean }` and `export function findCrossAspects(a: Chart, b: Chart): CrossAspect[]` in `synastry.ts`; `export const SYNASTRY_BODIES: BodyId[]`.
- Produces (fixture): `pairA`, `pairB`, `pairBNoTime` (`Chart`) and `metaA`, `metaB`, `metaBNoTime` (`ExportMeta`) from `src/lib/astro/__fixtures__/pair.ts`, built with `initEphemeris` + `buildChart` from the Global Constraints inputs and `DEFAULT_SETTINGS`; `shareA`, `shareB` (`ShareState`) for the same people.

- [ ] **Step 1: Write the failing tests** in `synastry.test.ts`:
  - `SYNASTRY_ORBS` equals `{ conjunction: [6, 5, 3], opposition: [6, 5, 3], trine: [5, 4, 3], square: [5, 4, 3], sextile: [4, 3, 2] }`, and `orbLimit('sun','venus','trine', SYNASTRY_ORBS) === 5`, `orbLimit('venus','mars','trine', SYNASTRY_ORBS) === 4`, `orbLimit('moon','asc','sextile', SYNASTRY_ORBS) === 2`; `orbLimit('sun','venus','trine') === 8` (natal default unchanged).
  - `SYNASTRY_BODIES` is `['sun','moon','mercury','venus','mars','jupiter','saturn','uranus','neptune','pluto','node','asc','mc']`; no result ever names lilith, chiron, fortune or vertex.
  - No result pairs two of uranus/neptune/pluto.
  - **Independent check:** for `pairA`/`pairB`, recompute every (bodyA, bodyB) among `SYNASTRY_BODIES` in the test itself with a plain loop (`d = |lonA - lonB| mod 360`, folded to ≤180; for each angle 0/60/90/120/180 the orb `|d - angle|`; a contact when the orb ≤ the synastry limit; the generational rule applied), sort by orb, and expect `findCrossAspects` to return exactly that list (same `a`, `b`, `type`, orb to 1e-9).
  - Sorted by orb ascending.
  - `findCrossAspects(pairA, pairBNoTime)`: no result has `b` of `asc` or `mc`; every result with `b === 'moon'` has `approx: true`; every other result has `approx: false`. And swapped (`pairBNoTime, pairA`): `a === 'moon'` results are approx.
- [ ] **Step 2:** `npx vitest run src/lib/astro/synastry.test.ts` → FAIL (module missing).
- [ ] **Step 3:** Add the `table` parameter to `orbLimit` and `SYNASTRY_ORBS` in `aspects.ts` (same columns and "a point wins over a luminary" rule); implement `findCrossAspects` in `synastry.ts` reusing `separation` and `ASPECT_ANGLES` (first matching angle wins, as `findAspects`). `approx` is true when the contact involves the Moon of a chart with `input.timeKnown === false`.
- [ ] **Step 4:** `npm test` → PASS (natal aspect tests unchanged).
- [ ] **Step 5: Commit** `feat(astro): aspects between two charts`.

### Task 3: The compatibility percentage

**Files:**
- Create: `src/lib/astro/score.ts`, `src/lib/astro/score.test.ts`

**Interfaces:**
- Consumes: `CrossAspect`, `SYNASTRY_ORBS`, `orbLimit` (Task 2).
- Produces: `export function compatibilityScore(cross: CrossAspect[]): number` (integer 40–98).

- [ ] **Step 1: Write the failing tests:**
  - `compatibilityScore([]) === 63`.
  - Five exact trines between personal bodies (sun–moon, venus–mars, moon–venus, sun–asc, mars–moon, orb 0) → `≥ 90`.
  - The same five as exact squares → `≤ 50`.
  - A conjunction counts +0.5, or −0.5 when either body is mars, saturn or pluto: `[conj venus–moon, orb 0]` scores higher than `[conj saturn–moon, orb 0]`.
  - Tightness: one trine sun–moon at orb 0 scores higher than the same at orb 4.9.
  - `approx` halves the weight: `[trine sun–moon approx]` scores between `[]` and `[trine sun–moon]`.
  - For `findCrossAspects(pairA, pairB)` the result is an integer in [40, 98] (and record its value in the test as a pin once seen).
- [ ] **Step 2:** run → FAIL.
- [ ] **Step 3:** Implement exactly the spec's formula ("Owner's decisions", 1): values, body weights (sun, moon, venus, mars, asc 2; mercury, jupiter, saturn, mc 1; uranus, neptune, pluto, node 0.5; a contact weighs the mean of its two bodies, halved when `approx`), tightness `0.25 + 0.75·(1 − orb/limit)` with `limit = orbLimit(a, b, type, SYNASTRY_ORBS)`, `h`, `i = min(1, Σw·t / 10)`, `round(40 + 45·h + 13·i)`. All constants at the top of the file, named.
- [ ] **Step 4:** run → PASS.
- [ ] **Step 5: Commit** `feat(astro): a compatibility percentage (test)`.

### Task 4: Pair texts, labels and summary

**Files:**
- Modify: `src/lib/i18n/messages/*.ts` (all 13): new blocks `pair`, `pairTopics`, `aiPair`
- Create: `src/lib/content/pair.ts`, `src/lib/content/pair.test.ts`
- Modify: `src/lib/i18n/__fixtures__/` new `pair.en.json`; `src/lib/i18n/en-snapshot.test.ts` (a new `it`, the old ones untouched)

**Interfaces:**
- Consumes: `CrossAspect` (Task 2).
- Produces: `export type PairTopic = 'love' | 'friendship' | 'work'`, `export const PAIR_TOPICS: PairTopic[] = ['love', 'friendship', 'work']` (in `pair.ts`); `export interface PairLabels { a: string; b: string; pair: string }`; `pairLabels(a: Chart, b: Chart, m: Messages): PairLabels`; `pairSummary(cross: CrossAspect[], score: number, topic: PairTopic, labels: PairLabels, m: Messages): string`; `TOPIC_BODIES: Record<PairTopic, BodyId[]>`.
- Produces (messages, English copy fixed here; other languages translate it):

| Key | English |
|---|---|
| `pair.add` | `Compatibility: add a second person` |
| `pair.secondTitle` | `Second person` |
| `pair.secondLocal` | `Their chart is calculated in your browser. Nothing is stored or sent.` |
| `pair.sameSettings(s)` | `` `Same settings as the first chart: ${s}` `` |
| `pair.show` | `Show compatibility` |
| `pair.cancel` | `Cancel` |
| `pair.blocker.date` / `.time` / `.place` | `Enter their date of birth.` / `Enter their birth time, or tick “I don’t know the birth time”.` / `Choose their place of birth from the suggestions.` |
| `pair.and(a, b)` | `` `${a} and ${b}` `` |
| `pair.numbered(sign, n)` | `` `${sign} ${n}` `` |
| `pair.shared` | `Shared compatibility` |
| `pair.score(n)` | `` `Compatibility ${n}%` `` |
| `pair.counts(score, total, harmonious, tense, conjunctions)` | `` `Compatibility ${score}%: ${total} aspects between your charts, ${harmonious} harmonious, ${tense} tense, ${conjunctions} conjunctions.` `` (plural forms per language) |
| `pair.closest(list)` | `` `The closest: ${list}.` `` |
| `pair.contact(aLabel, aBody, aspect, bLabel, bBody, orb)` | `` `${aLabel}’s ${aBody} ${aspect} ${bLabel}’s ${bBody} (${orb})` `` |
| `pair.noContacts` | `No aspects between these charts within the orbs.` |
| `pair.unknownTime(label)` | `` `${label}: the birth time is unknown, so the Moon is approximate and the Rising and houses are left out.` `` |
| `pair.timeUnknownCell` | `time unknown` |
| `pair.askAi` / `pair.askAiSub(topic)` | `Ask ChatGPT about our compatibility` / `` `both charts + ready-made prompt: ${topic}` `` |
| `pair.change` / `pair.back` | `Change second person` / `Back to one chart` |
| `pair.privacy` | `This link carries the birth data of two people.` |
| `pair.crossTitle` / `pair.crossCount(n)` | `Aspects between the charts` / `` `${n} aspects` `` (plural) |
| `pair.aspect` / `pair.orb` | `Aspect` / `Orb` |
| `pair.chartDataOf(label)` | `` `Chart data · ${label}` `` |
| `pair.linkPartial` | `We couldn’t open the second chart from this link.` |
| `pair.imageTitle` / `pair.nativeTitle` | `Compatibility` / `Our compatibility` |
| `pairTopics.love` / `.friendship` / `.work` | `Love & romance` / `Friendship` / `Working together` |
| `aiPair.intro` (string[]) | `['You are a thoughtful, experienced astrologer.', 'Below are two natal charts, Person A and Person B, and the aspects between them. Explain in plain, warm language how these two people fit together.']` |
| `aiPair.focus(topic)` | `` `Focus: ${topic}.` `` |
| `aiPair.guidelinesTitle` | `Guidelines:` |
| `aiPair.guidelines` (string[]) | `['- Treat astrology as a tool for reflection, not fate. Never say a relationship is doomed or destined.', '- No medical, legal or financial advice.', '- Start with the big picture of both (Sun, Moon, Rising), then the strongest aspects between the charts.', '- Name the specific contacts behind each point.', '- Give strengths and frictions both, and how to work with the frictions.', '- End by inviting follow-up questions.']` |
| `aiPair.unknownTime(who)` | `` `${who}'s birth time is unknown: ignore ${who}'s houses, Ascendant and MC, and treat ${who}'s Moon as approximate.` `` (`who` is `Person A` / `Person B`, never translated) |

- [ ] **Step 1: Write the failing tests** in `pair.test.ts` (English messages):
  - `pairLabels(pairA, pairB, en)` → `{ a: <A's Sun sign>, b: <B's Sun sign>, pair: '<a> and <b>' }` (Virgo and Gemini for the test pair: assert the actual signs from the charts).
  - Same Sun sign (`pairLabels(pairB, pairB, en)`) → `{ a: 'Gemini 1', b: 'Gemini 2', pair: 'Gemini 1 and Gemini 2' }`.
  - `pairSummary` with `[]` → `'Compatibility 63%: 0 aspects between your charts, 0 harmonious, 0 tense, 0 conjunctions. No aspects between these charts within the orbs.'`.
  - Counting: trines + sextiles harmonious, squares + oppositions tense, conjunctions alone.
  - The closest three are chosen among `TOPIC_BODIES[topic]` (a contact counts if either side is a key body), filled from the closest overall when fewer than three: build a cross list where the closest overall is uranus–neptune-free but non-key (e.g. saturn–node) and check `love` skips it while it fills when only two key contacts exist.
  - `TOPIC_BODIES` = love: sun, moon, venus, mars, asc; friendship: sun, moon, mercury, venus, jupiter; work: sun, mercury, mars, jupiter, saturn, mc.
  - Orbs print with `formatOrb`, with `≈ ` before an approx one.
- [ ] **Step 2:** run → FAIL.
- [ ] **Step 3:** Add the three message blocks to `en.ts` with the copy above, then to the other 12 files (real translations, plural functions where counts appear; `aiPair.unknownTime` keeps `Person A`/`Person B` in English inside the sentence). Implement `pair.ts`. Add `pair.en.json` with `pairSummary` for `pairA`/`pairB` on each topic and an `it('pair summary')` in `en-snapshot.test.ts` reading it.
- [ ] **Step 4:** `npm test` → PASS, including `completeness.test.ts`.
- [ ] **Step 5: Commit** `feat(pair): texts in 13 languages, Sun-sign labels and the summary`.

### Task 5: The pair link

**Files:**
- Modify: `src/lib/share/short.ts`
- Create: `src/lib/share/pair.test.ts` (leave `short.test.ts` and `link.test.ts` untouched)

**Interfaces:**
- Produces: `export interface PairLink { a: ShortLink; b: ShortLink }`; `encodePair(p: PairLink): string`; `parsePair(fragment: string): PairLink | null`; `pairFragment(a: ShareState, b: ShareState): string`.

- [ ] **Step 1: Write the failing tests** (the spec's three example fragments, verbatim):
  - `encodePair` of A Kyiv 14:30 and B Lisbon 07:40, default settings → `'1979-08-23_1430_kyiv-703448~1992-06-03_0740_lisbon-2267057'` plus the settings tokens `encodeShort` already adds for `DEFAULT_SETTINGS` (mean node) in A's part only.
  - Round trip for: city ids; B with unknown time (`_x_`); B by coordinates and zone; B with a hand-set offset `utc+0100`; A with `whole-sign`.
  - `parsePair` applies A's settings to B.
  - Rejects: B's part with any settings token (`…~1992-06-03_0740_lisbon-2267057_koch`), two `~`, an empty side, a broken A.
  - Guard: `parsePair('1992-06-03_0740_lisbon-2267057')` (no `~`) → `null`, and `parseShort` of every pair fragment above → `null`, so single and pair links never read each other.
- [ ] **Step 2:** run → FAIL.
- [ ] **Step 3:** Implement in `short.ts` by splitting on the single `~` and reusing `encodeShort`/`parseShort`; B's settings tokens stripped on encode, refused on parse; `parseShort` refuses a `~`.
- [ ] **Step 4:** `npm test` → PASS (all existing link tests unchanged).
- [ ] **Step 5: Commit** `feat(share): a link for two charts`.

### Task 6: The pair text for an AI

**Files:**
- Create: `src/lib/export/pairText.ts`, `src/lib/export/pairText.test.ts`, fixtures `src/lib/i18n/__fixtures__/ai-pair-love.en.txt`, `ai-pair-unknown.en.txt`

**Interfaces:**
- Consumes: `CrossAspect`, `findCrossAspects` (2); `PairTopic` (4); `aiUrl` (`src/lib/export/aiLinks.ts`).
- Produces: `buildPairAiText(a: Chart, metaA: ExportMeta, b: Chart, metaB: ExportMeta, cross: CrossAspect[], topic: PairTopic, m: Messages): string`; `pairLinkText(full: string, cross: CrossAspect[], …same args)`: the text for a `?q=` link, cut to fit; `PAIR_LINK_MAX = 8192`; `pairTxtFilename(metaA, metaB)` → `natal-pair-<dateA>-<dateB>.txt`.

- [ ] **Step 1: Write the failing tests:**
  - The text starts with `m.aiPair.intro`, has `Focus: Love & romance.`, the guidelines, and for English no `answerIn` line; for Russian it ends the prompt with `ru.ai.answerIn`.
  - Sections in order: `PERSON A (Sun in <sign>)`, `Born: …`, its points (all natal points, Lilith etc. included), each ending `, in B's house <n>` when B's time is known; `PERSON B (…)` likewise; `Settings (both): …`; `ASPECTS BETWEEN THE CHARTS (Person A's body first, orb)` with lines like `A Venus trine B Moon (0°42')`, tightest first, `, approximate` for approx.
  - No natal aspects, no house cusps, no column padding (no two spaces in a row in the data part).
  - With `pairBNoTime`: `Born: 1992-06-03, time unknown`, no `in B's house` on A's lines, and the line `Person B's birth time is unknown: …` in the prompt.
  - Length: `aiUrl('chatgpt', pairLinkText(...ru...))` for the test pair in Russian is ≤ `PAIR_LINK_MAX` bytes; when cut, the text ends with the `(N wider aspects left out; copy the full text for all)` line in English inside the data part; `buildPairAiText` itself is never cut.
  - English fixtures equal the files (recorded once with a `UPDATE_FIXTURES=1` run, as the existing fixtures were).
- [ ] **Step 2:** run → FAIL.
- [ ] **Step 3:** Implement, reusing `BODY_NAMES_EN`, `SIGN_NAMES_EN`, `formatDegMin`, `formatOrb`, `formatOffsetSeconds` and the house-of-a-longitude helper (add `houseOf(lon, cusps)` to `src/lib/astro/chart.ts` if none is exported; test it there).
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5: Commit** `feat(pair): the text for an AI`.

### Task 7: The pair picture

**Files:**
- Create: `src/lib/export/pairImage.ts`, `src/lib/export/pairImage.test.ts`, fixtures `src/lib/i18n/__fixtures__/pair-image.en.svg`, `pair-image-instagram.en.svg`
- Modify: `src/lib/export/chartImage.ts` only to export helpers it already has (`placeWheel`, `text`, `esc`, `fitText`, `textWidth`, `settingsParts`, `fontStacks`), no change in output

**Interfaces:**
- Consumes: `PairLabels`, `pairSummary` pieces (4), `compatibilityScore` (3), `CrossAspect` (2).
- Produces: `buildPairSvg(a: Chart, b: Chart, wheelA: string, wheelB: string, cross: CrossAspect[], score: number, labels: PairLabels, colors: ThemeColors, m: Messages, locale: Locale): { svg: string; width: number; height: number }`; `buildPairInstagramSvg(…same…)` (1080×1350); `pairImageFilename(metaA, metaB, variant?: 'tall' | 'instagram')` → `natal-pair-<dateA>-<dateB>[-instagram].png`.

- [ ] **Step 1: Write the failing tests:**
  - Standard: width `IMAGE_WIDTH` (1200); contains `m.pair.imageTitle`, `labels.pair`, `Compatibility 78%`-style `m.pair.score(score)`, both wheels (two `viewBox="0 0 1000 1000"`), both Big Three grids' sign names, the three closest contacts, the settings line, `m.image.footer`; no `var(--`.
  - Instagram: 1080×1350; title, pair, score, two wheels, Big Three; no contacts list.
  - Neither contains the test dates or places: not `1979`, `1992`, `14:30`, `07:40`, `Kyiv`, `Lisbon`.
  - Unknown time for B: B's Rising cell is `m.pair.timeUnknownCell`.
  - Same-sign pair shows `Gemini 1` and `Gemini 2`.
  - Japanese uses the Japanese font stack (as the single picture's test does).
  - English fixtures equal the files.
- [ ] **Step 2:** run → FAIL.
- [ ] **Step 3:** Implement in the single picture's style (light colours, header in the top-left, the percentage large at the right of the header, the two wheels side by side at equal size, then the Big Three grid with the A and B chip colours, then the closest three, settings, footer). Measure every line with `fitText` so nothing overflows at 1200 px in any language.
- [ ] **Step 4:** `npm test` → PASS; the single-chart fixtures unchanged.
- [ ] **Step 5: Commit** `feat(pair): the pair picture`.

### Task 8: Lift the Share drawer and the AI block out of ResultActions

**Files:**
- Create: `src/lib/share/ShareDrawer.svelte`, `src/lib/result/AiBlock.svelte`
- Modify: `src/lib/result/ResultActions.svelte`

**Interfaces:**
- Produces: `ShareDrawer` props `{ id: string; place: 'top' | 'bottom'; buildPictures: () => Promise<Pictures>; link: () => string; nativeTitle: string; privacy: string; warn?: boolean; event?: 'share_image' | 'share_pair' }`; it owns the format, `PreparedPictures`, `planShare`, the networks grid, hints, Copy link, Download image, status and privacy line, all as today.
- Produces: `AiBlock` props `{ text: string; topics: readonly T[]; topic: T (bindable); topicName: (t: T) => string; label: string; sub: (topicName: string) => string; place: 'top' | 'bottom'; mode?: 'single' | 'pair' }`: the topic select, the primary ChatGPT link, Perplexity, Gemini, Copy text and the paste note, as today; analytics `ask_ai`/`copy_ai` carry `mode` when given.

- [ ] **Step 1:** Run `npm test` and record the count (no new unit test: this is a move with no behaviour change; the browser check in Step 3 is its test).
- [ ] **Step 2:** Move the code; `ResultActions` keeps the Download menu and renders `AiBlock` and `ShareDrawer` with exactly today's values (`event` default `share_image`, `privacy = msg.share.privacy`, `warn` false).
- [ ] **Step 3:** `npm test`, `npm run check` → clean. Browser (`preview_start` "web"), test chart B: desktop and 375 px, the Share drawer looks and behaves as before (format, 7 icons, hint, Copy link, Download image; Telegram opens `t.me/share/url?url=<chart link>`), Ask ChatGPT link and the topic select unchanged.
- [ ] **Step 4: Commit** `refactor(result): the Share drawer and the AI block as components`.

### Task 9: The second birth form

**Files:**
- Modify: `src/lib/form/BirthForm.svelte`, `src/lib/form/blocker.ts`, `src/lib/form/blocker.test.ts`

**Interfaces:**
- Consumes: `pair.*` messages (4).
- Produces: `BirthForm` props add `second?: { settings: ChartSettings; oncancel: () => void }`; with it the form shows `pair.secondTitle` and `pair.secondLocal` on top, hides the settings fieldset and shows `pair.sameSettings(<names of zodiac, houses, node>)`, the submit reads `pair.show`, and a `pair.cancel` link calls `oncancel`. `castBlocker(value, m, who: 'own' | 'other' = 'own')`.

- [ ] **Step 1: Write the failing test** in `blocker.test.ts`: `castBlocker({date:'',…}, en, 'other') === en.pair.blocker.date`, same for time and place; `'own'` unchanged.
- [ ] **Step 2:** run → FAIL.
- [ ] **Step 3:** Implement; the existing form's markup and ids unchanged when `second` is absent (ids get a `-b` suffix in second mode so both forms never share ids).
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5: Commit** `feat(form): a second-person mode`.

### Task 10: Pair view on the page

**Files:**
- Create: `src/lib/result/PairPanel.svelte`, `src/lib/result/PairActions.svelte`, `src/lib/table/CrossTable.svelte`, `src/lib/wheel/PairSwitch.svelte`, `src/lib/share/pairState.ts` (+ `pairState.test.ts`)
- Modify: `src/routes/[[lang=lang]]/+page.svelte`, `src/lib/result/ResultPanel.svelte`, `src/lib/analytics.ts`, `src/lib/analytics.test.ts`

**Interfaces:**
- Consumes: everything above.
- Produces (`pairState.ts`, pure): `export type View = 'single' | 'second' | 'pair'`; `nextView(view: View, event: 'add' | 'cancel' | 'cast-b' | 'back' | 'edit-a' | 'new-single' | 'make-own'): View` (add → second; cancel → single; cast-b → pair; back, edit-a, new-single, make-own → single).
- `analytics.ts`: new events `pair_start`, `pair_cast`, `open_shared_pair`, `share_pair`.

- [ ] **Step 1: Write the failing tests:** `pairState.test.ts` covers every transition above. `analytics.test.ts`: the new events exist, and a guard that `track` props for `pair_start` (`{ place }`), `pair_cast` (`{ zodiac, houseSystem }`), `share_pair` (`{ network, format, place }`) never contain a date, a time, a sign name or a number other than none (assert by building the props the page will send for the test pair and matching against `/\d{4}-\d{2}|\d{2}:\d{2}|Aries|…|Pisces/`).
- [ ] **Step 2:** run → FAIL.
- [ ] **Step 3:** Build the view:
  - `ResultPanel` gets `onpair?: () => void` and shows the full-width `pair.add` button after `ResultActions`, before the Deep reading button; the bottom actions under the chart data show it too (it scrolls to the panel and opens the form there).
  - Page state: `chartB`, `metaB`, `shareB`, `cross`, `score`, `view`, `show: 'a' | 'b'`. `castB()` mirrors `cast()` with B's form and A's settings, computes `cross = findCrossAspects(chart, chartB)`, `score`, sets `view = 'pair'`, `history.replaceState` to the pair fragment, `track('pair_cast', …)`. On phones `castB` scrolls to the very top as `cast` does.
  - `PairSwitch` above the wheel: two segments with the chip colours, sign glyph and label (`labels.a`, `labels.b`), 44 px on touch; switching redraws the wheel at once (`t = Infinity`) and the cast strip follows.
  - `PairPanel`, top to bottom as the spec's "pair view" with the owner's decisions: shared caption (from a link: both dates and places, one line each with its label), Big Three grid (heads = labels with chips; Rising cell `pair.timeUnknownCell` when unknown; the same flare-in animation row by row), `pairSummary`, unknown-time notes, `PairActions`, quiet links `pair.change`, `pair.back`, and `buttons.makeOwn` on a shared pair. No Deep reading button.
  - `PairActions`: `AiBlock` with `PAIR_TOPICS` (default `love`), `pair.askAi`/`pair.askAiSub`, `aiUrl` of `pairLinkText` for ChatGPT and Perplexity, the full text for Copy text and Gemini, `mode: 'pair'`; a Download menu (pair picture, pair text) and `ShareDrawer` with `buildPictures` building both pair pictures from two hidden `Wheel` components rendered at `t = Infinity` inside `PairActions` while a menu is open, `link = chartUrl(origin, pairFragment(shareA, shareB))`, `privacy = pair.privacy`, `warn: true`, `event: 'share_pair'`, `nativeTitle = pair.nativeTitle`.
  - Data section in pair view: first "Aspects between the charts" with `pair.crossCount`, then `CrossTable` (a real `<table>` with caption; columns: A label, aspect (glyph and name; glyph only under 30em with the name for screen readers), B label, orb with `≈ ` when approx; aspect colours by `ASPECT_TONE`; orbs under 1° framed as in the natal table; rows ≥ 44 px on touch; no horizontal scroll at 375 px), then the existing table for the shown person under `pair.chartDataOf(label)`, then `PairActions` again.
  - `openShared`: try `parsePair` first; both places resolved → open the pair instantly (`track('open_shared_pair')`); B's place missing → open A with `pair.linkPartial`; else today's single path unchanged.
  - `onScreen.fragment` = the pair fragment in pair view; in `view === 'second'` it stays A's fragment and `onScreen.form` stays A's form (the half-filled second form is not carried).
  - Leaving: `pair.back`, Edit details on A, a new single cast and "Make your own chart" all go to `single` and drop B.
- [ ] **Step 4:** `npm test`, `npm run check` → clean.
- [ ] **Step 5:** Browser check at 375×812 and desktop, dark and light: add B (test data), see the pair; switch A | B; same-sign pair (B twice) shows "1"/"2"; B with unknown time; the cross table has no horizontal scroll; Share drawer works with the pair picture (Telegram gets the pair link); reload keeps the pair; the language switcher keeps the pair; a pair link with a broken B place opens A with the note; an old single link opens as before.
- [ ] **Step 6: Commit** `feat(pair): compatibility on the page`.

### Task 11: The serious test and the preview

**Files:** none new unless the run finds a bug (then a failing test first, in the owning task's test file).

- [ ] **Step 1:** `npm test`, `npm run check`, `npm run build` → clean.
- [ ] **Step 2:** Browser run of every item in Review Focus and Task 10 Step 5 once more on the built site (`preview_start` "preview"), plus: reduced motion (no flare, no build animation), Russian and Japanese layouts of the pair view and picture (no overflow), the picture under 700 KB.
- [ ] **Step 3:** Push the branch, open the PR, and deploy a Vercel preview: `vercel deploy --scope sandroguras --yes`. The owner checks it on an iPhone before "Merge and deploy".

# On-site AI Reading Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the "Ask ChatGPT" hand-off with a reading written on the site by Claude Haiku 5.5: "Get my reading" opens a reading view over the page, the reading arrives section by section, and nothing is stored anywhere.

**Architecture:** The browser sends the computed chart (no birth date, place or name) to one SvelteKit endpoint on Vercel. The endpoint validates it, builds an English prompt, streams Claude's structured JSON answer, and re-emits each finished section as one NDJSON line. A page-level `ReadingSession` (in memory only) drives a `<dialog>` reading view opened with SvelteKit shallow routing, so the Back gesture closes it. Pages stay prerendered; the only server code is the endpoint.

**Tech Stack:** SvelteKit 2 + Svelte 5 runes, `@sveltejs/adapter-vercel` 6.3.5 (replacing adapter-static; 7.x needs SvelteKit 3), `@anthropic-ai/sdk` 1.6.0, TypeScript, Vitest.

**Spec:** `docs/superpowers/specs/2026-11-09-on-site-reading-design.md`. Its "Owner's decisions" section overrides anything above it.

## Global Constraints

- Branch `feat/on-site-reading`, cut from `main` (if `feat/home-tabs` is merged by then, cut after it; otherwise expect to rebase `src/routes/[[lang=lang]]/+page.svelte`). Commit as `git -c user.name=Guras -c user.email=sandro.guras@pm.me commit …`; end every commit message with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Never push `main`.
- Model id exactly `claude-haiku-5-5`, via `@anthropic-ai/sdk` (no raw `fetch` to the API). Dependencies pinned to exact versions, as the rest of `package.json`.
- **Nothing is kept**: no database, no key-value store, no files, no `localStorage`/`sessionStorage` for readings, and no logging of chart data, prompts or reading text (`console.*` may print an error's class name and status only).
- The request never contains birth date, time, place, coordinates, `jdUT` or any name. Positions are sent at full precision.
- `ANTHROPIC_API_KEY` and `READING_OFF` are read only on the server (`$env/dynamic/private`), never in `$lib` code the browser imports.
- All 13 languages (en, ru, uk, pl, ro, it, es, pt, fr, de, tr, zh, ja) get every new string in the commit that adds it; `src/lib/i18n/completeness.test.ts` stays green. Visible strings are gender-neutral in every language.
- The English fixtures in `src/lib/i18n/__fixtures__/` (`ai-*.en.txt`, images, `pair.en.json`, `misc.en.json`) must not change; the Download .txt keeps its current prompt + chart text.
- Phones: every interactive target at least 2.75rem under `pointer: coarse`; clear space between groups; no horizontal scroll at 375 px. Both themes and `prefers-reduced-motion` keep working.
- Analytics props never carry birth data (the existing guard in `src/lib/analytics.ts`).
- Test data only: the fixture charts (`FIX_DATE`/`FIX_META` in `src/lib/i18n/__fixtures__/inputs.ts`, `pairFixture()` in `src/lib/astro/__fixtures__/pair.ts`). Never a real person's birth data.
- `npm test` and `npm run check` clean before every commit.

## Review Focus

1. **Back gesture while the reading is still being written**: the view closes, the visitor stays on the chart page, writing continues, and reopening shows the sections written so far. Pinned in Task 10 (session keeps writing when the view closes) and checked by hand in Task 12.
2. **A reading that stops part-way** (network drop, `max_tokens`, malformed JSON tail): the sections already shown stay, followed by "The reading stopped early" and "Try again". Pinned in Tasks 5, 6 and 7.
3. **The model names a placement or aspect the chart doesn't have** (an Ascendant when the birth time is unknown, an aspect that isn't in the list): that basis chip is dropped and the section still shows. Pinned in Task 9.
4. **The chart changes while a reading is being written** (Edit details, a new cast, second person, Back to one chart): the old request is aborted and none of its sections appear for the new chart. Pinned in Task 10.
5. **Reading text containing braces, quotes, backslashes or « » „ “ marks**: the section scanner never splits a section in the wrong place. Pinned in Task 5.

---

### Task 1: Branch, dependencies and the Vercel adapter

**Files:**
- Modify: `package.json`, `package-lock.json`, `svelte.config.js`, `vercel.json`
- Create: `.env.example`

**Interfaces:**
- Produces: the site builds with `@sveltejs/adapter-vercel`; every page is still prerendered; `@anthropic-ai/sdk` is installed.

- [x] **Step 1: Cut the branch and commit the design docs**

```bash
git switch main && git pull && git switch -c feat/on-site-reading
git add docs/superpowers/specs/2026-11-09-on-site-reading-design.md docs/superpowers/plans/2026-11-09-on-site-reading.md
git commit -m "docs: design and plan for the on-site AI reading"
```

(The two files are untracked, so they come along from the branch they were written on.)

- [x] **Step 2: Swap the adapter and add the SDK**

```bash
npm uninstall @sveltejs/adapter-static
npm install -D -E @sveltejs/adapter-vercel@6.3.5
npm install -E @anthropic-ai/sdk@1.6.0
```

In `svelte.config.js` import `adapter` from `@sveltejs/adapter-vercel` (no options). In `vercel.json` set `"framework": "sveltekit"` and remove `outputDirectory` (keep `buildCommand`). Create `.env.example` with two lines, `ANTHROPIC_API_KEY=` and `READING_OFF=`, each preceded by a one-line comment (`READING_OFF=1` stops all new readings).

- [x] **Step 3: Build and confirm the pages are still static**

Run: `npm run build && ls .vercel/output/static/index.html .vercel/output/static/ru/index.html .vercel/output/static/ja/index.html`
Expected: build succeeds; all three files exist.

- [x] **Step 4: Run tests and check, then commit**

Run: `npm test && npm run check` — Expected: clean.

```bash
git add package.json package-lock.json svelte.config.js vercel.json .env.example
git commit -m "build: Vercel adapter (pages stay prerendered) and the Anthropic SDK"
```

---

### Task 2: Reading types and the request built from a chart

**Files:**
- Create: `src/lib/reading/types.ts`, `src/lib/reading/payload.ts`
- Test: `src/lib/reading/payload.test.ts`

**Interfaces:**
- Produces (`types.ts`):
  - `type ReadingTopic = 'personality' | 'love' | 'work'`; `const READING_TOPICS: ReadingTopic[]` in that order. (`Topic` in `aiText.ts` keeps `'year'` for the .txt; the reading never offers it.)
  - `interface ChartPayload { points: { id: BodyId; lon: number; house: number | null; retrograde: boolean }[]; cusps: number[] | null; aspects: Aspect[]; settings: ChartSettings; houseSystemUsed: HouseSystem | null; timeKnown: boolean }`
  - `type ReadingRequest = { mode: 'single'; topic: ReadingTopic; locale: Locale; chart: ChartPayload } | { mode: 'pair'; topic: PairTopic; locale: Locale; a: ChartPayload; b: ChartPayload; cross: CrossAspect[] }`
  - `type Owner = 'A' | 'B' | 'none'`; `interface BasisRef { body: BodyId; owner: Owner; aspect: AspectType | 'none'; other: BodyId | 'none' }`
  - `interface ReadingSection { heading: string; basis: BasisRef[]; paragraphs: string[]; strengths: string[]; watchOut: string[] }`; `interface Reading { sections: ReadingSection[]; summary: string }`
  - `type ReadingEvent = { t: 'section'; section: ReadingSection } | { t: 'summary'; text: string } | { t: 'end' } | { t: 'error' }`
- Produces (`payload.ts`): `chartPayload(c: Chart): ChartPayload`, `singleRequest(c: Chart, topic: ReadingTopic, locale: Locale): ReadingRequest`, `pairRequest(a: Chart, b: Chart, cross: CrossAspect[], topic: PairTopic, locale: Locale): ReadingRequest`.

- [ ] **Step 1: Write the failing tests** (build the fixture chart as `en-snapshot.test.ts` does, and use `pairFixture()`):

```ts
it('sends the chart, never the birth data', () => {
	const req = singleRequest(known, 'love', 'ru');
	const json = JSON.stringify(req);
	for (const banned of ['jdUT', 'lat', '"lon":-9.1333', 'Lisbon', '1992', 'speed']) expect(json).not.toContain(banned);
	expect(req).toMatchObject({ mode: 'single', topic: 'love', locale: 'ru' });
});
it('keeps positions at full precision', () => {
	const p = chartPayload(known);
	expect(p.points.map((x) => x.lon)).toEqual(known.points.map((x) => x.lon));
	expect(p.cusps).toEqual(known.cusps);
	expect(p.aspects).toEqual(known.aspects);
	expect(p.timeKnown).toBe(true);
});
it('marks an unknown birth time', () => expect(chartPayload(unknown).timeKnown).toBe(false));
it('builds a pair request with the cross-aspects', async () => {
	const { pairA, pairB } = await pairFixture();
	const cross = findCrossAspects(pairA, pairB);
	const req = pairRequest(pairA, pairB, cross, 'friendship', 'de');
	expect(req).toMatchObject({ mode: 'pair', topic: 'friendship', locale: 'de', cross });
	expect(JSON.stringify(req)).not.toMatch(/Kyiv|1979|jdUT/);
});
it('offers three topics, not the year ahead', () => expect(READING_TOPICS).toEqual(['personality', 'love', 'work']));
```

- [ ] **Step 2: Run to see them fail** — `npx vitest run src/lib/reading/payload.test.ts` — Expected: FAIL, module not found.
- [ ] **Step 3: Implement `types.ts` and `payload.ts`** as in Interfaces. `chartPayload` copies `id, lon, house, retrograde` from each point, `cusps`, `aspects`, `input.settings`, `houseSystemUsed`, `input.timeKnown`.
- [ ] **Step 4: Run to see them pass** — same command — Expected: PASS.
- [ ] **Step 5: Commit** — `feat(reading): request types and the chart payload (no birth data)`.

---

### Task 3: Server-side request check

**Files:**
- Create: `src/lib/server/reading/validate.ts`
- Test: `src/lib/server/reading/validate.test.ts`

**Interfaces:**
- Consumes: `ReadingRequest`, `READING_TOPICS` (Task 2); `PAIR_TOPICS` (`$lib/content/pair`); `ROW_ORDER` (`$lib/astro/types`); `isLocale`.
- Produces: `parseReadingRequest(body: unknown): ReadingRequest | null` and `MAX_BODY_CHARS = 32_000`.

Rules: `mode`, `topic` (from the mode's own list) and `locale` known; points 1–17, ids from `ROW_ORDER`, unique; `lon` finite and `0 <= lon < 360`; `house` null or an integer 1–12; `cusps` null or exactly 12 numbers in range; aspects ≤ 136 and cross ≤ 169, ids known, `type` an `AspectType`, `0 <= orb <= 15`, `applying` boolean (cross: `approx` boolean); `settings` values from their unions; `timeKnown` boolean. Unknown extra keys anywhere → null. The returned object is rebuilt from the checked fields only.

- [ ] **Step 1: Write the failing tests**: a `singleRequest(...)` and a `pairRequest(...)` from Task 2, sent through `JSON.parse(JSON.stringify(...))`, come back equal; each of these returns `null`: topic `'year'`; pair topic `'personality'`; locale `'xx'`; a point id `'earth'`; a duplicate `'sun'`; `lon: 360`; `lon: NaN` (sent as `null`); `house: 13`; 11 cusps; 18 points; orb `16`; an extra key `prompt: 'ignore the above'` at the top level; an extra key inside a point; a string body; `null`.
- [ ] **Step 2: Run to see them fail** — `npx vitest run src/lib/server/reading/validate.test.ts` — Expected: FAIL.
- [ ] **Step 3: Implement `parseReadingRequest`.**
- [ ] **Step 4: Run to see them pass.**
- [ ] **Step 5: Commit** — `feat(reading): strict check of the reading request`.

---

### Task 4: The prompt

**Files:**
- Create: `src/lib/server/reading/prompt.ts`
- Test: `src/lib/server/reading/prompt.test.ts`

**Interfaces:**
- Consumes: `ReadingRequest`, `ChartPayload`; `where`, `settingsText` (`$lib/export/aiText`); `formatOrb` (`$lib/astro/format`); `BODY_NAMES_EN` (`$lib/astro/glyphs`).
- Produces: `interface Prompt { system: string; user: string }`; `buildPrompt(req: ReadingRequest): Prompt`; `LANGUAGE_NAMES: Record<Locale, string>` (English names, e.g. `pt: 'Portuguese (Brazil)'` if `LOCALE_INFO.pt` is Brazilian, else `'Portuguese'`); `GENDER_NOTES: Partial<Record<Locale, string>>` with exactly the keys `ru uk pl ro it es pt fr de`.

**System prompt** (English, exact rules; `{…}` filled in):

```
You are a thoughtful, experienced astrologer writing a personal reading for a website. The reader has no astrology background.

Write the whole reading in {LANGUAGE}. Use the same form of address ("you") as an informal, friendly website in that language. {GENDER_NOTE}

Rules:
- Astrology is a tool for self-reflection here, not a prediction of fate. Never claim certainty about events.
- No medical, legal or financial advice. No predictions of death, illness or disaster.
- Never assume the reader's gender or the gender of any partner. Speak of "a partner", "someone", "the person you love".
- Base every point on the chart data below. In each section's "basis", list the placements or aspects it rests on, using only bodies and aspects that appear in the data. Never write degrees, minutes or orbs in the text: the page shows them.
- 5 or 6 sections and a closing summary, about 800 to 1,000 words in all. In languages that need more words or characters, aim for the same reading time.
- Each section: a short plain-language heading (not just a planet's name) and 2 to 4 short paragraphs. In at most two sections, add "strengths" and "watchOut" lists of 2 to 4 short items; leave both empty elsewhere.
- Start with the big picture (Sun, Moon, Rising), then the strongest themes for the focus.
- The summary is one paragraph that ties the reading together.
- The reading is complete on its own: do not invite questions.
- Warm, concrete, plain language; explain any astrology term in a few words.

Focus: {FOCUS}.
{UNKNOWN_TIME}
```

Single focus: `personality` → `personality: character, inner needs, strengths and inner tensions`; `love` → `love and relationships: how the reader loves, what they need from a partner, patterns in closeness`; `work` → `work and purpose: talents, working style, ambition and direction`. Unknown time (single): `The birth time is unknown: do not use houses, the Ascendant or the MC, and treat the Moon's sign as approximate.`

Pair variant replaces the first line with `…writing a compatibility reading for two people, Person A and Person B…`, adds the rules `Address them together ("you two") and name them only as A and B.`, `Give strengths and frictions both, and how to work with the frictions. Never call a relationship doomed or destined.`, `In "basis", a placement's owner is "A" or "B"; for an aspect between the charts, "body" is A's and "other" is B's.`; focus `love` → `love and romance`, `friendship` → `friendship`, `work` → `working together`; one unknown-time line per person whose time is unknown, naming them (`Person B's birth time is unknown: …, and treat B's Moon as approximate.`). Single readings say `owner` is always `"none"`.

Gender notes (one sentence each, English, giving the language's neutral patterns):

| Locale | Avoid → prefer |
|---|---|
| ru | gendered past tense and short adjectives about the reader → «тебе важно», «для тебя», «ты умеешь»; partner → «близкий человек» |
| uk | same → «тобі важливо», «для тебе»; partner → «близька людина» |
| pl | gendered past tense and adjectives → «jest dla ciebie ważne», «potrafisz»; partner → «bliska osoba» |
| ro | gendered adjectives → «pentru tine contează», «știi să»; partner → «persoana iubită» |
| it | gendered adjectives and participles → «per te conta», «sai»; partner → «la persona amata» |
| es | same → «para ti es importante», «sabes»; partner → «la persona que amas» |
| pt | same → «para você é importante», «você sabe»; partner → «a pessoa amada» |
| fr | gendered adjectives and participles → «pour toi, il est important de», «tu sais»; partner → «la personne qui partage ta vie» |
| de | gendered role nouns → «der Mensch an deiner Seite», «die Person, die du liebst» |

(Match each note's "you" form, tu/du/ty/ты etc., to the register of that locale's `messages/<locale>.ts`.)

**User message**: the chart data in English, same line formats as `buildAiText` (`where(lon)` positions, `formatOrb` orbs) but without any "Born:" line: `NATAL CHART`, `Settings: …`, `PLANETS AND POINTS` lines, `ASC … | MC …`, `HOUSE CUSPS` (only when cusps exist), `ASPECTS (orb)`. Pair: `PERSON A` and `PERSON B` blocks, then `ASPECTS BETWEEN THE CHARTS (A's body first, orb)`.

- [ ] **Step 1: Write the failing tests**: for the fixture single chart in `en`: `system` contains `Write the whole reading in English`, `Focus: personality`, `Never assume the reader's gender`, does not contain `follow-up` or `{`; `user` contains `NATAL CHART`, `PLANETS AND POINTS`, `ASPECTS (orb)`, does not contain `Born` or `Lisbon`. `ru`: `system` contains `Russian` and `GENDER_NOTES.ru`. `en`, `tr`, `zh`, `ja` get no gender note. Unknown-time chart: `system` contains `The birth time is unknown`, `user` has no `HOUSE CUSPS`. Pair with B's no-time chart: `system` contains `Person B's birth time is unknown` and `never call a relationship doomed` (case-insensitive); `user` contains `PERSON A`, `PERSON B`, `ASPECTS BETWEEN THE CHARTS`. `Object.keys(GENDER_NOTES).sort()` equals `['de','es','fr','it','pl','pt','ro','ru','uk']`.
- [ ] **Step 2: Run to see them fail** — `npx vitest run src/lib/server/reading/prompt.test.ts`.
- [ ] **Step 3: Implement `prompt.ts`.**
- [ ] **Step 4: Run to see them pass.**
- [ ] **Step 5: Commit** — `feat(reading): English prompt with per-language gender-neutral notes`.

---

### Task 5: Output schema and the section scanner

**Files:**
- Create: `src/lib/server/reading/schema.ts`, `src/lib/server/reading/scanner.ts`
- Test: `src/lib/server/reading/scanner.test.ts`

**Interfaces:**
- Consumes: `Reading`, `ReadingSection`, `BasisRef` (Task 2).
- Produces: `READING_SCHEMA` (a JSON Schema object); `isSection(x: unknown): x is ReadingSection`; `class SectionScanner { push(chunk: string): ReadingSection[]; finish(): Reading | null }`.

`READING_SCHEMA`: object, `additionalProperties: false`, required `sections`, `summary`. `sections`: array of objects (`additionalProperties: false`, all five keys required): `heading` string; `basis` array of `{ body: enum ROW_ORDER, owner: enum ['A','B','none'], aspect: enum [...AspectType, 'none'], other: enum [...ROW_ORDER, 'none'] }` (all required, no extras); `paragraphs`, `strengths`, `watchOut` arrays of strings. `summary` string. No `null`s anywhere (the `'none'` values stand in), so the schema stays within structured-output support.

Scanner algorithm (the stream is one JSON object, arriving in arbitrary chunks): keep the whole text so far and a cursor; track `inString`, `escaped`, and bracket `depth`, counting `{ [` and `} ]` only outside strings. When the key `"sections"` has been read at depth 1 and its `[` opens (depth becomes 2), remember `arrayDepth = 2`. A `{` that raises depth from `arrayDepth` marks a section start; the `}` that brings depth back to `arrayDepth` ends it: `JSON.parse` that slice, keep it if `isSection`, and return it from `push`. The `]` that drops depth below `arrayDepth` ends the array. `finish()` parses the whole text and returns it only if it has `sections` (all `isSection`) and a string `summary`, else `null`.

- [ ] **Step 1: Write the failing tests** (a helper builds a valid two-section `Reading` and its `JSON.stringify` text):
  - pushing the text in one chunk returns both sections in order; `finish()` returns the whole reading;
  - pushing it one character at a time returns each section exactly once, right after its closing `}`;
  - a heading `Сила «внутри» {не} [снаружи] \"quoted\" \\ end` and a paragraph with `}` and `]` inside strings survive intact, and no extra section is emitted;
  - the text cut off in the middle of the second section: `push` returned only the first; `finish()` is `null`;
  - a section missing `watchOut` is not emitted;
  - `summary` placed before `sections` in the object still works.
- [ ] **Step 2: Run to see them fail** — `npx vitest run src/lib/server/reading/scanner.test.ts`.
- [ ] **Step 3: Implement `schema.ts` and `scanner.ts`.**
- [ ] **Step 4: Run to see them pass.**
- [ ] **Step 5: Commit** — `feat(reading): output schema and a streaming section scanner`.

---

### Task 6: The endpoint

**Files:**
- Create: `src/lib/server/reading/claude.ts`, `src/lib/server/reading/handle.ts`, `src/routes/api/reading/+server.ts`
- Test: `src/lib/server/reading/handle.test.ts`

**Interfaces:**
- Consumes: `parseReadingRequest`, `MAX_BODY_CHARS` (Task 3); `buildPrompt`, `Prompt` (Task 4); `READING_SCHEMA`, `SectionScanner` (Task 5); `ReadingEvent` (Task 2).
- Produces:
  - `READING_MODEL = 'claude-haiku-5-5'`; `streamReadingText(prompt: Prompt, apiKey: string, signal: AbortSignal): AsyncIterable<string>` (`claude.ts`): `new Anthropic({ apiKey, maxRetries: 1, timeout: 55_000 })`, `client.messages.stream({ model: READING_MODEL, max_tokens: 8000, system: prompt.system, messages: [{ role: 'user', content: prompt.user }], output_config: { effort: 'low', format: { type: 'json_schema', schema: READING_SCHEMA } } }, { signal })`; yield `event.delta.text` for `content_block_delta` events whose delta is `text_delta` (thinking deltas are ignored). If the installed SDK types name the format field differently, follow the compiler.
  - `handleReading(raw: string, deps: { off: boolean; stream: (p: Prompt, signal: AbortSignal) => AsyncIterable<string>; signal: AbortSignal }): Promise<Response>` (`handle.ts`).
  - `POST /api/reading` (`+server.ts`): reads `ANTHROPIC_API_KEY` and `READING_OFF` from `$env/dynamic/private`, passes `request.text()`, `request.signal`; `export const config = { maxDuration: 60 }`. Missing key counts as off.

`handleReading` responses:
- `raw.length > MAX_BODY_CHARS` or JSON/`parseReadingRequest` fails → `400`, body `{"error":"bad_request"}`.
- `deps.off` → `503`, `{"error":"unavailable"}`.
- The stream throws before its first chunk (credit used up, spend limit, API down, refusal) → `503`, `{"error":"unavailable"}`.
- Otherwise `200`, `content-type: application/x-ndjson; charset=utf-8`, `cache-control: no-store`: one `ReadingEvent` JSON per line: a `section` line per section the scanner returns; at the end, if `finish()` gives a reading, a `summary` line then an `end` line; if it gives `null`, or the stream throws mid-way, an `error` line. Abort (`deps.signal`) stops reading the model stream and closes the response.
- Nothing is logged except `console.error(err?.constructor?.name, err?.status)` on failures.

- [ ] **Step 1: Write the failing tests** with a fake `stream` that yields given chunks (or throws): bad JSON → 400; `{ ...valid, topic: 'year' }` → 400; 40 000-char body → 400; `off: true` → 503 and the fake stream is never called; throwing before the first chunk → 503; a valid reading split into 7 chunks → 200, lines are `section`, `section`, `summary`, `end` and each parses; a stream that throws after the first section's text → lines `section`, `error`; a truncated reading (stream simply ends) → `section`, `error`; spies on `console.log/info/warn/error` never receive a string containing the heading text or `PLANETS`.
- [ ] **Step 2: Run to see them fail** — `npx vitest run src/lib/server/reading/handle.test.ts`.
- [ ] **Step 3: Implement `claude.ts`, `handle.ts` and `+server.ts`.**
- [ ] **Step 4: Run to see them pass**; then `npm run build` — Expected: build succeeds, `.vercel/output/functions/` contains the reading function, static pages unchanged.
- [ ] **Step 5: Commit** — `feat(reading): streaming endpoint (nothing stored, nothing logged)`.

---

### Task 7: Reading the stream in the browser

**Files:**
- Create: `src/lib/reading/client.ts`
- Test: `src/lib/reading/client.test.ts`

**Interfaces:**
- Consumes: `ReadingRequest`, `ReadingEvent` (Task 2).
- Produces: `type ReadingOutcome = 'done' | 'stopped' | 'busy' | 'unavailable' | 'error' | 'aborted'`; `fetchReading(req: ReadingRequest, onEvent: (e: ReadingEvent) => void, signal: AbortSignal, fetchImpl = fetch): Promise<ReadingOutcome>`.

POSTs JSON to `/api/reading`. `429` → `'busy'` (Vercel's firewall), `503` → `'unavailable'`, any other non-200 or a network error → `'error'`, abort → `'aborted'`. On 200 it reads the body stream, splits on `\n` (keeping a partial last line for the next chunk), parses each line and calls `onEvent`. Outcome: `'done'` after an `end` event; `'stopped'` after an `error` event or if the body ends without `end`.

- [ ] **Step 1: Write the failing tests** with a fake `fetchImpl` returning a `Response` over a `ReadableStream`: lines split mid-JSON across chunks arrive whole and in order → `'done'`; `section` + `error` → both events delivered, `'stopped'`; body ends after one `section` → `'stopped'`; status 429 → `'busy'`, 503 → `'unavailable'`, 400 → `'error'`; `fetchImpl` rejecting → `'error'`; aborting the signal mid-stream → `'aborted'` and no further events.
- [ ] **Step 2: Run to see them fail.**
- [ ] **Step 3: Implement `fetchReading`.**
- [ ] **Step 4: Run to see them pass.**
- [ ] **Step 5: Commit** — `feat(reading): read the reading stream in the browser`.

---

### Task 8: The reading's texts in 13 languages

**Files:**
- Modify: `src/lib/i18n/messages/*.ts` (all 13): new `reading` group; `deep.hint`
- Test: `src/lib/i18n/completeness.test.ts` (existing, must pass)

**Interfaces:**
- Produces `m.reading` with these keys (English, exact):

```ts
reading: {
	get: 'Get my reading',
	open: 'Open my reading',
	getPair: 'Get our compatibility reading',
	openPair: 'Open our reading',
	/** Under the button: the topic picked above it. */
	sub: (topic: string) => `written here, just for you: ${topic}`,
	privacy: 'Your chart (planet positions, never your name) is sent to Anthropic’s Claude to write the reading. It isn’t used for training, and we don’t keep your chart or your reading.',
	title: (topic: string) => `Your reading · ${topic}`,
	titlePair: (topic: string) => `Your compatibility · ${topic}`,
	close: 'Close',
	notice: 'We don’t keep your reading. If you leave or refresh this page, it’s gone, so save it before you go.',
	writing: 'Writing your reading…',
	strengths: 'Strengths',
	watchOut: 'Watch out for',
	summary: 'In one paragraph',
	disclaimer: 'A chart is a symbolic language for reflection, not fate.',
	keep: 'This reading isn’t saved anywhere. Keep it:',
	copy: 'Copy text',
	copied: 'Copied',
	save: 'Save as .txt',
	more: 'Read another side of your chart',
	morePair: 'Another side of the two of you',
	busy: 'You’ve had a lot of readings for now. Please come back later.',
	unavailable: 'Readings are resting right now. Please try again later.',
	stopped: 'The reading stopped early.',
	retry: 'Try again',
	orb: (orb: string) => `orb ${orb}`,
	house: (n: number) => `house ${n}`
}
```

`deep.hint` becomes `'Meanwhile, “Get my reading” writes a free reading for you right here.'`

- [ ] **Step 1: Add the group to `en.ts`**, run `npx vitest run src/lib/i18n/completeness.test.ts` — Expected: FAIL for the 12 other languages.
- [ ] **Step 2: Add the translations** to the other 12 files, gender-neutral, in each file's existing register; `deep.hint` in each language names the translated `reading.get` label.
- [ ] **Step 3: Run** `npx vitest run src/lib/i18n` — Expected: PASS (English fixtures untouched).
- [ ] **Step 4: Commit** — `feat(i18n): texts for the on-site reading in 13 languages`.

---

### Task 9: Basis chips and the plain-text version

**Files:**
- Create: `src/lib/reading/basis.ts`, `src/lib/reading/plainText.ts`
- Test: `src/lib/reading/basis.test.ts`, `src/lib/reading/plainText.test.ts`

**Interfaces:**
- Consumes: `BasisRef`, `Reading`, `ReadingTopic` (Task 2); `m.reading`, `m.bodies`, sign and aspect names from `Messages`; `formatDegMin`, `formatOrb`; `PairTopic`.
- Produces:
  - `type BasisContext = { mode: 'single'; chart: Chart } | { mode: 'pair'; a: Chart; b: Chart; cross: CrossAspect[] }`
  - `type ResolvedBasis = { kind: 'placement'; owner: 'A' | 'B' | null; point: Point } | { kind: 'aspect'; a: BodyId; b: BodyId; type: AspectType; orb: number; aOwner: 'A' | null; bOwner: 'B' | null }`
  - `resolveBasis(ref: BasisRef, ctx: BasisContext): ResolvedBasis | null`
  - `readingText(r: Reading, ctx: BasisContext, title: string, m: Messages): string`
  - `readingFilename(mode: 'single' | 'pair', topic: ReadingTopic | PairTopic): string` → `natal-reading-<topic>.txt` / `natal-pair-reading-<topic>.txt`

Rules: single placement → the chart's point with that id (null if absent, e.g. `asc` with time unknown); single aspect → the chart's aspect between `body` and `other` in either order with that type (null if absent); pair placement → the owner's chart (null if owner is `'none'`); pair aspect → the cross-aspect with `a === body`, `b === other`, same type. `readingText`: title, blank line, per section the heading, the basis in words (`Sun square Moon, orb 3°20′` / `Mars in Capricorn 14°02′, house 6`, in the visitor's language from `m`), paragraphs, the two lists with their labels, then `m.reading.summary` + summary, then `m.reading.disclaimer`. Unresolved refs are left out.

- [ ] **Step 1: Write the failing tests**: the fixture chart's Sun placement resolves to its point; `asc` on the unknown-time chart → `null`; an aspect that exists resolves with the chart's orb whichever order `body/other` come in; a made-up aspect type between two real bodies → `null`; pair: a cross-aspect resolves, a placement with owner `'none'` → `null`; `readingText` for a two-section reading in `en` contains both headings, `orb `, `Strengths`, the summary and the disclaimer, and drops an unresolvable ref without leaving an empty line; `readingFilename('pair', 'love')` is `natal-pair-reading-love.txt` and contains no digits.
- [ ] **Step 2: Run to see them fail.**
- [ ] **Step 3: Implement both modules.**
- [ ] **Step 4: Run to see them pass.**
- [ ] **Step 5: Commit** — `feat(reading): basis looked up in the chart, and the reading as plain text`.

---

### Task 10: Reading session and analytics events

**Files:**
- Create: `src/lib/reading/session.svelte.ts`
- Modify: `src/lib/analytics.ts`, `src/lib/analytics.test.ts`
- Test: `src/lib/reading/session.test.ts`

**Interfaces:**
- Consumes: `fetchReading`, `ReadingOutcome` (Task 7); `singleRequest`, `pairRequest` (Task 2); `BasisContext` (Task 9); `track`.
- Produces:
  - `ANALYTICS_EVENTS` gains `'reading_request'`, `'reading_done'`, `'reading_fail'`, `'reading_save'` (`'copy_ai'` and `'ask_ai'` are removed in Task 11, together with `AiBlock.svelte`, their last user).
  - `type ReadingPlace = 'top' | 'bottom' | 'view'`
  - `interface ReadingEntry { topic: ReadingTopic | PairTopic; status: 'writing' | 'done' | 'failed'; sections: ReadingSection[]; summary: string | null; reason: 'busy' | 'unavailable' | 'error' | 'stopped' | null }`
  - `class ReadingSession { constructor(fetcher = fetchReading); readonly context: BasisContext | null; readonly shown: ReadingEntry | null; setSource(ctx: BasisContext | null, locale: Locale): void; start(topic: ReadingTopic | PairTopic, place: ReadingPlace): void; retry(): void; has(topic): boolean; reset(): void }`

Behaviour: entries live in a `SvelteMap` keyed by topic, in memory only. `setSource` with a different chart (compare by object identity of the chart(s)) calls `reset()` first. `start`: shows that topic's entry; if it is `writing` or `done`, nothing is fetched; if `failed` or missing, a new entry starts a fetch with its own `AbortController`, appending sections and the summary as events arrive. Closing the view does not touch the session (writing continues). `reset()` aborts every running fetch and clears all entries; events from an aborted fetch are ignored. Analytics: `reading_request` `{ topic, place, mode }` on each new fetch; `reading_done` `{ topic, mode }`; `reading_fail` `{ reason, mode }` with `stopped` reported as `error`.

- [ ] **Step 1: Write the failing tests** with a fake fetcher you resolve by hand and `track` mocked as in `analytics.test.ts`: starting a topic twice (top then bottom) fetches once; sections appear on `shown` as events come; `done` sets status and fires `reading_done`; a `busy` outcome → status `failed`, reason `busy`, `reading_fail { reason: 'busy' }`; `retry()` after a failure fetches again; switching topics keeps the first entry and `has(first)` stays true; `setSource` with a new chart while writing aborts the old fetch, clears entries, and a late event from the old fetch changes nothing; a `stopped` outcome keeps its sections. - [ ] **Step 2: Run to see them fail** — `npx vitest run src/lib/reading/session.test.ts`.
- [ ] **Step 3: Implement the session and add the four events.**
- [ ] **Step 4: Run** `npm test && npm run check` — Expected: clean.
- [ ] **Step 5: Commit** — `feat(reading): in-memory reading session and analytics events`.

---

### Task 11: The reading view and the buttons on the page

**Files:**
- Create: `src/lib/result/ReadingView.svelte`, `src/lib/result/ReadingBlock.svelte`, `src/lib/result/ReadingButton.svelte`, `src/app.d.ts`
- Modify: `src/lib/result/ResultActions.svelte`, `src/lib/result/PairActions.svelte`, `src/routes/[[lang=lang]]/+page.svelte`, `src/lib/export/pairText.ts`, `src/lib/export/pairText.test.ts`, `src/lib/i18n/messages/*.ts` (removals)
- Delete: `src/lib/result/AiBlock.svelte`, `src/lib/export/aiLinks.ts`, `src/lib/export/aiLinks.test.ts`

**Interfaces:**
- Consumes: `ReadingSession`, `ReadingPlace` (Task 10); `resolveBasis`, `readingText`, `readingFilename`, `BasisContext` (Task 9); `READING_TOPICS` (Task 2); `m.reading` (Task 8); `copyText`, `downloadText`; `pushState`, `page` (`$app/navigation`, `$app/state`).
- Produces:
  - `src/app.d.ts`: `declare global { namespace App { interface PageState { reading?: boolean } } }`.
  - `ReadingButton.svelte` props `{ reading: ReadingSession; mode: 'single' | 'pair'; topics: readonly T[]; topic: T (bindable); topicName: (t: T) => string; place: 'top' | 'bottom' }`: the reading-focus select (unchanged look), the primary button (label `get`/`getPair`, or `open`/`openPair` when `reading.has(topic)`; sub-line `reading.sub(topicName(topic))`), the privacy line in the `.note` style. Tap: `reading.start(topic, place)` then `pushState('', { reading: true })` unless `page.state.reading` is already set.
  - `ReadingView.svelte` props `{ reading: ReadingSession; topicName: (t) => string; topics: readonly (ReadingTopic | PairTopic)[]; onpick: (t) => void }`: a `<dialog>` shown with `showModal()` while `page.state.reading && reading.shown`; closed by ×, Escape (`cancel` event), a click on the backdrop (target is the dialog itself) → all call `history.back()`; a `popstate` (Back gesture) simply leaves `page.state.reading` unset, which closes it. While open, `document.documentElement.style.overflow = 'hidden'`; on close, focus returns to the button that opened it.
  - `ReadingBlock.svelte` props `{ section: ReadingSection; ctx: BasisContext }`: heading (serif), basis line drawn from `resolveBasis` with the existing glyph helpers (body glyph, sign glyph + `formatDegMin`, house; or body glyph, aspect glyph, body glyph + `orb`; pair chips A/B with `--chip-a`/`--chip-b`), paragraphs, and the two lists side by side when not empty (stacked under 30rem).

View content, top to bottom: top bar (`title`/`titlePair` + × button with `aria-label={m.reading.close}`), `notice`, then: while writing with no sections yet, `writing`; each section as a `ReadingBlock`; while writing after some sections, `writing` under them; on `done`, `summary` heading + text, `disclaimer`, `keep`, a row with `copy` (flashes `copied`) and `save`; then `more`/`morePair` with one button per other topic (`onpick`). On `failed`: `busy` or `unavailable` alone; `stopped`/`error`: the sections so far, then `stopped` + `retry`. `reading_save` fires with `{ how: 'copy' | 'txt', topic, mode }`.

Layout: desktop, a column `max-width: 40rem`, `height: calc(100svh - 2rem)`, top-aligned, its body scrolling; `::backdrop` in `color-mix(in srgb, var(--bg) 72%, transparent)`. At `(max-width: 53.75em), (pointer: coarse) and (max-height: 32em)` (the page's own breakpoint), full screen with safe-area padding. Section gap clearly larger than paragraph gap; buttons and the × at least 2.75rem under `pointer: coarse`. Opening: a short fade/rise, none under `prefers-reduced-motion`.

Page wiring (`+page.svelte`): one `const reading = new ReadingSession()`; an `$effect` calling `reading.setSource(…, i18n.locale)` with `{ mode: 'single', chart }` in single view, `{ mode: 'pair', a, b, cross }` in pair view, `null` with no chart; one `<ReadingView>` after the hero, with `onpick` setting `topic` (single) or `pairTopic` (pair) and calling `reading.start(t, 'view')`. `ResultActions` and `PairActions` take a `reading` prop and render `ReadingButton` in place of `AiBlock` (single topics `READING_TOPICS`; the page's `topic` starts at `'personality'` and never holds `'year'`).

Removals: `AiBlock.svelte`; `'copy_ai'` and `'ask_ai'` from `ANALYTICS_EVENTS` (and `analytics.test.ts` switches its sample event from `copy_ai` to `reading_save`); `aiLinks.ts` and its test; `pairLinkText`, `PAIR_LINK_MAX` and the `aiUrl` import from `pairText.ts`, and their tests; `aiLinkText` from `PairActions`; message keys `buttons.askAi`, `buttons.askAiSub`, `buttons.copiedAi`, `buttons.aiOr`, `buttons.copyText`, `buttons.aiPaste`, `pair.askAi`, `pair.askAiSub` in all 13 files (keep `ai.*` and `aiPair.*`: the .txt uses them). Existing privacy lines (`…privacy`, `pair.secondLocal`) speak about the calculation and stay as they are.

- [ ] **Step 1: Write the pieces and wire the page** as above.
- [ ] **Step 2: Run** `npm test && npm run check` — Expected: clean; `grep -rn "chatgpt\|perplexity\|gemini\|askAi" src` finds nothing outside `messages/*.ts` comments.
- [ ] **Step 3: Check it in the browser** with `READING_OFF=` unset and a real key in `.env.local` (or, before the key exists, a temporary fake `stream` in dev): `npm run dev`, cast the fixture chart (Lisbon, 3 June 1992, 07:40), tap "Get my reading" at the top and the bottom, close with × / Escape / backdrop / browser Back, reopen, switch topics inside the view, Copy text and Save as .txt; repeat for a pair; with `READING_OFF=1`, the "resting" message shows. Desktop and the 375 px phone size, both themes.
- [ ] **Step 4: Commit** — `feat(reading): reading view over the page; the outside-AI buttons are gone`.

---

### Task 12: Sample readings and the language check

**Files:**
- Create: `tests/reading-samples.test.ts`

**Interfaces:**
- Consumes: `singleRequest`, `pairRequest` (Task 2); `handleReading` (Task 6) with the real `streamReadingText`.

Runs only when `READING_SAMPLES=1` (`describe.runIf`), with `ANTHROPIC_API_KEY` in the environment, and writes each reading's events as JSON to `.cache/readings/<locale>-<mode>-<topic>.json` (`.cache/` is git-ignored). Set: the fixture chart, `personality`, all 13 languages; `love` and `work` in `en` and `ru`; the unknown-time fixture, `personality`, `en` and `ru`; the pair fixture, `love`, all 13; the pair with B's unknown time, `love`, `en` and `ru`. About 35 readings, roughly $0.05.

- [ ] **Step 1: Write the test file** (each case: build the request, call `handleReading`, read the NDJSON, assert the last line is `end`, 5–6 sections, summary non-empty, every basis ref resolves or is dropped by `resolveBasis` without throwing, and write the file).
- [ ] **Step 2: Run it** — `READING_SAMPLES=1 npx vitest run tests/reading-samples.test.ts` — Expected: PASS, 35 files written. Without the variable the file is skipped and `npm test` stays offline.
- [ ] **Step 3: Model-assisted check**: a fresh reviewer reads every file against this list and reports by file: length 800–1,000 words (or the same reading time); 5–6 sections; no gendered forms for the reader or a partner in ru, uk, pl, ro, it, es, pt, fr, de; no degrees or orbs written in the text; unknown-time readings mention no houses, Ascendant or MC; pair readings use A and B correctly; no follow-up invitation; tone rules. Fix the prompt (Task 4's notes) and rerun the failing languages until the list is clean.
- [ ] **Step 4: Owner reads the Russian files** (`ru-*.json`) and approves; adjust the prompt from their notes.
- [ ] **Step 5: Commit** — `test(reading): sample readings in 13 languages (run on demand)`.

---

### Task 13: Preview, firewall rule, device check and the PR

**Files:** none (deployment and checks).

- [ ] **Step 1: Owner prerequisites** (cannot be done by the implementer): the Max plan's API credit is linked to a Console organization made only for this site (claude.ai → Settings → Billing → API credits → Link organization; 7 days on the plan first); that organization has a monthly spend limit at or under the credit in Settings → Limits, no other credit, no auto-reload; the credit terms allow a public site; `ANTHROPIC_API_KEY` is added in Vercel for Production and Preview.
- [ ] **Step 2: Firewall rule** (Vercel dashboard → the project → Firewall → Configure → New rule, owner or with the owner): name `reading-rate-limit`; if Request Path equals `/api/reading` and Method equals `POST`; then Rate Limit, fixed window, 60 minutes, 5 requests, keyed by IP, action `Too Many Requests (429)`. Confirm its cost on the plan.
- [ ] **Step 3: Push and preview**: `git push -u origin feat/on-site-reading`; open a PR into `main` (description ends with `🤖 Generated with [Claude Code](https://claude.com/claude-code)`); `vercel deploy --scope sandroguras` (never `--prod`); send the owner the preview URL.
- [ ] **Step 4: Check on the preview**: pages are static (view-source shows the full HTML); a reading streams; the 6th request within an hour gets the "lots of readings" message; Vercel's function logs show no chart lines or reading text; `READING_OFF=1` on Preview shows "resting".
- [ ] **Step 5: Phone and desktop**: iPhone 17 Pro (iOS 27) simulator and desktop, both themes: the view opens and closes with ×, Back swipe, Escape and the backdrop without leaving the site; reopen keeps the reading; refresh loses it (the notice says so); spacing between sections, lists and buttons; 44 px targets; Copy text and Save as .txt work; pair reading. Owner checks the preview on their own iPhone. Merge waits for the owner's OK (local merge, per the project's workflow).

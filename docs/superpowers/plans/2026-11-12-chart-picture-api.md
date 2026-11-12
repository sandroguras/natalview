# Chart Picture API Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `POST /api/chart-picture` answers the site's own Instagram-format chart picture (1080x1350 PNG, incognito,
light colours, in the requested language) to the Telegram bot.

**Architecture:** The server renders the real `Wheel.svelte` with `svelte/server` at `t = Infinity`, hands that
markup to the unchanged `buildInstagramSvg` (with `LIGHT_COLORS` and `{ hidden: true }`), and rasterises the result
with resvg using fonts vendored as small subsets of the families the picture names (plus Noto symbol and CJK faces).
The handler reuses the Chart API's key check, body parsing, cast and error answers, so every non-picture answer is
byte for byte what `/api/fingerprint` gives.

**Tech Stack:** SvelteKit 2, Svelte 5 (`svelte/server`), TypeScript, Vitest, `@sveltejs/adapter-vercel`,
`@resvg/resvg-js` 2.6.2, new dev dependencies `subset-font` and `fontkit` (exact versions, as the repo pins).

**Spec:** `docs/superpowers/specs/2026-11-12-chart-picture-api-design.md` (extends
`docs/superpowers/specs/2026-11-11-chart-api-design.md`; that API lives in `src/lib/server/chartApi/`)

## Global Constraints

- Contract (the bot's plan relies on it, do not change): `POST /api/chart-picture`; `Authorization: Bearer <CHART_API_KEY>` checked first, before any parsing or computing.
- Body: exactly the `/api/fingerprint` body without `size` and `theme` (`date`, `time`, `place`, `lang`, optional `overlap`, parsed by `parseChartRequest`); a stray `size` or `theme` is ignored.
- Success: 200, `content-type: image/png`, `cache-control: no-store`, 1080x1350.
- Every other answer (401, 400, 200 JSON `gap` / `overlap` / `invalid`, 500) mirrors `/api/fingerprint` exactly: same status, headers and body.
- The picture is `buildInstagramSvg(chart, meta, wheel, LIGHT_COLORS, m, locale, { hidden: true })`; no second copy of the wheel's or the picture's drawing code.
- Settings: `DEFAULT_SETTINGS` only.
- Birth data never in URLs or logs; log only the error kind (`logFailure`). The picture builder gets no birth data at all.
- The bot waits up to 20 seconds: the route sets `export const config = { maxDuration: 15 }`.
- Fonts: OFL only, each family's licence file vendored next to it. A family whose OFL names a Reserved Font Name that its own name uses (IBM Plex: "Plex") is vendored unmodified, never subset.
- No long dashes (em or en dash) in any user-visible text, code comment or commit message.
- Commands: one file `npx vitest run <file>`; full suite `npx vitest run`; types `npm run check`. Both pass at every commit.

## Review Focus

- **Chinese and Japanese pictures:** the title, sign names and labels must show in Han/kana, not blank or as boxes, with the title and sign names in the serif CJK face. Tests: Task 2 (face resolution), Task 3 (zh reference PNG).
- **Polar birth places:** Placidus falls back to Porphyry above 66.5 degrees; the picture must still come back as a PNG. Test: Task 4 (Longyearbyen).
- **Unknown birth time:** no houses, no axes, no Rising column, as the site draws it; still 200 PNG. Tests: Task 3 and Task 4.
- **A body with `size` or `theme` left in it** (the bot reusing its fingerprint body): ignored, still 1080x1350. Test: Task 4.
- **Two cold calls at once** on a fresh instance (both write the fonts to the temp dir): both succeed. Test: Task 4.

---

### Task 1: The wheel without a browser

**Files:**
- Create: `src/lib/server/chartApi/wheel.ts`
- Create: `src/lib/server/chartApi/svgTexts.ts` (test helper, shared by Tasks 1 and 3)
- Create: `src/lib/i18n/__fixtures__/wheel-page.en.svg` (recorded from the page, Step 1)
- Test: `src/lib/server/chartApi/wheel.test.ts`

**Interfaces:**
- Consumes: `Wheel.svelte` (`{ chart: Chart | null; t: number; onskip?: () => void }`), `castRequest` from `./compute`.
- Produces:
  ```ts
  /** The finished wheel's <svg> markup, as the page shows it at rest; hydration comments removed. */
  export function renderWheel(chart: Chart): string;            // wheel.ts
  /** The text nodes of an SVG in document order, entities decoded, trimmed, empty ones dropped. */
  export function svgTexts(svg: string): string[];               // svgTexts.ts
  ```
  Shared test request, used again in Tasks 3 and 4 (define it in each test file, same values):
  `PAGE_REQ: ChartRequest = { date: '1992-06-03', time: '07:40', place: { id: null, name: 'Lisbon, Portugal', lat: 38.7167, lon: -9.1333, tz: 'Europe/Lisbon' }, lang: 'en' }`.

- [ ] **Step 1: Record the page's wheel.** Start the dev server with a local key (`CHART_API_KEY=dev npm run dev`),
  get the link with `curl -s -H 'authorization: Bearer dev' -H 'content-type: application/json' -d '<PAGE_REQ as JSON>' http://localhost:5173/api/chart`
  and open its `siteUrl` in the browser. Click the wheel to end the animation, keep the mouse off it, and save
  `document.querySelector('.stage svg').outerHTML` as `src/lib/i18n/__fixtures__/wheel-page.en.svg`.

- [ ] **Step 2: Write the failing tests** (cast `PAGE_REQ` with `castRequest` after `initEphemeris()`):

```ts
it('renders the finished wheel without a browser', () => {
	const svg = renderWheel(chart);
	expect(svg.startsWith('<svg')).toBe(true);
	expect(svg).not.toContain('<!--');
	expect(svg.match(/class="aline\b/g)?.length).toBe(wheelLines(chart).length);
	expect(svg.match(/class="aglyph\b/g)?.length).toBe(wheelLines(chart).length);
	expect(svg).not.toContain('filter="url(#laser-glow-'); // no trace glow or laser tip at rest
});
it('has the same texts as the wheel on the page', () => {
	expect(svgTexts(renderWheel(chart))).toEqual(svgTexts(readFileSync('src/lib/i18n/__fixtures__/wheel-page.en.svg', 'utf8')));
});
it('draws no houses or axes for an unknown time', () => {
	const texts = svgTexts(renderWheel(unknown)); // PAGE_REQ with time: null
	for (const axis of ['ASC', 'DSC', 'MC', 'IC']) expect(texts).not.toContain(axis);
});
it('svgTexts decodes entities and skips empty nodes', () => {
	expect(svgTexts('<svg><text>a &amp; b</text><g> </g><tspan>12°</tspan></svg>')).toEqual(['a & b', '12°']);
});
```

- [ ] **Step 3: Run** `npx vitest run src/lib/server/chartApi/wheel.test.ts`. Expected: FAIL (`renderWheel` not defined).

- [ ] **Step 4: Implement** `renderWheel` with `render(Wheel, { props: { chart, t: Infinity } }).body` from
  `svelte/server`, stripping every `<!--...-->`; and `svgTexts` (regex over `>text<`, decode `&amp; &lt; &gt; &quot; &#39;`).

- [ ] **Step 5: Run** the same command. Expected: PASS. If the texts test fails, diff the two lists: a difference
  means the server's wheel is not the page's, which must be fixed in `renderWheel`, never in the fixture.

- [ ] **Step 6: Commit**

```bash
git add src/lib/server/chartApi/wheel.ts src/lib/server/chartApi/svgTexts.ts src/lib/server/chartApi/wheel.test.ts src/lib/i18n/__fixtures__/wheel-page.en.svg
git commit -m "feat(api): render the chart wheel on the server"
```

### Task 2: The picture's fonts

**Files:**
- Create: `scripts/picture-fonts.mjs` (pure `pictureText` export, plus a CLI that writes the subsets)
- Create: `src/lib/server/fonts/picture/` with the 14 files below and one `OFL-<family>.txt` per family
- Create: `src/lib/server/chartApi/pictureFonts.ts`
- Modify: `package.json` (devDependencies `subset-font`, `fontkit`, exact versions; script `"build:picture-fonts": "node scripts/picture-fonts.mjs .cache/picture-font-src"`)
- Test: `src/lib/server/chartApi/pictureFonts.test.ts`

**Interfaces:**
- Consumes: messages (`loadMessages`, `LOCALES`), `SIGN_GLYPHS`, `BODY_GLYPHS`, `ASPECT_GLYPHS`, `fontStacks`, `SYM`.
- Produces:
  ```ts
  // scripts/picture-fonts.mjs (JSDoc-typed; checked by checkJs)
  /** Every character each role can draw in the picture for these messages: unique code points, sorted, U+FE0E removed. */
  export function pictureText(
  	messages: { image: { title: string; generatedOn: string; footer: string }; result: { sun: string; moon: string; rising: string }; signs: string[] }[],
  	symbols: string[]
  ): { serif: string; sans: string; mono: string; symbols: string };
  // serif = titles + signs + 'natalview.com'; sans = generatedOn + footer + sun/moon/rising + 'ASC DSC MC IC Vx AC';
  // mono = '0123456789°\''; symbols = the given glyphs.

  // src/lib/server/chartApi/pictureFonts.ts
  /** Font files for resvg in load order (it matters: resvg's fallback takes the first loaded face with the character). */
  export function pictureFontFiles(locale: Locale): string[];
  export const PICTURE_DEFAULT_FAMILY = 'Instrument Sans';
  ```
  Files in `src/lib/server/fonts/picture/`, and the load order `pictureFontFiles` returns:
  1. `NotoSansSymbols2-Regular.ttf`, 2. `NotoSansMath-Regular.ttf` (only the symbols Symbols 2 lacks, may be none),
  3. zh only: `NotoSerifCJKsc-Regular.otf`, `NotoSansCJKsc-Regular.otf`; ja only: `NotoSerifCJKjp-Regular.otf`, `NotoSansCJKjp-Regular.otf`,
  4. `GolosText-Regular.ttf`, 5. `InstrumentSans-Regular.ttf`, `InstrumentSans-SemiBold.ttf`,
  6. `IBMPlexMono-Regular.ttf`, `IBMPlexMono-Medium.ttf` (unmodified), 7. `CormorantGaramond-Regular.ttf`, `-Medium.ttf`, `-Italic.ttf`.

- [ ] **Step 1: Fetch the sources** (ask the owner before downloading) into `.cache/picture-font-src/` (gitignored), each
  with its folder's `OFL.txt`: from `github.com/google/fonts`: `ofl/cormorantgaramond/CormorantGaramond[wght].ttf`,
  `CormorantGaramond-Italic[wght].ttf`, `ofl/instrumentsans/InstrumentSans[wdth,wght].ttf`, `ofl/golostext/GolosText[wght].ttf`,
  `ofl/ibmplexmono/IBMPlexMono-Regular.ttf`, `IBMPlexMono-Medium.ttf`, `ofl/notosanssymbols2/NotoSansSymbols2-Regular.ttf`,
  `ofl/notosansmath/NotoSansMath-Regular.ttf`; from `github.com/notofonts/noto-cjk`: `Sans/OTF/SimplifiedChinese/NotoSansCJKsc-Regular.otf`,
  `Sans/OTF/Japanese/NotoSansCJKjp-Regular.otf`, `Serif/OTF/SimplifiedChinese/NotoSerifCJKsc-Regular.otf`,
  `Serif/OTF/Japanese/NotoSerifCJKjp-Regular.otf`. If a path has moved, take the same family from the same repo.

- [ ] **Step 2: Write the failing tests** (`faces(locale)` opens `pictureFontFiles(locale)` with `fontkit.openSync`;
  `resolve(ch, stack, faces)` emulates resvg: the first family of the stack that is loaded is primary; if it lacks
  `ch`, the first face in load order that has it):

```ts
it('pictureText collects each role and drops the variation selector', () => {
	const t = pictureText([{ image: { title: 'Ab', generatedOn: 'G', footer: 'F' }, result: { sun: 'S', moon: 'M', rising: 'R' }, signs: ['Овен'] }], ['♈︎']);
	expect(t.serif).toContain('О'); expect(t.serif).toContain('w');   // sign names and the wordmark
	expect(t.sans).toContain('V'); expect(t.mono).toBe("'0123456789°");
	expect(t.symbols).toBe('♈');
});
it('each font file is the family and weight resvg will look for', () => {
	// table: Noto Sans Symbols 2 400, Noto Sans Math 400, Noto Serif CJK SC/JP 400, Noto Sans CJK SC/JP 400,
	// Golos Text 400, Instrument Sans 400 and 600, IBM Plex Mono 400 and 500, Cormorant Garamond 400, 500, 400 italic
	for (const [file, family, weight, italic] of TABLE) {
		const f = fontkit.openSync(file);
		expect([f.familyName, f['OS/2'].usWeightClass, f.italicAngle !== 0]).toEqual([family, weight, italic]);
	}
});
it('every character of every locale resolves to a face', async () => {
	for (const locale of LOCALES) {
		const t = pictureText([await loadMessages(locale)], SYMBOLS);
		const { SERIF, SANS, MONO } = fontStacks(locale);
		for (const [chars, stack] of [[t.serif, SERIF], [t.sans, SANS], [t.mono, MONO], [t.symbols, SYM]])
			for (const ch of chars) expect(resolve(ch, stack, faces(locale)), `${locale} ${ch}`).toBeDefined();
	}
}); // on failure: a translation gained a character; rerun `npm run build:picture-fonts`
it('Cyrillic sans text is Golos Text, Cyrillic serif text Cormorant Garamond', ...);  // ru and uk: every [Ѐ-ӿ] char
it('Chinese and Japanese titles and sign names are the serif CJK face', ...);       // zh: 'Noto Serif CJK SC', ja: 'Noto Serif CJK JP'
it('every astro symbol is in Noto Sans Symbols 2 or Noto Sans Math', ...);           // SIGN_GLYPHS, non-text BODY_GLYPHS, ASPECT_GLYPHS
```

- [ ] **Step 3: Run** `npx vitest run src/lib/server/chartApi/pictureFonts.test.ts`. Expected: FAIL (module not found).

- [ ] **Step 4: Implement** `pictureText`, then the CLI in the same file (runs only when the file is the entry
  point): load every locale's messages with a computed dynamic `import()` of `src/lib/i18n/messages/<locale>.ts`
  (Node 24 strips the type-only imports) and the glyph tables from `src/lib/astro/glyphs.ts` the same way; with
  `subset-font` (`targetFormat: 'sfnt'`) write: Latin and Cyrillic families subset to their role's characters over all
  locales plus printable ASCII (serif role: Cormorant at `wght` 400, 500 and italic 400; sans role: Instrument Sans at
  `wght` 400 and 600, `wdth` 100, Golos Text at `wght` 400); each CJK face subset to only its own locale's role
  characters (serif face: serif role; sans face: sans role); Symbols 2 subset to the symbols it has, Math to the rest;
  IBM Plex Mono copied as is. Fail loudly when a symbol is in neither symbol font. Copy each `OFL.txt` as
  `OFL-<family>.txt`. Run `npm run build:picture-fonts` and look at the total size (expected well under 2 MB).

- [ ] **Step 5: Implement** `pictureFontFiles`: embed the files with
  `import.meta.glob('../fonts/picture/*.{ttf,otf}', { query: '?inline', import: 'default', eager: true })`, write each
  once per instance to `join(tmpdir(), 'natalview-picture-fonts')` (as `png.ts` does), return the paths in the order above.

- [ ] **Step 6: Run** `npx vitest run src/lib/server/chartApi/pictureFonts.test.ts` and `npm run check`. Expected: PASS, 0 errors.

- [ ] **Step 7: Commit**

```bash
git add scripts/picture-fonts.mjs src/lib/server/fonts/picture src/lib/server/chartApi/pictureFonts.ts src/lib/server/chartApi/pictureFonts.test.ts package.json package-lock.json
git commit -m "feat(api): vendored font subsets for the chart picture"
```

### Task 3: The picture as SVG and PNG

**Files:**
- Create: `src/lib/server/chartApi/picture.ts`
- Modify: `src/lib/server/chartApi/png.ts` (`renderPng` takes the fonts to use)
- Create: `tests/reference/chart-picture-en.png`, `chart-picture-ru.png`, `chart-picture-zh.png` (written on first run)
- Test: `src/lib/server/chartApi/picture.test.ts`

**Interfaces:**
- Consumes: `renderWheel`, `svgTexts` (Task 1); `pictureFontFiles`, `PICTURE_DEFAULT_FAMILY` (Task 2); `buildInstagramSvg`, `LIGHT_COLORS` (unchanged).
- Produces:
  ```ts
  // png.ts: the fingerprint keeps its fonts by default
  export function renderPng(svg: string, width: number, font?: { files: string[]; defaultFamily: string }): Uint8Array;
  // picture.ts
  /** Birth data the picture never shows: incognito drops it, and the builder never receives it. */
  export const NO_META: ExportMeta = { date: '', time: null, offsetSeconds: 0, tz: 'UTC', placeLabel: '', lat: 0, lon: 0 };
  /** The site's Instagram picture, incognito, light. `wheel` defaults to renderWheel(chart). */
  export function pictureSvg(chart: Chart, m: Messages, locale: Locale, wheel?: string): string;
  /** What resvg needs on top: the text-presentation selectors (U+FE0E) removed; no symbol font on the server knows them. */
  export function toResvg(svg: string): string;
  /** The 1080x1350 PNG. */
  export function picturePng(chart: Chart, m: Messages, locale: Locale): Uint8Array;
  ```

- [ ] **Step 1: Write the failing tests** (`known`, `unknown` and `FIX_*` as in `src/lib/i18n/en-snapshot.test.ts`;
  `berlin` cast from `{ date: '1990-05-17', time: '14:25', place: { id: 2950159, name: 'Berlin, Germany', lat: 52.52, lon: 13.405, tz: 'Europe/Berlin' } }`;
  `pixelsOff(a, b)` = share of RGBA bytes differing by more than 24, as in `png.test.ts`):

```ts
it('is the site picture in incognito', () => {
	expect(pictureSvg(known, en, 'en', FIX_WHEEL)).toBe(buildInstagramSvg(known, FIX_META, FIX_WHEEL, LIGHT_COLORS, en, 'en', { hidden: true }).svg);
	// and it is the recorded shipped picture without its birth line
	expect(pictureSvg(known, en, 'en', FIX_WHEEL)).toBe(fixture('image-instagram.en.svg').replace(/<text x="540" y="102"[^>]*>[^<]*<\/text>/, ''));
});
it('shows no birth details in any language', async () => {
	for (const locale of LOCALES) {
		const m = await loadMessages(locale);
		const texts = svgTexts(pictureSvg(berlin, m, locale)).join('\n');
		for (const s of ['1990', '14:25', 'Berlin', dateEcho('1990-05-17', LOCALE_INFO[locale].intl)]) expect(texts, locale).not.toContain(s);
	}
});
it('an unknown time has no Rising column and no axes', () => {
	const texts = svgTexts(pictureSvg(unknown, en, 'en'));
	expect(texts).toContain(en.result.sun);
	expect(texts).not.toContain(en.result.rising);
	expect(texts).not.toContain('ASC');
});
it('toResvg removes only the variation selectors', () => {
	expect(toResvg('<text>♈︎ Aries</text>')).toBe('<text>♈ Aries</text>');
});
it('is a 1080x1350 PNG', ...);   // IHDR width 1080, height 1350, PNG signature
it('the server wheel rasterises like the page wheel', () => {
	// pictureSvg(page chart, en, 'en', <wheel-page.en.svg>) vs pictureSvg(page chart, en, 'en'), both toResvg + renderPng with en picture fonts
	expect(pixelsOff(a, b)).toBeLessThan(0.0005);
});
it('matches the reference pictures', () => {
	// berlin in en, ru and zh vs tests/reference/chart-picture-<locale>.png; first run writes them
	expect(pixelsOff(png, reference)).toBeLessThan(0.002);
});
```

- [ ] **Step 2: Run** `npx vitest run src/lib/server/chartApi/picture.test.ts`. Expected: FAIL (module not found).

- [ ] **Step 3: Implement** `renderPng`'s optional `font` (default: today's Cormorant files and `'Cormorant Garamond'`),
  then `picture.ts`. `picturePng` = `renderPng(toResvg(pictureSvg(...)), 1080, { files: pictureFontFiles(locale), defaultFamily: PICTURE_DEFAULT_FAMILY })`.

- [ ] **Step 4: Run** the test file twice (the first run writes the three references). Open each reference PNG and
  compare it with the site's own saved picture for the Berlin chart in incognito (Instagram format) in that language:
  same layout, text and fonts; only the symbol shapes may differ. Every symbol must show. Then run
  `npx vitest run src/lib/server/chartApi/png.test.ts`. Expected: all PASS, fingerprint reference unchanged.

- [ ] **Step 5: Commit**

```bash
git add src/lib/server/chartApi/picture.ts src/lib/server/chartApi/picture.test.ts src/lib/server/chartApi/png.ts tests/reference/chart-picture-*.png
git commit -m "feat(api): the saved chart picture rendered on the server"
```

### Task 4: The endpoint

**Files:**
- Modify: `src/lib/server/chartApi/handle.ts` (shared request reading), `src/lib/server/chartApi/png.ts` (`handleFingerprint` uses it)
- Modify: `src/lib/server/chartApi/picture.ts` (add the handler)
- Create: `src/routes/api/chart-picture/+server.ts`
- Test: `src/lib/server/chartApi/picture.test.ts` (new `describe('handleChartPicture')`)

**Interfaces:**
- Consumes: `picturePng` (Task 3), `castRequest`, `authorized`, `json`, `logFailure`, `MAX_BODY_CHARS`, `loadMessages`.
- Produces:
  ```ts
  // handle.ts: key first, then size, JSON and shape; the error Response exactly as the endpoints answer today
  export function readChartRequest(raw: string, auth: string | null, key: string): { req: ChartRequest; body: Record<string, unknown> } | Response;
  // picture.ts
  export async function handleChartPicture(raw: string, auth: string | null, deps: { key: string }): Promise<Response>;
  ```
  Route: `prerender = false`, `export const config = { maxDuration: 15 }`, `POST` passes `await request.text()`,
  the `authorization` header and `{ key: env.CHART_API_KEY ?? '' }`, like `/api/fingerprint`.

- [ ] **Step 1: Write the failing tests** (`KEY`, `AUTH`, Berlin `req` as in `png.test.ts`):

```ts
it('answers exactly what /api/fingerprint answers when there is no picture', async () => {
	const cases: [string, string | null][] = [
		[post(), null], [post(), 'Bearer nope'], ['{nope', AUTH], ['x'.repeat(5000), AUTH], ['{"date":"1990-05-17"}', AUTH],
		[post({ lang: 'xx' }), AUTH],
		[post({ date: '2024-03-31', time: '02:30' }), AUTH],   // gap
		[post({ date: '2023-10-29', time: '02:30' }), AUTH],   // overlap
		[post({ date: '1850-01-01' }), AUTH]                   // invalid date
	];
	for (const [body, auth] of cases) {
		const [a, b] = [await handleChartPicture(body, auth, deps), await handleFingerprint(body, auth, deps)];
		expect([a.status, a.headers.get('content-type'), a.headers.get('cache-control'), await a.text()])
			.toEqual([b.status, b.headers.get('content-type'), b.headers.get('cache-control'), await b.text()]);
	}
});
it('computes nothing without the key', ...);       // spy compute.castRequest: not called for null and 'Bearer nope'
it('answers a 1080x1350 image/png, no-store', ...); // also for `time: null`, and for Longyearbyen (lat 78.2232, lon 15.6267, 'Arctic/Longyearbyen')
it('ignores size and theme in the body', ...);      // post({ size: 10, theme: 'sepia' }) -> 200 PNG, 1080 wide
it('two concurrent first calls both succeed', ...); // vi.resetModules(), fresh import, Promise.all of two calls -> both 200
it('answers 500 unavailable when casting or drawing fails, logging only the error kind', ...);
	// castRequest mocked to throw new TypeError('secret 1990-05-17 Berlin'): 500 { error: 'unavailable' }, no-store,
	// JSON.stringify(console.error calls) does not contain 'Berlin'
```

- [ ] **Step 2: Run** `npx vitest run src/lib/server/chartApi/picture.test.ts`. Expected: FAIL (`handleChartPicture` not defined).

- [ ] **Step 3: Implement** `readChartRequest`; switch `handleFingerprint` (and `handleChart`) to it; then
  `handleChartPicture`: `readChartRequest`, `initEphemeris()`, `castRequest`; a non-`ok` cast answers `json(200, cast.reply)`;
  otherwise `picturePng(cast.chart, await loadMessages(req.lang), req.lang)` as `image/png`, `no-store`;
  any throw: `logFailure('chart-picture', err)` and `json(500, { error: 'unavailable' })`. Then the route.

- [ ] **Step 4: Run** `npx vitest run src/lib/server/chartApi/`, then `npx vitest run` and `npm run check`. Expected: all PASS, 0 errors.

- [ ] **Step 5: Commit**

```bash
git add src/lib/server/chartApi src/routes/api/chart-picture
git commit -m "feat(api): POST /api/chart-picture for the Telegram bot"
```

### Task 5: Preview check

**Files:** none (verification only)

- [ ] **Step 1: Build** `npm run build`. Expected: success; the `chart-picture` function is listed and its bundle is
  not more than about 3 MB larger than the fingerprint's.
- [ ] **Step 2: Deploy a preview** the way the project does and, with the preview's key, POST the Berlin body (in the
  body only) twice to `/api/chart-picture` with `curl -o <scratch>/pic.png -w '%{http_code} %{content_type} %{time_total}\n'`.
  Expected: `200 image/png`, the first (cold) call well under 15 s, the second under 2 s. Repeat with `"lang":"ru"`,
  `"lang":"zh"` and `"time":null`; open the PNGs and compare each with the site's own incognito Instagram picture
  for the same birth on the preview.
- [ ] **Step 3: Check the firewall rule** in the Vercel dashboard: the Chart API rule matches paths starting with
  `/api/chart`, which already covers `/api/chart-picture`. If it lists exact paths instead, add this path (owner's OK).
- [ ] **Step 4: Check the logs** of the preview's function: no date, time or place appears for these calls.

## As built

- No CJK fonts: the owner declined the download, so `zh` and `ja` are refused like an unknown `lang`.
- Symbols come from Noto Sans Symbols first, then Noto Sans Symbols 2, then Noto Sans Math (the owner approved the extra font).
- A font family is matched by name ID 16, then name ID 1.

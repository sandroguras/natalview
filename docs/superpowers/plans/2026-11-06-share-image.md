# Light Chart Image and Image Sharing Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The exported chart picture is light (white background), there is a 4:5 picture for Instagram, and "Share" can send the picture itself (ticks "Image" / "Text", "Hide date and place of birth") to Reddit, Instagram and the rest — through the phone's share sheet, or download + copy + compose page on a computer.

**Architecture:** Picture building stays a pure SVG builder in `src/lib/export/chartImage.ts` (now with a fixed light palette, a "hidden" header and a second 4:5 layout), rasterised in the browser. What a share button does is decided by a new pure function `planShare` (`src/lib/share/sharePlan.ts`) from the ticks, the target and the device; `ResultPanel.svelte` only renders the ticks, prepares the pictures while the menu is open and carries out the planned action.

**Tech Stack:** SvelteKit 2 + Svelte 5 runes, TypeScript, Vitest, Web Share API (`navigator.share` / `navigator.canShare` with `files`), Clipboard API, `simple-icons`.

**Spec:** `docs/superpowers/specs/2026-11-06-share-image-design.md`

## Global Constraints

- No server, no upload: everything is built and shared from the browser.
- Analytics props never carry birth data (`track` in `src/lib/analytics.ts` already rejects date/time-looking values).
- Every new string exists in all 13 locales: en, ru, uk, pl, ro, it, es, pt, fr, de, tr, zh, ja (`src/lib/i18n/completeness.test.ts` enforces it).
- The picture is always light, whatever the site's theme: background `#ffffff`.
- When the Share menu opens only "Image" is ticked; the last ticked of "Image"/"Text" cannot be unticked.
- The chart link travels only when "Text" is ticked.
- "Hide date and place of birth" is shown only while "Image" is ticked and changes only the pictures (and their file names).
- The export code (`$lib/export/chartImage`) is imported dynamically, never on page load.
- Touch targets 44 px on coarse pointers; drawers open downward inside the card (existing `.drawer` + `slide`).
- Branch + PR; tests green before commit; the owner's real birth data never appears in tests or fixtures.

## Review Focus

1. **iPhone Safari loses the user gesture** if anything is awaited before `navigator.share` / `window.open` / clipboard write: the share silently fails or the tab is blocked as a pop-up. Expected: the click handler uses pictures already prepared and calls `navigator.share`/`window.open` without a prior `await`. Task 5 Step 5 checks this in the browser on a phone-sized touch emulation and by code reading (no `await` before those calls).
2. **Ticking "Hide" while pictures are being prepared** must never share the old picture with the birth data. Expected: prepared pictures are keyed by the hidden flag; a stale preparation is discarded. Task 5 Step 1 tests `PreparedPictures.get(hidden)` never returning pictures built for the other flag.
3. **Unknown birth time:** the Instagram picture shows Sun and Moon only, no Rising (and the tall one keeps today's behaviour). Task 2 test `drops Rising when the time is unknown`.
4. **The wheel on white:** halos (`stroke="var(--bg)"`), the backdrop gradient and the glow resolve to the light palette, so nothing dark is left around glyphs. Task 1 test `paints the wheel with the light palette` (no dark-theme hex in the output) plus the browser look in Task 5.
5. **Chinese and Japanese pictures** use their font stacks in the new 4:5 layout too. Task 2 test `uses the locale's font stacks`.

---

### Task 1: New strings in all 13 languages

**Files:**
- Modify: `src/lib/i18n/messages/{en,ru,uk,pl,ro,it,es,pt,fr,de,tr,zh,ja}.ts`
- Test: `src/lib/i18n/completeness.test.ts` (existing, unchanged)

**Interfaces:**
- Produces: `m.image.hidden: string`; `m.share.image`, `m.share.text`, `m.share.hide`, `m.share.saved`, `m.share.savedCopied`, `m.share.instagramDesktop`, `m.share.instagramNeedsImage`: `string`; `m.share.privacy` unchanged.

- [ ] **Step 1: Add the English strings to `en.ts`**

`image.hidden: 'Birth data hidden'`; in `share`: `image: 'Image'`, `text: 'Text'`, `hide: 'Hide date and place of birth'`, `saved: 'Image saved'`, `savedCopied: 'Image saved, text copied. Drop the image into your post'`, `instagramDesktop: 'Image saved. Post it from the Instagram app on your phone'`, `instagramNeedsImage: 'Tick “Image” to share to Instagram'`.

- [ ] **Step 2: Run the completeness test**

Run: `npx vitest run src/lib/i18n/completeness.test.ts`
Expected: FAIL — the 12 other locales lack the new keys.

- [ ] **Step 3: Add the translations to the 12 other files**, natural and short, matching each file's tone (ru «Данные рождения скрыты», «Картинка», «Текст», «Скрыть дату и место рождения», …; Russian «ты» form as the rest of `ru.ts`). Japanese and Chinese without spaces before punctuation.

- [ ] **Step 4: Run the test**

Run: `npx vitest run src/lib/i18n/` — Expected: PASS.

- [ ] **Step 5: Commit** — `git commit -m "feat(i18n): strings for image sharing in all languages"`

### Task 2: Light tall picture, hidden header, file names

**Files:**
- Modify: `src/lib/export/chartImage.ts`
- Test: `src/lib/export/chartImage.test.ts`

**Interfaces:**
- Consumes: `m.image.hidden` (Task 1).
- Produces:
  - `export const LIGHT_COLORS: ThemeColors` — `bg '#ffffff'`, `bg2 '#f3f1ec'`, `panel '#f6f4ef'`, `line '#c8c2b6'`, `ink '#1c1814'`, `dim '#5e5548'`, `faint '#8d8473'`, `metal '#7c2d1a'`, `metal2 '#a78a5e'`, `glow 'rgba(124,45,26,0)'`, `fire '#b5381d'`, `earth '#56702a'`, `air '#a07a12'`, `water '#1d6a78'`, `soft '#1d6a78'`, `hard '#b5381d'`, `laser '#d4471c'`, `laser-core '#ffffff'` (tunable after the look check, keep keys).
  - `export interface ImageOptions { hideBirthData?: boolean }`
  - `buildChartSvg(chart, meta, wheelMarkup, colors, m, locale, opts?: ImageOptions)` — unchanged signature plus the optional last argument; with `hideBirthData` the second header line is `m.image.hidden` instead of `date · place`.
  - `imageFilename(meta: ExportMeta, opts?: { hidden?: boolean; variant?: 'tall' | 'instagram' }): string` → `natal-chart-<date>.jpg`, `natal-chart-<date>-instagram.jpg`, hidden: `natal-chart.jpg` / `natal-chart-instagram.jpg`.
  - `readThemeColors` stays (unused by the image after Task 5; keep it, the site's theme toggle code may not need it — delete only if nothing imports it).

- [ ] **Step 1: Write the failing tests** in `chartImage.test.ts`:

```ts
it('hides date, time and place when asked, keeping the chart', () => {
	const { svg } = buildChartSvg(chart, meta, wheel, LIGHT_COLORS, en, 'en', { hideBirthData: true });
	expect(svg).toContain(en.image.hidden);
	expect(svg).not.toContain('Lisbon');
	expect(svg).not.toContain('1992');
	expect(svg).not.toContain('07:40');
	expect(svg).toContain('viewBox="0 0 1000 1000"');
});
it('paints the wheel with the light palette', () => {
	const dark = '<svg viewBox="0 0 1000 1000"><circle fill="var(--bg)" stroke="var(--ink)"/><stop style="stop-color: var(--bg)"/></svg>';
	const { svg } = buildChartSvg(chart, meta, dark, LIGHT_COLORS, en, 'en');
	expect(svg).toContain('<rect width="1200"');
	expect(svg).toContain('fill="#ffffff"');
	expect(svg).not.toMatch(/#0c0a12|#efe6d4/);
});
it('names files without the date when the birth data is hidden', () => {
	expect(imageFilename(meta)).toBe('natal-chart-1992-06-03.jpg');
	expect(imageFilename(meta, { variant: 'instagram' })).toBe('natal-chart-1992-06-03-instagram.jpg');
	expect(imageFilename(meta, { hidden: true })).toBe('natal-chart.jpg');
	expect(imageFilename(meta, { hidden: true, variant: 'instagram' })).toBe('natal-chart-instagram.jpg');
});
```

- [ ] **Step 2: Run** `npx vitest run src/lib/export/chartImage.test.ts` — Expected: FAIL (`LIGHT_COLORS` not exported).

- [ ] **Step 3: Implement** `LIGHT_COLORS`, `ImageOptions`, the hidden header line and the new `imageFilename` in `chartImage.ts`.

- [ ] **Step 4: Run** `npx vitest run src/lib/export/ src/lib/i18n/en-snapshot.test.ts` — Expected: PASS; the English snapshot is unchanged (it passes its own dark `FIX_COLORS` and no options).

- [ ] **Step 5: Commit** — `git commit -m "feat(image): light palette, hidden birth data, file names"`

### Task 3: The 4:5 Instagram picture

**Files:**
- Modify: `src/lib/export/chartImage.ts`
- Test: `src/lib/export/chartImage.test.ts`

**Interfaces:**
- Consumes: `LIGHT_COLORS`, `ImageOptions`, `fontStacks`, `resolveCssVars` (Task 2 / existing).
- Produces: `export const INSTAGRAM_SIZE = { width: 1080, height: 1350 }`; `buildInstagramSvg(chart: Chart, meta: ExportMeta, wheelMarkup: string, colors: ThemeColors, m: Messages, locale: Locale, opts?: ImageOptions): { svg: string; width: number; height: number }`.

Layout: title (`m.image.title`) and, unless hidden, `date · place` (else `m.image.hidden`) at the top; the wheel centred, as large as fits (about 960 px); under it Sun, Moon and (time known) Rising as large serif text with sign glyphs in element colours, labels from `m.result.sun/moon/rising` and names from `m.signs`; `m.image.footer` at the bottom. Same `.sym` style block and background `rect` as the tall picture.

- [ ] **Step 1: Write the failing tests:**

```ts
describe('buildInstagramSvg', () => {
	it('is 4:5 with the wheel, the big three and the footer', () => {
		const { svg, width, height } = buildInstagramSvg(chart, meta, wheel, LIGHT_COLORS, en, 'en');
		expect([width, height]).toEqual([1080, 1350]);
		expect(svg).toContain('viewBox="0 0 1000 1000"');
		expect(svg).toContain(en.result.sun);
		expect(svg).toContain(en.result.rising);
		expect(svg).toContain(en.image.footer);
		expect(svg).not.toContain('var(--');
	});
	it('drops Rising when the time is unknown', async () => {
		const noTime = buildChart({ jdUT: julianDayUT(1992, 6, 3, 12), lat: 38.7167, lon: -9.1333, timeKnown: false, settings: DEFAULT_SETTINGS });
		const { svg } = buildInstagramSvg(noTime, { ...meta, time: null }, wheel, LIGHT_COLORS, en, 'en');
		expect(svg).not.toContain(en.result.rising);
	});
	it('hides the birth data when asked', () => {
		const { svg } = buildInstagramSvg(chart, meta, wheel, LIGHT_COLORS, en, 'en', { hideBirthData: true });
		expect(svg).toContain(en.image.hidden);
		expect(svg).not.toContain('Lisbon');
	});
	it("uses the locale's font stacks", async () => {
		const ja = (await import('$lib/i18n/messages/ja')).default;
		const { svg } = buildInstagramSvg(chart, meta, wheel, LIGHT_COLORS, ja, 'ja');
		expect(svg).toContain('Hiragino Sans');
	});
});
```

- [ ] **Step 2: Run** `npx vitest run src/lib/export/chartImage.test.ts` — Expected: FAIL (`buildInstagramSvg` not exported).
- [ ] **Step 3: Implement `buildInstagramSvg`.** Reuse the header/escaping helpers; do not duplicate the font stacks.
- [ ] **Step 4: Run** the same command — Expected: PASS.
- [ ] **Step 5: Commit** — `git commit -m "feat(image): 4:5 picture for Instagram"`

### Task 4: What a share button does (`planShare`)

**Files:**
- Create: `src/lib/share/sharePlan.ts`
- Test: `src/lib/share/sharePlan.test.ts`

**Interfaces:**
- Consumes: `networkUrl`, `NetworkId` from `src/lib/share/social.ts`.
- Produces:

```ts
export type ShareTarget = NetworkId | 'instagram' | 'other';
export interface ShareChoice { image: boolean; text: boolean; hide: boolean }
export interface ShareEnv { fileSheet: boolean; touch: boolean }
export type Picture = 'tall' | 'instagram';
export type ShareAction =
	| { kind: 'compose'; url: string }                                   // text only, network page
	| { kind: 'sheet'; picture: Picture | null; withText: boolean }      // system share sheet
	| { kind: 'download'; picture: Picture; copyText: boolean; open: string | null; note: 'saved' | 'savedCopied' | 'instagramDesktop' }
	| { kind: 'disabled'; reason: 'instagramNeedsImage' | 'noSheet' };
export const REDDIT_IMAGE_POST = 'https://www.reddit.com/r/AstrologyCharts/submit?type=IMAGE';
export const DEFAULT_CHOICE: ShareChoice; // { image: true, text: false, hide: false }
export const SHARE_TARGETS: ShareTarget[]; // ['reddit','instagram','telegram','whatsapp','x','threads','facebook','other'] — menu order
export function toggleChoice(c: ShareChoice, key: 'image' | 'text'): ShareChoice; // never leaves both off; unticking image clears hide
export function planShare(target: ShareTarget, choice: ShareChoice, env: ShareEnv, url: string, text: string): ShareAction;
export function shareEnv(): ShareEnv; // browser only: fileSheet = navigator.canShare?.({ files: [new File([''], 'x.jpg', { type: 'image/jpeg' })] }) === true; touch = matchMedia('(pointer: coarse)').matches
```

Rules (from the spec): picture = `'instagram'` for the Instagram target, else `'tall'`. Text only: instagram → disabled `instagramNeedsImage`; other → `sheet` with `picture: null, withText: true`; networks → `compose` with `networkUrl`. Image ticked: phone (`fileSheet && touch`) → `sheet` with the picture, `withText = choice.text`; `other` → `sheet` if `fileSheet` else disabled `noSheet`; computer + network → `download`, `copyText = choice.text`, `note` = instagram ? `instagramDesktop` : text ? `savedCopied` : `saved`, `open` = reddit → `REDDIT_IMAGE_POST`; x → text ? `networkUrl('x', url, text)` : `'https://x.com/intent/post'`; threads/facebook/telegram/whatsapp → text ? `networkUrl(...)` : `null`; instagram → `null`. The chart `url` must not appear in any action when `choice.text` is false.

- [ ] **Step 1: Write the failing tests** (table-driven) covering: default choice; `toggleChoice` keeps one on and clears `hide`; text-only compose for reddit equals `networkUrl('reddit', …)`; instagram text-only disabled; phone image → sheet with `'instagram'` for instagram and `'tall'` for reddit, `withText` follows the tick; computer reddit image-only → download, `open === REDDIT_IMAGE_POST`, `copyText false`, note `saved`; computer telegram image-only → `open null`; computer x image+text → `open` is the X intent with text; computer instagram → note `instagramDesktop`, `open null`; other on computer with/without `fileSheet`; and one property test: for every target × env with `text: false`, `JSON.stringify(action)` does not contain the chart url.
- [ ] **Step 2: Run** `npx vitest run src/lib/share/sharePlan.test.ts` — Expected: FAIL (module missing).
- [ ] **Step 3: Implement** `sharePlan.ts`.
- [ ] **Step 4: Run** — Expected: PASS.
- [ ] **Step 5: Commit** — `git commit -m "feat(share): decide what each share button does"`

### Task 5: The Share menu, prepared pictures, light download

**Files:**
- Modify: `src/lib/result/ResultPanel.svelte`
- Modify: `src/lib/analytics.ts` (event `share_image`)
- Create: `src/lib/share/prepared.ts` + `src/lib/share/prepared.test.ts`

**Interfaces:**
- Consumes: Tasks 1–4 (`LIGHT_COLORS`, `buildChartSvg`, `buildInstagramSvg`, `svgToJpeg`, `imageFilename`, `planShare`, `toggleChoice`, `DEFAULT_CHOICE`, `SHARE_TARGETS`, `shareEnv`).
- Produces: `class PreparedPictures { request(hidden: boolean, build: (hidden: boolean) => Promise<Record<Picture, File>>): void; get(hidden: boolean): Record<Picture, File> | null }` in `prepared.ts` — keeps only the newest request per key and never returns pictures built for the other flag.

- [ ] **Step 1: Write the failing test** `prepared.test.ts`: request(false) then request(true) before the first resolves; after both resolve `get(true)` returns the second set and `get(false)` returns the first; a build that resolves after a newer request for the same key is ignored.
- [ ] **Step 2: Run, implement `prepared.ts`, run again** — `npx vitest run src/lib/share/prepared.test.ts`: FAIL then PASS.
- [ ] **Step 3: Rework the share drawer in `ResultPanel.svelte`:**
  - state `choice = $state(DEFAULT_CHOICE)` (fresh each time the menu opens), env from `shareEnv()` on open;
  - two ticks "Image"/"Text" (`toggleChoice`), and "Hide date and place of birth" only while `choice.image`; checkbox style as the form's "I don't know the birth time" (`.check`, `margin: 0`);
  - buttons in `SHARE_TARGETS` order with `simple-icons` (`siInstagram` added), "Other apps" only when `planShare('other', …).kind !== 'disabled'`; Instagram disabled with `m.share.instagramNeedsImage` as its title/hint when text-only; "Copy link" stays;
  - while the menu is open and `choice.image`: `prepared.request(choice.hide, build)` where `build` imports `$lib/export/chartImage` and returns `{ tall, instagram }` as `File`s (`svgToJpeg` of `buildChartSvg`/`buildInstagramSvg` with `LIGHT_COLORS` and the wheel `.stage svg` markup, names from `imageFilename`); buttons that need a picture show `m.buttons.preparingImage` and are disabled until `prepared.get(choice.hide)` is ready;
  - click → `planShare(...)`, then **without awaiting first**: `compose` → let the `<a target=_blank>` navigate; `sheet` → `navigator.share({ files?, text?, url?, title })`; `download` → `downloadBlob`, `window.open(open, '_blank', 'noopener')` if `open`, clipboard write of `text + ' ' + url` if `copyText`, then show `m.share[note]` under the strip for ~4 s;
  - `m.share.privacy` shown only when `choice.text`;
  - `track('share_image', { network, text: String(choice.text), hidden: String(choice.hide) })` for picture shares; text-only keeps `share_social` / `share_native`.
- [ ] **Step 4: Download menu** uses `LIGHT_COLORS` instead of `readThemeColors()` and `imageFilename(meta)`; add `'share_image'` to `AnalyticsEvent`. Run `npx vitest run && npm run check && npm run build` — Expected: all pass, 0 errors.
- [ ] **Step 5: Check in the browser** (`npm run build`, preview server, a test chart such as 23.08.1979 14:30 Kyiv — never the owner's data):
  - Download → the picture is white, the wheel's halos and glow are not dark, axis degrees readable;
  - Share opens with only "Image" ticked; unticking it is refused while "Text" is off; "Hide" appears only with "Image";
  - desktop: Reddit (image only) downloads `natal-chart-<date>.jpg` and opens the r/AstrologyCharts image post page; with "Hide" the file is `natal-chart.jpg` and the header says "Birth data hidden"; Instagram downloads the 4:5 file and shows the note; Telegram image-only opens nothing;
  - touch emulation (mobile preset): the buttons call `navigator.share` with a file (stub `navigator.share` in the console to log its argument) and there is no `await` between the click and that call (read the handler);
  - Russian and Japanese pages: strings translated, pictures in the right fonts.
- [ ] **Step 6: Commit** — `git commit -m "feat(share): share the chart picture to Reddit, Instagram and more"`

### Task 6: PR

- [ ] **Step 1:** `git push -u origin <branch>`; `gh pr create` with a summary of the spec's goals, the calls marked "my call" in the spec, and the browser checks done. Merge and deploy only on the owner's "Merge and deploy".

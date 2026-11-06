# Languages Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The site works fully in 13 languages, picked by URL (`/ru/`), browser language or the visitor's own choice, with native-script city search for Chinese and Japanese.

**Architecture:** A small own i18n layer (`src/lib/i18n/`): one typed messages module per language, English as the source type, a reactive current-locale store. The single page moves to an optional `[[lang=lang]]` route and is prerendered 13 times; the root gets an inline head script that redirects to the browser's language before paint, keeping `#…`. Library modules that produce text take a `Messages` argument instead of importing English constants. Chinese and Japanese city names ship as separate packs loaded only when the query contains Han or kana.

**Tech Stack:** SvelteKit 2 (adapter-static, prerender), Svelte 5 runes, TypeScript, Vitest, `Intl.DateTimeFormat` / `Intl.DisplayNames`, GeoNames alternate names.

**Spec:** `docs/superpowers/specs/2026-11-06-languages-design.md`

## Global Constraints

- Locales, exactly: `en, ru, uk, pl, ro, it, es, pt, fr, de, tr, zh, ja` (`pt` = Brazilian, `zh` = Simplified).
- English is the default and lives at `/`; every other locale at `/<code>/` (trailing slash).
- Browser mapping: `zh-TW`, `zh-HK`, `zh-MO`, `zh-Hant*` → `en`; `pt-PT` → `pt`; otherwise the primary subtag (`de-AT` → `de`); unsupported → `en`. A stored choice beats the browser.
- Share links always point at `/` (no language); the part after `#` never changes format.
- Brand "Natal" and price "$3" are not translated. City names are not translated.
- AI prompt: instructions in the visitor's language plus "answer in <language>"; the chart data block stays English.
- Date input order: `ymd` for `zh`, `ja`; `dmy` for all others. Echo in words via `Intl.DateTimeFormat(locale, { dateStyle: 'long' })`.
- Romanian uses ș/ț with comma below (U+0219, U+021B), never cedilla (U+015F, U+0163).
- Tone: ru/uk "ты", de "du", fr "vous", es/it/pt informal "tú/tu/você", pl "ty", ro "tu", tr "sen", ja です/ます, zh neutral "你".
- No birth data in analytics; events gain only `lang`.
- Every string of every locale lives in that locale's files: `src/lib/i18n/messages/<code>.ts` and `src/lib/content/texts/<code>.json`.
- Workflow: one feature branch `feat/languages`, commits per task, PR at the end; real birth data never in the repo.

## Review Focus

1. Root redirect keeps `#…` exactly and never loops (stored `en`, unsupported browser, no JS) → covered in Task 4 (`redirectTarget` tests).
2. Switching language with a chart open keeps the chart and the form values → Task 5 browser check and `switchHref` test.
3. Long German/Russian/French strings overflowing buttons at 375 px → Task 11 length test + Task 12 browser check.
4. Turkish dotted/dotless i in search and uppercase labels (`ı`, `İ`) → Task 8 adds `normalize('Diyarbakır') === 'diyarbakir'` and `<html lang>` per page (Task 4) so CSS uppercase is correct.
5. A Chinese visitor typing Simplified 东京 and a Japanese visitor typing 東京 both find Tokyo; a mixed query ("東京 Japan") still works → Task 8 tests.

---

### Task 1: i18n core

**Files:**
- Create: `src/lib/i18n/locales.ts`, `src/lib/i18n/locale.svelte.ts`, `src/lib/i18n/messages/en.ts`, `src/lib/i18n/index.ts`
- Test: `src/lib/i18n/locales.test.ts`

**Interfaces:**
- Produces:
  - `type Locale = 'en' | 'ru' | 'uk' | 'pl' | 'ro' | 'it' | 'es' | 'pt' | 'fr' | 'de' | 'tr' | 'zh' | 'ja'`
  - `const LOCALES: Locale[]` (order above), `const LOCALE_INFO: Record<Locale, { native: string; dateOrder: 'dmy' | 'ymd'; intl: string }>` (`intl`: `pt-BR`, `zh-CN`, others = code)
  - `function pickLocale(browser: readonly string[], stored: string | null): Locale`
  - `type Messages` = `typeof en` (deep, `as const` not required; strings and functions)
  - `function loadMessages(locale: Locale): Promise<Messages>` (dynamic `import()` per locale)
  - `i18n` store in `locale.svelte.ts`: `i18n.locale: Locale`, `i18n.m: Messages`, `setLocale(locale, messages)`

- [ ] **Step 1: Write failing tests** `pickLocale`:
```ts
expect(pickLocale(['ru-RU', 'en'], null)).toBe('ru');
expect(pickLocale(['de-AT'], null)).toBe('de');
expect(pickLocale(['pt-PT'], null)).toBe('pt');
expect(pickLocale(['zh-TW', 'zh'], null)).toBe('en');
expect(pickLocale(['zh-Hant-HK'], null)).toBe('en');
expect(pickLocale(['zh-CN'], null)).toBe('zh');
expect(pickLocale(['ko', 'sv'], null)).toBe('en');
expect(pickLocale(['ru'], 'fr')).toBe('fr');
expect(pickLocale(['ru'], 'xx')).toBe('ru'); // unknown stored value ignored
```
- [ ] **Step 2: Run** `npx vitest run src/lib/i18n` — Expected: FAIL (module missing).
- [ ] **Step 3: Implement** `locales.ts`, and `messages/en.ts` as an empty-but-typed object for now (filled in Task 2).
- [ ] **Step 4: Run** — Expected: PASS.
- [ ] **Step 5: Commit** `feat(i18n): locale list, browser locale picking`

### Task 2: Move every English string into `messages/en.ts` and `texts/en.json`

**Files:**
- Modify: `src/lib/i18n/messages/en.ts`; move `src/lib/content/texts.json` → `src/lib/content/texts/en.json`
- Modify (take `m: Messages` or read `i18n.m`, no English literals left): `src/lib/astro/glyphs.ts` (keep English `SIGN_NAMES`/`BODY_NAMES` for the AI data block, rename to `SIGN_NAMES_EN`/`BODY_NAMES_EN`), `src/lib/content/placements.ts`, `src/lib/export/aiText.ts`, `src/lib/export/chartImage.ts`, `src/lib/share/social.ts`, `src/lib/form/blocker.ts`, `src/lib/table/tableModel.ts`, all components under `src/lib/form`, `src/lib/result`, `src/lib/table`, `src/lib/ui`, `src/routes/+page.svelte`
- Test: existing tests + `src/lib/i18n/en-snapshot.test.ts`

**Interfaces:**
- Consumes: `Messages`, `i18n` (Task 1)
- Produces (used by all later tasks):
  - Top-level groups in `Messages` (later tasks reference these names): `head` (`title`, `description`), `form` (incl. `datePlaceholder`, `dateFormatHint`, errors), `result`, `buttons` (all button labels), `headings` (section and card headings), `share`, `download`, `deep` (the $3 dialog), `table`, `footer`, `image` (JPG labels), `ai`, `blocker`, plus the name tables below
  - `m.signs: string[12]`, `m.bodies: Record<BodyId,string>`, `m.aspects: Record<AspectType,string>`, `m.topics: Record<Topic,string>`
  - `placementText(texts: PlacementTexts, id, sign)`, `chartSummary(texts, chart)`, `type PlacementTexts`, `loadTexts(locale): Promise<PlacementTexts>`
  - `buildAiText(chart, meta, topic, m: Messages)`; `buildChartSvg(chart, meta, wheel, colors, m: Messages, locale: Locale)`; `shareText(signs, m: Messages)`; `castBlocker(value, m: Messages)`
  - AI prompt keys: `m.ai.intro: string[]`, `m.ai.focus: string`, `m.ai.guidelines: string[]`, `m.ai.answerIn: string` (e.g. "Answer in English.")

- [ ] **Step 1: Write the failing snapshot test** `en output is unchanged`: with the fixture chart from `aiText.test.ts`, `buildAiText(chart, meta, 'personality', en)` equals the string produced on `main` before this task (paste it into the test as the expected literal), and `shareText({sun:'Gemini',moon:'Taurus',rising:'Leo'}, en)` equals `'My natal chart: Sun in Gemini, Moon in Taurus, Leo rising.'`.
- [ ] **Step 2: Run** — Expected: FAIL (signatures).
- [ ] **Step 3: Refactor** modules and components; components read `i18n.m` (Task 1 store), set to English in `+layout.ts` for now.
- [ ] **Step 4: Run** `npx vitest run && npm run check` — Expected: all pass, 0 errors. Also `grep -rnE ">[A-Z][a-z]+ [a-z]+" src/lib --include=*.svelte` finds no visible English sentences outside `messages/`.
- [ ] **Step 5: Browser check:** the English page looks and behaves exactly as before (form, cast, share, download, table, tooltips).
- [ ] **Step 6: Commit** `refactor(i18n): all user-facing text comes from messages`

### Task 3: Completeness test harness

**Files:**
- Create: `src/lib/i18n/completeness.test.ts`

**Interfaces:**
- Consumes: `LOCALES`, `loadMessages`, `loadTexts`
- Produces: a test every translation task must pass.

- [ ] **Step 1: Write tests** iterating `LOCALES` (skipping those whose files don't exist yet via a `READY: Locale[]` list in the test, initially `['en']`):
  - same key paths and array lengths as `en`; function-valued messages return non-empty strings for sample args;
  - no value equal to the English one except an allow-list (`'Natal'`, `'$3'`, `'MC'`, `'ASC'`, `'Vx'`, numbers, URLs) and per-locale allow-list entries in the locale file (`export const sameAsEnglish = [...]`);
  - placement texts: 12 entries per body, all non-empty;
  - Romanian: no U+015F/U+0163.
- [ ] **Step 2: Run** — Expected: PASS for `en`.
- [ ] **Step 3: Commit** `test(i18n): completeness checks for every locale`

### Task 4: Routes, prerender, head, root redirect

**Files:**
- Create: `src/params/lang.ts`, `src/lib/i18n/redirect.ts`, `src/lib/i18n/head.ts`
- Move: `src/routes/+page.svelte` → `src/routes/[[lang=lang]]/+page.svelte`; `+page.ts` there with `entries()`
- Modify: `src/routes/+layout.ts` (load messages + texts for the route locale; `export const trailingSlash = 'always'`), `src/app.html` (`<html lang="%lang%">`), `svelte.config.js` (`prerender.entries` if needed)
- Create: `src/hooks.server.ts` — `handle` with `transformPageChunk` replacing `%lang%` by the route's locale (`event.params.lang ?? 'en'`); it runs during prerendering, so every static page gets the right `lang`, which also makes CSS `text-transform: uppercase` correct for Turkish.
- Test: `src/lib/i18n/redirect.test.ts`, `src/lib/i18n/head.test.ts`

**Interfaces:**
- Produces:
  - `function redirectTarget(pathname: string, hash: string, browser: readonly string[], stored: string | null): string | null` — `null` = stay
  - `const REDIRECT_SCRIPT: string` — inline-able source of the same logic (no imports), injected into the root page head only
  - `function headFor(locale: Locale, m: Messages): { title: string; description: string; alternates: { hreflang: string; href: string }[] }` (12 locales + `en` at `/` + `x-default` → `/`)

- [ ] **Step 1: Failing tests** for `redirectTarget`:
```ts
expect(redirectTarget('/', '#1990-03-10_0915_kyiv-703448', ['ru'], null)).toBe('/ru/#1990-03-10_0915_kyiv-703448');
expect(redirectTarget('/', '', ['en-US'], null)).toBeNull();
expect(redirectTarget('/', '', ['ru'], 'en')).toBeNull();
expect(redirectTarget('/ru/', '', ['de'], null)).toBeNull(); // language pages never redirect
expect(redirectTarget('/', '', ['zh-TW'], null)).toBeNull();
```
and that `REDIRECT_SCRIPT` evaluated with stubbed `location`/`navigator`/`localStorage` calls `location.replace` with the same target.
- [ ] **Step 2: Run** — FAIL.
- [ ] **Step 3: Implement**; root head contains `REDIRECT_SCRIPT` before any stylesheet; language pages don't.
- [ ] **Step 4: Run** tests, then `npm run build && ls build/ru/index.html build/ja/index.html build/index.html` — Expected: 13 `index.html` files; `grep -c hreflang build/ru/index.html` = 14.
- [ ] **Step 5: Commit** `feat(i18n): a page per language, browser-language redirect on the root`

### Task 5: Language switcher, remembered choice, share links at the root

**Files:**
- Create: `src/lib/ui/LanguageSwitcher.svelte`, `src/lib/i18n/switch.ts`
- Modify: `src/routes/[[lang=lang]]/+page.svelte` (header), `src/lib/result/ResultPanel.svelte` (share URL uses `location.origin + '/'`), `src/lib/analytics.ts` (`lang` on every event)
- Test: `src/lib/i18n/switch.test.ts`, extend `src/lib/analytics.test.ts` if present

**Interfaces:**
- Produces: `function switchHref(target: Locale, hash: string): string` (`en` → `/` + hash, others `/<code>/` + hash); `STORAGE_KEY = 'natal-lang'`; `track()` adds `{ lang: i18n.locale }`.

- [ ] **Step 1: Failing tests:** `switchHref('ru', '#x') === '/ru/#x'`, `switchHref('en', '#x') === '/#x'`; share URL built on `/ru/` has no `/ru/` in it.
- [ ] **Step 2–4:** implement (native `<select>` styled like the theme toggle, labels `LOCALE_INFO[l].native`, 44 px on touch); choosing writes `localStorage[STORAGE_KEY]` in try/catch and navigates with `location.assign(switchHref(...))`; run tests.
- [ ] **Step 5: Browser check:** open a chart link on `/ru/`, switch to `de` → same chart in German.
- [ ] **Step 6: Commit** `feat(i18n): language switcher; share links stay language-neutral`

### Task 6: Locale date order and echo

**Files:**
- Modify: `src/lib/time/dates.ts`, `src/lib/form/DateField.svelte`, `src/lib/time/dates.test.ts`

**Interfaces:**
- Produces: `maskDateInput(raw, order: 'dmy' | 'ymd', deleting?)`, `parseDateText(text, today, order)`, `formatDateText(iso, order)`, `dateEcho(iso, intlLocale): string`; placeholder from `m.form.datePlaceholder` ("DD.MM.YYYY" / "YYYY.MM.DD" localized letters allowed, e.g. "ДД.ММ.ГГГГ").

- [ ] **Step 1: Failing tests:** `maskDateInput('19900310','ymd') === '1990.03.10'`, `parseDateText('1990.3.10', today, 'ymd') === '1990-03-10'`, `formatDateText('1990-03-10','ymd') === '1990.03.10'`, existing `dmy` tests unchanged with `'dmy'` added, `dateEcho('1990-03-10','ja')` contains `1990年3月10日`, `dateEcho('1990-03-10','ru')` contains `марта`.
- [ ] **Step 2–4:** implement; two-digit years only in `dmy`.
- [ ] **Step 5: Commit** `feat(i18n): date field follows the language's date order`

### Task 7: Fonts

**Files:**
- Modify: `package.json` (one `@fontsource/*` sans with Cyrillic, OFL), `src/app.css`, `src/lib/export/chartImage.ts` (font stacks)

- [ ] **Step 1:** add the Cyrillic sans after Instrument Sans in every `font-family` that uses Instrument Sans, restricted with the package's cyrillic subset CSS; add CJK system fallbacks (`'PingFang SC','Hiragino Sans','Noto Sans CJK SC','Microsoft YaHei','Meiryo',sans-serif`) at the end of sans and serif stacks.
- [ ] **Step 2: Browser check** on `/ru/`, `/uk/`, `/tr/`, `/ro/`, `/ja/`, `/zh/`: `document.fonts.check('16px "<chosen font>"', 'Привет')` true; no tofu boxes in screenshots of form, result and JPG export.
- [ ] **Step 3: Commit** `feat(i18n): fonts for Cyrillic and CJK`

### Task 8: Chinese and Japanese city packs

**Files:**
- Modify: `scripts/build-places.mjs` (emit `static/data/places-cjk/<key>.json`), `src/lib/places/search.ts`, `src/lib/places/normalize.ts`, `src/lib/places/fixture.json`
- Test: `src/lib/places/search.test.ts`, `src/lib/places/normalize.test.ts`

**Interfaces:**
- Produces: `hasCjk(q: string): boolean` (Han, Hiragana, Katakana); `cjkShardKey(q): string` = `'c' + (firstCodePoint % 64).toString(16).padStart(2,'0')`; `loadPlaces(query, fetchFn)` additionally loads and merges the CJK shard when `hasCjk(query)`. CJK pack rows use the normal `PlaceTuple` with the Latin `name` (so share-link slugs stay Latin) and zh/ja names in `alt`.

- [ ] **Step 1: Failing tests** (fixture gets Tokyo with alt `['東京','东京','とうきょう']`, Beijing with `['北京']`, Diyarbakır):
  - `searchPlaces(idx,'東京')[0].name === 'Tokyo'`, same for `'东京'`, `'東京 Japan'`;
  - `normalize('Diyarbakır') === 'diyarbakir'`, `normalize('İzmir') === 'izmir'`;
  - `loadPlaces('東京', fakeFetch)` requests `/data/places-cjk/<key>.json` and `loadPlaces('Tokyo', fakeFetch)` does not.
- [ ] **Step 2–4:** implement; build script includes alternate names with `isolanguage` `zh`, `zh-CN`, `ja` for all cities in `cities1000`; run `npm run build:places`, `node scripts/check-places-size.mjs` — report the pack size in the commit message.
- [ ] **Step 5: Commit** `feat(places): find cities by Chinese and Japanese names`

### Task 9: Country names in the visitor's language

**Files:**
- Modify: `src/lib/form/PlaceSearch.svelte`, `src/routes/[[lang=lang]]/+page.svelte` (`resolveSharedPlace` label)
- Test: `src/lib/places/countryName.test.ts`

**Interfaces:**
- Produces: `countryName(code: string, intlLocale: string, fallback: string): string` via `Intl.DisplayNames(…,{type:'region'})`.

- [ ] Tests: `countryName('UA','ru','Ukraine') === 'Украина'`, `countryName('UA','ja','Ukraine') === 'ウクライナ'`, unknown code → fallback. Implement, run, commit `feat(i18n): country names in the visitor's language`.

### Task 10: Translations — Cyrillic and Central/Eastern European (ru, uk, pl, ro, tr)

**Files:**
- Create: `src/lib/i18n/messages/{ru,uk,pl,ro,tr}.ts`, `src/lib/content/texts/{ru,uk,pl,ro,tr}.json`
- Modify: `READY` list in `completeness.test.ts`

- [ ] Translate from `en` following Global Constraints tone and the spec's section 6 (calm, no fatal or medical predictions); keep placeholders and function signatures; add to `READY`; `npx vitest run src/lib/i18n` PASS; commit per language: `feat(i18n): <language> translation`.

### Task 11: Translations — Western European (it, es, pt, fr, de) and length check

Same as Task 10 for `it, es, pt, fr, de`, plus:
- [ ] **Length test** in `completeness.test.ts`: for keys under `m.buttons` and `m.headings`, every locale's string length ≤ 1.6 × English length, or the key is listed in that locale's `checkedOnPhone` array after Task 12 verified it.
- [ ] Commit per language.

### Task 12: Translations — zh, ja; full browser pass

- [ ] Translate `zh` (Simplified) and `ja`; add to `READY`; tests pass; commit per language.
- [ ] **Browser pass** for all 13 locales at 375 px and desktop: form, date echo, city search (`東京` on `/ja/`, `北京` on `/zh/`, `Київ` on `/uk/`), cast, result, Download (open the JPG), Share panel, table tooltips, Deep reading modal; root redirect with `navigator.languages` emulated (`ru`, `zh-TW`), stored choice, chart link opened on another language.
- [ ] Fix overflows found; record checked keys in `checkedOnPhone`; commit `fix(i18n): layout fixes from the language pass`.
- [ ] Open the PR into `main` with the per-language checklist.

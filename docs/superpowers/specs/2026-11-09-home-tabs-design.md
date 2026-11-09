# Home tabs: Natal chart and Compatibility

Status: design, 2026-11-09. Decisions the owner took are marked "owner"; everything marked "my call" is mine, with the reason, and can be overruled.

## Why

Today Compatibility is reached only from a finished chart: cast your own chart, then press "Compatibility: add a second person". The owner finds that daunting: someone who came to check a pair has to understand first that they must cast one chart. The home screen should offer both from the start.

This is the last feature before launch (owner: "after that we're done with polishing and the feature set"), so it should reuse what exists and stay small.

## Goals

1. **Two tabs on the home screen** (owner): "Natal chart" and "Compatibility", as a segmented switch at the top of the form card, above the heading. Mockups: phone and desktop were shown in the conversation; layout below.
2. **Compatibility asks for two people in two steps** (owner picked layout 3 of the mockups):
   - Step 1: the first person's form, the same as today's home form including the settings block, with the button "Next: second person".
   - Step 2: the first person folds into one line (sign chip, date, time, place, and an "Edit" link); under it the second person's form, which is today's second form (no settings block, the quiet "Same settings as the first chart: …" line); the button "Show compatibility" opens today's pair view.
3. **Sun-sign headings instead of "Person 1 / Person 2"** (owner, instead of a gender selector): each person's form carries a chip that reads "First person" / "Second person" until a date is typed, then the Sun sign with its glyph ("♊ Gemini"). The chips use the pair colours (`--chip-a`, `--chip-b`) as the pair view does.
4. **What was typed carries over between tabs** (owner): the Natal chart form and the Compatibility first person are the same data. Fill the Natal chart form, switch to Compatibility, and the first person is already filled in (and the other way round).
5. **All 13 languages** for every new string.

## Non-goals

- A gender selector (owner agreed to drop it: changes nothing in the calculation, adds a choice before the button, does not fit same-sex pairs, non-binary people or the Friendship topic, and needs he/she variants in 13 languages).
- Names of the people (owner's 2026-11-07 decision stands: people are named by Sun sign).
- A separate `/compatibility` page with its own title and description for search engines. Worth considering after launch; not now.
- Any change to the pair view itself, the single result, sharing, pictures or the AI texts.
- Remembering the last tab between visits.

## How it behaves

### Layout

- **Phone:** unchanged order: wheel, then the form card. The switch is the first thing in the card. Each tab is at least 44 px tall (owner cares about touch targets and spacing; see the memory note on spacing).
- **Desktop:** unchanged: wheel on the left, form card on the right; the switch at the top of the card.
- The switch looks like the existing pair pills in `src/lib/table/PairTabs.svelte` (rounded, gold outline on the selected one) and behaves as a real tab list: `role="tablist"`, `role="tab"`, `aria-selected`, arrow keys move between tabs.
- **Natal chart tab:** today's heading, lede and form, unchanged.
- **Compatibility tab:** its own heading and lede (draft in English: "Two skies, *side by side.*" and "Both charts and the aspects between them, calculated in your browser."; the italic gold part works like today's `hero.titleAccent`).
- The wheel stays empty (today's idle wheel) through both steps; it draws nothing until "Show compatibility", then the pair view shows finished wheels as today.

### The steps

- **Step 1** validates exactly like today's home form (same blockers). "Next: second person" moves to step 2 only when the form is complete; otherwise the usual blocker message shows.
- **Step 2:**
  - The folded first person reads like "♊ Gemini · 03.06.1992 · 07:40 · Lisbon" (unknown time: the existing "time unknown" wording instead of the time). "Edit" goes back to step 1 with everything kept, the second person included.
  - The second form validates like today's second form (its own blockers, "Enter their date of birth." and so on).
  - "Show compatibility" casts both charts and opens the pair view, exactly as a pair opened through today's route (same view, same address in the URL, same analytics `pair_cast`).
  - No Cancel button in this route; "Edit" and the tabs are the way back. (Today's second form, reached from a finished chart, keeps its Cancel.)
- On phones, moving between steps scrolls the card's top into view under the header (as `scrollToPanel` does today).

### Sun-sign chips

- The sign comes from the typed date. While time or place are missing, the builder may use an approximation (for example the date at local noon); once date, time and place are complete, it must equal the Sun sign of the chart that will be cast. On a cusp day the chip may change as the time and place are filled in; that is fine.
- When both people share a sign, the chips read "Gemini 1" and "Gemini 2", the same as `pairLabels` in `src/lib/content/pair.ts` (reuse its logic so the form and the pair view never disagree).
- With no date yet: "First person" / "Second person" (the second already exists as `pair.secondTitle`).

### Shared data between the tabs

- One first-person form value serves both the Natal chart tab and Compatibility step 1. Switching tabs never clears anything.
- The second person's values live only in page memory, as today; they survive tab switches and "Edit", and are gone on reload.
- Switching from Compatibility step 2 to Natal chart shows the first person's form; switching back returns to step 2 with the second person kept. (my call: nobody should lose typing by peeking at the other tab.)
- The language switch already carries the home form over (`src/lib/form/draft.ts`). It should also carry the open tab, the step and the second person, so a visitor who changes language mid-way does not start over. (my call)

### Settled after the builder check (all my calls)

- **The tab's second person is its own value.** It is kept in page memory, apart from today's `formB`, so the resets in `leavePair()` and `startPair()` never touch it. It lasts until reload. After any result, the Compatibility tab reopens on step 1 with both people as they were typed. Today's "add a second person" route keeps working exactly as now: its form starts blank and does not read the tab's second person. Reason: the old route stays unchanged, and nobody loses typing in the new one.
- **Chips appear in the Compatibility tab only.** Step 1 shows the first person's chip. Step 2 shows the second person's chip in place of the "Second person" heading, and drops the `pair.secondLocal` note because the tab's lede already says it. The Natal chart tab has no chip. Today's second form from a finished chart keeps its heading and note. Reason: the Natal chart tab and the old route stay unchanged.
- **No `cast` event for the first person** when "Show compatibility" is pressed in the tab; `pair_cast` covers it. This needs a quiet cast path for the first chart: no wheel animation, and not marked as a shared chart. Do not reuse the `instant` flag, which also sets "shared". Reason: `cast` keeps meaning "someone cast their own chart".
- **Browser Back:** tabs and steps replace the address (`replaceState`), as the rest of the page does today. No history entries are added. Reason: it matches how the site behaves now, and it avoids `popstate` handling just before launch.

### Address and entry points

- **A direct link to the Compatibility tab**, so a post can send people straight there (my call; useful for the promotion plan). Proposed: `/#compatibility` (and `/ru/#compatibility` and so on). Unknown hashes are ignored today, so this needs only a check in `openShared` and a guarantee that `parsePair`, `parseShort` and `decodeShare` never read it as a chart. The builder may pick another form if this clashes with something.
- While the Compatibility tab is open on the home screen, the address shows that hash; on the Natal chart tab, no hash (as today).
- After any result (single chart or pair) the tabs are not shown: the panel holds the result as today. "Edit" on a single chart and "New chart" go back to the Natal chart tab (my call: they are about one chart).
- **Today's route stays:** "Compatibility: add a second person" under a finished chart still opens today's second form, with Cancel.
- "Back to one chart" and "Change second person" in the pair view work as today.

### Analytics

Event names only, never anything about the people (see the README's privacy rules):

- `tab_switch` with `{ tab: 'single' | 'pair', via: 'click' | 'link' }`.
- `pair_start` with `place: 'tab'` when step 2 opens (today it has `top` / `bottom`).
- `pair_cast` unchanged.

## New strings

In `src/lib/i18n/messages/<lang>.ts`, all 13 languages; natural phrasing, not word for word (de "du", fr "vous", tr "sen", as the rest of the site):

- tab names: "Natal chart", "Compatibility"; a label for the tab list (screen readers)
- Compatibility heading in three parts (before, accent, after) and its lede
- "Next: second person"
- "First person"
- "Edit" (check whether an existing string can be reused)

The existing completeness test must cover them.

## Tests

- Pure logic gets unit tests: the tab and step transitions (in the style of `src/lib/share/pairState.ts`), the chip label from a partly filled form, and the `#compatibility` hash never decoding as a chart.
- `npm run check` and the full test suite pass.
- Checked by hand at 375 px and 1440 px, light and dark theme, in English and Russian: both tabs, both steps, Edit, tab switching with data kept, the direct link, the language switch mid-way, and the old "add a second person" route.

## Left to the builder

- Component structure (a new tabs component, how `BirthForm` shows the chip and the step button, whether step 2 reuses the existing `view === 'second'` path).
- Exact spacing and animation between steps (keep it calm; no replaying wheel animations).
- The approximation used for the chip before time and place are known.

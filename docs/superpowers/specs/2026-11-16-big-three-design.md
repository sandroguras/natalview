# Big three calculator: design

Date: 2026-11-16. Branch `feat/big-three`. Mockup: `mockups/big-three.html`, variant A (Columns), approved by the owner on
2026-11-14 and confirmed unchanged on 2026-11-16 ("go ahead").

## Why

Step 2 of the search plan approved on 2026-11-14 (`docs/superpowers/specs/2026-11-14-seo-foundation-design.md`): grow
NatalView through calculator pages that people search for. "Big three" (Sun, Moon, rising) is a common search, and
showing it in both zodiacs is NatalView's own angle: it is the one thing a visitor can't get from a plain sign
calculator, and it leads straight into the two full charts the site already has (home and `/vedic/`).

Success: a fast, simple page that answers "what is my big three" in seconds, makes the Western / Vedic difference
obvious, and sends people on to the full natal or Vedic chart.

## Goals

- A page at `/big-three/` in all 13 languages (`/ru/big-three/` …), English slug everywhere, prerendered, in the sitemap
  with hreflang like the other pages.
- Birth form → Sun, Moon and rising in the Western (tropical) and Vedic (sidereal, Lahiri) zodiacs, side by side as in
  variant A, with a one-line verdict ("Two of your three move.") and a sentence that names what moved.
- The double zodiac wheel on the left, as in the mockup: Western band outside, Vedic band inside, turned 24° back, the
  three points as lines through both bands, the 24° gap marked.
- Below: an explainer with three facts and "Questions people ask" (the existing `LearnSection`, with FAQPage markup).
- Actions as in the mockup: Share my big three, Full natal chart, Vedic chart, Try another birth.
- Unknown birth time handled as in the mockup's "No time" state.

## Non-goals

- No reading (AI) on this page, no table, no houses, no other planets. The full charts are one tap away.
- No share picture in this version (see Share below).
- No per-combination pages (`/big-three/leo-cancer-scorpio`): placement pages come later in the search plan.
- No Natal / Match / Vedic pill switch on this page (the mockup has none).

## Anti-goals

- Not a copy of the Vedic page's texts: the explainer and questions must be this page's own, or search engines see two
  pages saying the same thing.
- No long dashes (— –) in any text, any language.
- Nothing about scores or percentages of compatibility; nothing about later private plans.
- Must not slow the rest of the site: the page's code loads only on this page.

## Approaches considered

1. **Own route and components, reusing the site's parts (chosen).** `src/routes/[[lang=lang]]/big-three/` with the
   existing `BirthForm`, `castForm`, ephemeris, place search, `LearnSection`, header and footer; new pieces are the
   comparison logic, the double wheel and the result block. One page, its own address, small code.
2. A mode of the home page (a fourth pill or a setting). Rejected: search needs its own address and its own texts, and
   the owner kept the switch at three pills.
3. Server-rendered result pages per combination. Rejected for now: thin pages; the placement pages in the search plan are
   the better way to rank for sign meanings.

## Design (decided)

From the mockup, variant A:

- **Layout:** two columns on computers (wheel left, panel right), as on home and Vedic; on phones the panel comes first,
  the wheel under it. Same header (logo links home, as on the Vedic page), sky background, footer.
- **Form state:** eyebrow "Big three calculator", h1 "Your big three, *in both skies.*", a sub line, the usual birth form
  (date, time, I don't know the birth time, place), button "Show my big three", fine print "Calculated in your browser.
  Nothing is stored." The wheel shows both zodiacs with no points, caption explaining outside/inside.
- **Result state:** eyebrow with the birth (date · time · place), verdict, one sentence, column heads Western / Vedic,
  three rows Sun / Moon / Rising: Western sign with glyph and degree, → if it moves or = if it stays (centred exactly
  between the two sign columns), Vedic sign with glyph and degree. Moved rows stand out, rows that stay are quieter.
- **No time:** Rising row reads "Needs the birth time"; the verdict speaks of the Sun and Moon only; the sentence ends
  "Add your birth time to see your rising sign."
- **Verdicts:** none / one / two / all three move (and the two-point forms without a time), as in the mockup's script.

## My calls (for the owner to check)

1. **Own explainer and questions.** Explainer: "What your *big three* are": Sun (the core of you), Moon (your inner and
   emotional life), rising (how you meet the world), then why the Vedic signs can differ (one short paragraph pointing to
   24°). Facts: `3` points that describe you most; `~2 h` the rising sign changes; `~2½ days` the Moon spends in a sign.
   Questions: What is the big three? · Why are my Vedic signs different? · Which zodiac should I go by? · Do I need my
   birth time? · Is anything stored? Wording kept different from the Vedic page's.
2. **Share = the link, no picture yet.** "Share my big three" opens the phone's share sheet with the page link
   (`/big-three/#<chart>`), and copies it where there is no share sheet, with a short "Link copied" note. A picture card
   for posting can come later.
3. **Links open the result.** `/big-three/#<chart>` (the site's short chart link) opens straight on the result, as the
   home and Vedic pages do with theirs.
4. **Full natal chart / Vedic chart** open the same birth on those pages through their chart links, marked as the
   visitor's own chart (as the Vedic page does when crossing), so they build as theirs, not as "shared". Someone else's
   chart opened from a link stays shared.
5. **A sign that depends on the time (no birth time given).** The Sun or Moon can change sign during the birth day, in
   either zodiac (each checked on its own over the local day, as the Vedic page does). Then that column shows both
   ("Pisces *or* Aries"), the row shows `≈` instead of `→` / `=`, and it counts as neither moved nor staying: the verdict
   counts only the points that are certain, and the sentence adds "Your Moon depends on the birth time." Nothing is
   stated from the noon position alone. Its wheel line is drawn dashed at noon.
6. **Someone else's big three (opened from a shared link).** As on the Vedic page: the eyebrow reads "A big three
   someone shared" with the birth line, the verdict and sentence use neutral wording ("Two of the three move.", "In the
   Vedic chart the Sun and Moon sit one sign earlier."), Share stays (passing the link on is fine), and "Try another
   birth" becomes "Make your own". The two full-chart buttons open it as shared.
7. **Wheel motion.** On page load the wheel is drawn and still: both bands, the inner one already 24° back, the gap
   marked, the rising-less orientation of the form state (Aries on the left). When a result appears the whole wheel turns
   so the rising sign sits on the left (as the home wheel turns into place; without a time it stays as it is), then the
   three point lines draw in one after another and their signs light up; about 1.4 s, none with reduced motion. A link
   or a second view of the same birth shows it finished. The owner judges motion closely: it gets checked in a browser
   before the preview goes to the owner.
8. **How people reach it:** a "Big three" link in the footer of every page (and the sitemap). Other links in later.
9. **Analytics:** one event when a big three is shown (`big_three`), with how many points moved (certain ones only); no birth data.

## Constraints

- SvelteKit 2, Svelte 5 runes, prerendered pages, everything calculated in the browser (Swiss Ephemeris wasm).
- Sidereal positions: Lahiri ayanamsa, as on the Vedic page (`sidereal-lahiri`). Rising is the Ascendant in each zodiac.
- Messages live in `src/lib/i18n/messages/<lang>.ts`; the completeness and no-long-dashes tests must pass. Russian and
  the other languages written naturally, informal "you" as elsewhere on the site.
- Page addresses go through `SITE_PAGES` / `pagePath`; head, sitemap, language switch and redirects must know the page.
- Touch targets 44 px, spacing as on the other pages; light and dark themes; phone and desktop.

## Left to the builder

- Component split (e.g. `src/lib/bigthree/` with `bigThree.ts` for the comparison, `DoubleZodiac.svelte`,
  `BigThreeResult.svelte`), state handling, the exact wheel geometry (take the mockup's), tests for the comparison logic,
  head and sitemap.

# Search foundation (phase 1)

2026-11-14. Branch `feat/seo-foundation`.

## Why

After comparing NatalView with Astronova (about ten search landing pages, each with a form and a FAQ), the owner
approved a site tree that grows NatalView by calculator pages (Big three first) and placement-meaning pages, in all 13
languages. Phase 1 lays the ground every later page stands on, and helps the pages that exist today.

## Goals

- Search engines find every page in every language: a sitemap and a robots file.
- Compatibility gets its own address, so it can be found by search (a `#compatibility` fragment cannot).
- Each chart page answers the questions people search for, as visible text, with FAQ markup.

## Non-goals

- New calculators or meaning pages (later phases).
- Google Search Console: the owner verifies the domain (a DNS record at Cloudflare) and submits the sitemap.

## Already there

Every page already has `canonical`, `hreflang` for all 13 languages plus `x-default` (`src/lib/i18n/head.ts`), and
Open Graph tags.

## Design

1. **`/sitemap.xml`**: prerendered route listing home, compatibility and Vedic in 13 languages, each with its
   language alternates (`xhtml:link`) and `x-default`. No `lastmod` (a made-up date is worse than none). The bot's
   legal pages, `/api/` and `/dev/` are left out. **`/robots.txt`** (static): allow all, disallow `/api/` and
   `/dev/`, point at the sitemap.
2. **`/compatibility/`** (and `/ru/compatibility/` …): a prerendered route that is the home page opened on the Match
   tab, built that way on the server (no blank form card while the tab switches). Own title and description in 13
   languages; `SitePage` gains `compatibility`, so canonical, hreflang, the language switcher and the sitemap follow.
   Switching tabs changes the address between `/` and `/compatibility/` without a history entry, as the hash does
   today. Old `/#compatibility` links keep working and end on `/compatibility/`. The Match pill on the Vedic page
   links to `/compatibility/`. Shared pair links keep their fragment and open on either address.
3. **FAQ**: a "Questions people ask" block at the bottom of the home page (natal questions), the compatibility page
   (pair questions) and the Vedic page (Vedic questions), above the footer: four questions each, as open/close rows,
   in 13 languages. The same texts go into `FAQPage` JSON-LD. Google shows FAQ rich results only for government and
   health sites since 2023, so the gain is the visible text (searches phrased as questions, AI answer engines), not
   a special look in results.

## Calls made by Claude (for the owner to check on the preview)

- English slugs in every language (`/ru/compatibility/`), like `/ru/vedic/`.
- FAQ answers state only what the README's privacy rules and the code say (browser calculation, nothing stored,
  Swiss Ephemeris, Lahiri and whole-sign houses on the Vedic page, Chandra lagna without a birth time).
- FAQ layout follows the Big three mockup's "Questions people ask" column: heading on the left on computers, rows
  with a gold +, 44px+ rows, one column on phones.
- Translations written by Claude, not native-checked.

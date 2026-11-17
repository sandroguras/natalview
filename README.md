# NatalView

A free natal chart site: enter a birth date, time and place, get an accurate chart in seconds, then compare it with someone else's. Signed in, get a reading written right on the page (a short one on the free account, every full one on the monthly plan) or download the chart for your own AI.

Live at https://natalview.com, in 13 languages.

## Principles

- **Free chart, no signup. Sign in to keep it; full readings with the monthly plan.** A free account keeps your charts on every device and writes short readings. No ads.
- **Private.** The chart is calculated in the browser: a chart you only look at never leaves it. An account is optional. It keeps the email address, the sign-in sessions and the charts saved to My people, which are encrypted (AES-256-GCM) before they're stored; "Delete account" removes it all at once. A reading sends only the computed chart (planet positions, houses, aspects), never a name or birth data, and the reading isn't stored. A Vedic reading also sends the rulers of the current period and the rounded time left in it, never a date. The privacy page (`/privacy/`) and the terms page (`/terms/`) say the same to visitors. Billing keeps only the Stripe customer id, the plan's status and end date, and the day's reading count (two days); card details go to Stripe and Link, never to the site.
- **Accurate.** Swiss Ephemeris, checked in the tests against NASA JPL Horizons, Astronomy Engine and Astro.com charts. AI chats often guess a Moon or Ascendant; here the AI only ever writes from exact positions.
- **Open source.** AGPL-3.0, as Swiss Ephemeris requires.

## What the site does

**The chart**
- Astrolabe-style wheel that builds itself in a short animation, light and dark theme.
- Full data table: planets, Node, Lilith, Chiron, Fortune, Vertex, ASC and MC, houses, retrograde marks, aspects with orbs (applying or separating), elements and modes. Tap a planet for what its sign and house mean, or an aspect for what the two planets mean together.
- Settings: tropical or sidereal (Lahiri) zodiac, seven house systems, mean or true node.
- Unknown birth time: the chart is still cast, without houses and Ascendant.
- Births from 1800 to 2399, with historical time zones, daylight-saving gaps and overlaps.
- Places from GeoNames (towns of 1,000+ people, with former names), or coordinates by hand.

**Your sky (transits)**
- "With today's sky" under the wheel adds the planets of a chosen day as a gold outer ring. The plain birth chart stays the default, and pictures and links always show it.
- A date slider (one day at a time, Play, Today) moves the sky from a year back to two years ahead.
- "Your sky" lists the strongest slow transits of that day (Jupiter to Pluto on your Sun to Saturn, Ascendant and Midheaven) with when they start, peak and end, plus where the Moon is; a timeline shows the next 12 months. Tap one to see it drawn on the wheel.
- A reading of your sky on the chosen day. It sends the chart and that day's planets and transits, never a date.
- Sidereal charts compare sidereal with sidereal. Without a birth time the Moon, the angles and houses are left out.

**The Vedic chart**
- A Jyotish chart at `/vedic`: the square chart in North or South Indian style, sidereal (Lahiri) with whole-sign houses, nakshatras and padas, the navamsa (D9), and sign aspects.
- The Vimshottari periods: the period running now and the timeline of all nine, and a Jyotish reading with a focus on personality, love and relationships, or work and purpose.

**Reading**
- "Get my reading" needs an account. It writes a reading on the page with Anthropic's Claude (Haiku), in the page's language, streamed as it's written.
- Pick a focus: personality, love and relationships, work and purpose, or the year ahead.
- The reading isn't saved anywhere: copy it or save it as a `.txt` before leaving the page.
- A free account gets a short reading of a single chart, up to 3 a day. The monthly plan ($4.99 a month) has every full reading, up to 30 a day. A day is the UTC day.

**For your own AI**
- Download "Text for AI": a `.txt` with the full chart and a ready-made prompt for ChatGPT, Claude or any other chat. The prompt follows the page's language; the chart data stays in English.

**My people and the account**
- A free account: sign in with a 6-digit code sent by email, or with Google. No password. "Sign in" sits in the header; "Save to My people" asks for it first.
- "Save to My people" on a chart keeps it in the account with a name and "This is me", encrypted on the server, so it's there on every device where you sign in. Charts an earlier version kept in this browser move into the account when you sign in.
- A People button in the header lists everyone: open a chart, rename, mark yourself, forget one or all. Sign out and Delete account (the account and every saved chart at once) are there too.
- Saved people are one tap away in Match, on the home form and over a chart. A saved person's chart says whose reading it is ("Get Tanya's reading").
- Readings use the saved names: a pair reading says "Taurus (You)" and "Gemini (Tanya)", and a saved person's own chart reads about them by name. The names never go to the AI: it writes ⟦A:Taurus⟧-style marks and the page puts the names in (`src/lib/reading/marks.ts`).
- The privacy page (`/privacy/`, `/ru/privacy/`, `/uk/privacy/`) says what an account keeps, who handles it and how to delete it. The terms of sale (`/terms/`, `/ru/terms/`, `/uk/terms/`) say what the free account and the plan give, the price, cancelling and refunds. Other languages link the English pages.

**Compatibility**
- Add a second person to see both wheels, the aspects between the two charts, a short summary and both people's tables.
- A compatibility reading with its own focus: love and romance, friendship, or working together.
- Its own address, `/compatibility/` (and `/ru/compatibility/` …), so search can find it. Old `/#compatibility` links still open it.

**Sharing**
- A link opens the same chart or pair. Birth data sits after the `#`, so it never reaches the server or analytics.
- Pictures: a tall PNG with the wheel and the table, a 4:5 picture for Instagram, and a tall sheet for a pair. Telegram and WhatsApp get a pair as four pages, since they shrink tall pictures.
- On phones the system share menu opens; on a computer the picture is copied and the network's post page opens.
- Incognito: one tick in the Share and Download menus sends pictures without the link and without the birth date, time and place.

**Languages**

English, Russian, Ukrainian, Polish, Romanian, German, French, Italian, Spanish, Portuguese, Turkish, Chinese and Japanese. Each has its own address (`/ru/`, `/ja/` and so on). The translations have not yet been checked by native speakers.

**Search**

Every page names its other language versions (hreflang). `/sitemap.xml` lists every page in every language, and `/robots.txt` points to it. The home, compatibility and Vedic pages end with "Questions people ask", given to search engines as FAQ markup too.

**Support**
- "Buy me a coffee" at the end of each reading, in the footer and in the Deep reading dialog: [buymeacoffee.com/sandroguras](https://buymeacoffee.com/sandroguras).

**Not yet**
- The "Deep reading, year ahead" button ($3) only measures interest: nothing is charged.

## Privacy rules for this repository

- No real birth data anywhere in the repository, including tests and fixtures.
- Names never go to the AI; saved names are stored encrypted in the account. Reading requests carry only `marks: true`, and the server makes stand-in names from Sun signs.
- Analytics (Vercel Web Analytics) gets event names, settings and the page language only, never an email address. `src/lib/analytics.ts` drops anything that looks like a date, a time or an email address and cuts the `#` part off every URL.

## Develop

Requires Node 24 (see `.tool-versions`).

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # unit tests, including checks against JPL Horizons, Astronomy Engine and Astro.com
npm run check      # type check
npm run build      # Vercel build: prerendered pages plus server functions (readings, accounts)
```

Readings need `ANTHROPIC_API_KEY` in the environment (`.env` locally, project settings on Vercel). Without a key, `npm run dev` plays a canned sample reading instead, so the reading view can still be worked on. `READING_OFF=1` turns readings off and shows "Readings are resting right now".

Accounts need nothing locally: `npm run dev` runs the database in PGlite (in `.cache/pglite`), uses a fixed development secret and prints each sign-in code in the terminal (`[dev mail]`) instead of mailing it. Elsewhere they need these variables (all in `.env.example`); without them the account routes answer 503 and the pages work signed out:

| Variable | What |
|---|---|
| `DATABASE_URL` | Postgres connection string |
| `BETTER_AUTH_SECRET` | Signs sessions and cookies: at least 32 random characters |
| `BETTER_AUTH_URL` | The site's address (`https://natalview.com` in production); left empty, a preview uses its own address |
| `PEOPLE_DATA_KEY` | Encrypts the saved people: base64 of 32 random bytes |
| `RESEND_API_KEY`, `MAIL_FROM` | Mails the sign-in codes (`MAIL_FROM` defaults to `NatalView <hello@natalview.com>`) |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Google sign-in, shown only when both are set |

**Payments**

The monthly plan ($4.99 a month) is sold through Stripe Checkout with Managed Payments: Stripe's Link is the reseller, sends the receipts and handles payment support. Without a Stripe key, `npm run dev` uses an in-memory fake, so nothing is needed locally. Elsewhere set these (in `.env.example`); without them the billing routes answer 503: the plan offer still shows, and tapping "Get the plan" says payments aren't available right now. Without `STRIPE_WEBHOOK_SECRET` only the webhook is off:

| Variable | What |
|---|---|
| `STRIPE_SECRET_KEY` | Stripe secret key (`sk_live_...` or `sk_test_...`) |
| `STRIPE_WEBHOOK_SECRET` | Signing secret of the webhook endpoint (`whsec_...`) |
| `STRIPE_PRICE_ID` | The monthly plan's price (`price_...`) |
| `STRIPE_MANAGED_PAYMENTS` | Checkout uses Managed Payments; set `0` to use Stripe Tax on a normal Checkout instead |

- In the Stripe Dashboard add a webhook endpoint at `/api/billing/webhook` (`https://natalview.com/api/billing/webhook`) with four events: `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated` and `customer.subscription.deleted`.
- Save the customer portal once in the Stripe Dashboard (Settings, Billing, Customer portal); the account's "Manage" button opens it. Set cancellations to take effect at the end of the billing period: the terms promise the plan stays until the end of the month paid for.

- `npm run build:places` rebuilds the city data in `static/data/places/` from GeoNames (downloads about 220 MB into `.cache/`). The result is committed. `npm run check:places` checks its size.
- `scripts/fetch-horizons.mjs` refreshes the JPL Horizons test fixtures in `tests/fixtures/`.
- Reference charts from Astro.com are in `tests/reference/`.

Where things live in `src/lib/`:

| Folder | What |
|---|---|
| `astro/` | Chart calculation on top of Swiss Ephemeris |
| `time/`, `places/` | Time zones and the city search |
| `form/` | Birth data form and settings |
| `wheel/`, `sky/` | The wheel and the background sky |
| `table/` | Chart and pair data tables |
| `result/` | The result page: actions, reading button and view, pair view |
| `reading/` | What a reading sends (computed chart only) and the client that streams it |
| `server/reading/` | The reading route (`src/routes/api/reading/`): prompt, Claude call, checks on the output |
| `account/`, `people/` | Sign-in sheet and session in the browser; My people, synced with the account |
| `server/auth/`, `server/people/` | Sign-in (Better Auth: emailed codes, Google) and the saved people's route (`src/routes/api/people/`) |
| `server/db/`, `server/crypto/` | Postgres through Kysely (PGlite in dev and tests), migrations, and the encryption of saved data |
| `export/`, `share/` | Pictures, text for AI, links and sharing |
| `content/` | Short meanings of placements (`texts/`), houses and aspects (`meanings/`), and the pair summary |
| `i18n/` | Languages: `messages/<lang>.ts`, `content/texts/<lang>.json` and `content/meanings/<lang>.json` |

## Workflow and deploy

- Every change goes on its own branch with a pull request into `main`.
- Deploys are Vercel's own: the `project-webway` project is connected to this repository. Every pushed branch gets a preview link (Vercel posts it on the pull request), and every push to `main` goes live on natalview.com. Nothing to run by hand.
- GitHub Actions only runs the tests and the type check (`.github/workflows/test.yml`), on pull requests and on `main`.
- Vercel deploys a commit only when its author email belongs to the GitHub account linked to the Vercel login (`sandroguras`).

## Docs

- `docs/superpowers/specs/`: designs of each feature (first launch, languages, share pictures, compatibility, home tabs, on-site reading).
- `docs/superpowers/plans/`: the implementation plans that went with them.
- `docs/backlog.md`: noted and postponed items (in Russian).
- `docs/known-timezone-differences.md`: where our time zones differ from Astro.com and why.

## License

[GNU Affero General Public License v3.0](LICENSE).

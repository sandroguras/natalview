# On-site AI reading (single chart and compatibility)

Status: design, 2026-11-09. Written from a planning conversation with the owner. Decisions the owner made are listed under "Owner's decisions" and override anything else here. Everything else marked "my call" is the designer's choice, with the reason, and is open to change.

## Why

Today the "Ask ChatGPT" button (and Perplexity, Gemini) builds a good prompt from the chart and sends the visitor **off the site** to read the answer. Every reading is a visitor leaving. The owner wants people to stay: the reading should be written and shown **on the site itself**, for a single chart and for a pair.

It has to cost as close to nothing as possible. The owner's Claude Max 5x plan includes **$100 of Claude API credit every month** (claimed by linking a Claude Console organization; see "Before building"). That makes Claude Haiku 5.5 on Anthropic's API effectively free at this site's scale, with good writing in all 13 languages, and Anthropic does not train on API data, which matters because the input is a person's birth chart.

Options looked at and set aside: free tiers of other providers via OpenRouter (shared daily cap of ~1,000 requests for the whole site, 20 per minute, the best free model may be trained on visitors' data), DeepSeek direct (cheap, but data goes to servers in China), a small 2-4B model on our own server (slow on a CPU, one reading at a time, weak in most of the 13 languages, and a server costs more than the credit-covered API), a model in the visitor's browser (1-2 GB download, weak on phones and in most languages).

## Goals

1. **A "Get my reading" button** in place of "Ask ChatGPT", for the single chart and for the pair. The reading-focus select as today, **minus "The year ahead"** (owner's decision): single: personality, love, work; pair: love, friendship, work.
2. **The reading appears on the page**, section by section as it is written, in the visitor's language.
3. **One reading per request**, no follow-up chat.
4. **About 800-1,000 words**: 5-6 sections and a short closing summary.
5. **Gender-neutral wording** in every language: the site does not ask for gender.
6. **Costs stay inside the monthly credit**, with hard limits so a traffic spike or abuse cannot run up a bill.
7. **All 13 languages** for every new visible string (en, ru, uk, pl, ro, it, es, pt, fr, de, tr, zh, ja).

## Non-goals (now)

- Follow-up questions or any chat.
- Images in the reading (AI-generated or found on the web). The site's own glyphs are used instead.
- Any other AI provider, a fallback provider, or a self-hosted model.
- The ChatGPT / Perplexity / Gemini hand-off. **Removed completely** (owner's decision); if a backup is ever wanted, the owner will add it separately.
- Accounts, saved reading history, payment.
- Changing the paid "Deep reading" button or the Download .txt export (the .txt keeps its current prompt + chart text).
- Asking for gender.
- **"The year ahead" as a free reading** (owner's decision). It would need today's planet movements (transits), which the reading does not get, and it would compete with the paid "Deep reading, year ahead" button that measures interest. The topic leaves the reading's select; the `year` topic stays in the code only if the Download .txt still uses it (builder's call).
- A separate private service. The endpoint and the AI instructions live in this repo and go public with it under AGPL (owner's decision).

## How it behaves

**Before tapping.** Where the AI block is today (the result panel, and again under the chart data so nobody scrolls back up), the visitor sees:
- the reading-focus select, unchanged;
- one full-width primary button **"Get my reading"** (pair: **"Get our compatibility reading"**), with the sub-line naming the topic, as today;
- one quiet line under it: what is sent and to whom (see "Privacy").

The "or Perplexity · Gemini · Copy text" line and the "text copied, paste it" notes are gone.

**Where the reading shows: a reading view over the page** (owner's decision, picked from mockups of three options). Either button (top panel or under the chart data) opens the same view; the chart page underneath does not change at all.
- **Desktop**: a centered column about a book page wide, with the chart page dimmed behind it. A top bar with "Your reading · <topic>" and a close button (×).
- **Phone**: a full-screen sheet with the same top bar.
- **Closing**: ×, Escape, a click on the dimmed area (desktop), or the browser's / phone's **Back** gesture. Back must close the view, not leave the site (it would lose the reading): opening the view adds one history entry, closing it removes it. Closing returns to the chart exactly where the visitor was (same scroll position, focus back on the button that opened it).
- **Reopening**: the button reopens the view with the reading already written, while the page stays open. The button's label says so once a reading exists for the current topic (e.g. "Open my reading"; exact wording for the builder).
- **Writing continues** if the view is closed mid-way; reopening shows how far it got.
- Accessible as a dialog: focus moves into it and stays there while open; the page behind does not scroll.

**While writing.** The view opens at once with the top notice and a quiet "Writing your reading…" state; the button that opened it cannot start a second reading meanwhile. Sections appear one after another as each is complete (not word by word: a section is shown once its text has fully arrived, so layout does not jump mid-sentence; my call). The first section should appear within a few seconds; the whole reading takes roughly 15-40 seconds (estimate, to be measured).

**The reading itself**, top to bottom:
0. **A short notice at the top** (owner's decision): "We don't keep your reading. If you leave or refresh this page, it's gone, so save it before you go." The same reminder sits again right above the two save buttons at the end.
1. **5-6 sections.** Each has:
   - a plain-language heading ("Strong outside, sensitive inside");
   - a small **basis line** naming what the section is built on, drawn with the site's own glyphs from the **chart's own data**, e.g. ☉ □ ☽ · orb 3°20′ or ☉ in ♉ 26°07′ · house 10 (see "Basis line" below);
   - 2-4 short paragraphs addressed to "you" (pair: to "you two", with A and B named by the existing A / B chips);
   - optionally a short **"Strengths / Watch out for"** pair of lists, where it fits (at most once or twice per reading; my call).
2. **A closing summary**, one paragraph.
3. **One quiet line**: a chart is a symbolic language for reflection, not fate.
4. **Two ways to keep it** (owner's decision): **"Copy text"** copies the reading as plain text, and **"Save as .txt"** downloads the same text as a plain-text file (headings, basis in words, paragraphs, summary), named like the existing exports (e.g. `natal-reading-<topic>.txt`; builder's call, with no birth data in the name).
5. **Other topics as buttons**: e.g. after a personality reading, "Love & relationships" and "Work & purpose". Tapping one sets the select to that topic and starts that reading in the same view, scrolled to its top.

**Switching topic** (in the view, or with the select on the page) writes the new topic's reading in the same view, replacing the shown one. Readings already written in this page visit stay in the page's memory only, so going back to a topic is instant; a refresh or leaving the page loses them all. Nothing is stored anywhere (owner's decision; see "Nothing is kept").

**Changing the chart** (Edit details, a new cast, the pair's second person, "Back to one chart") clears the shown reading.

**Messages instead of a reading** (no outside links in any of them):
- *Too many readings*: "You've had a lot of readings for now. Please come back later."
- *Unavailable* (the month's spending limit is reached, readings are switched off, or the AI service is down): "Readings are resting right now. Please try again later."
- *Something went wrong* mid-way: the sections already shown stay, plus "The reading stopped early. Try again" with a retry button.

## The reading's content

**Length**: about 800-1,000 words (owner's decision), 5-6 sections + summary. In word-heavy languages the AI aims for the same reading time, not the same word count (my call).

**Gender-neutral** (owner's decision). The instructions tell the model, per language, to avoid gendered forms for the reader and for any partner: address the reader in ways that need no gender ("тебе важно…", "для тебя…" instead of "ты сильный/сильная"), describe partners as "a person", "someone" or "a partner", never assume the gender of either person. Languages that need this most: ru, uk, pl, ro, it, es, pt, fr, de. The builder writes and tests one short note per gendered language (see "Testing").

**Tone and rules**, carried over from today's prompt (`ai.guidelines`, `aiPair.guidelines` in `src/lib/i18n/messages/en.ts`): warm, plain language for someone with no astrology background; self-reflection, not fate; no medical, legal or financial advice; no predictions of death, illness or disaster; pair readings give strengths and frictions and how to work with them, and never call a relationship doomed or destined; with an unknown birth time, no houses, Ascendant or MC (and for the pair, that person's Moon is approximate). The old "end by inviting follow-up questions" is dropped.

**Basis line** (my call). The model does **not** write degrees or orbs. It returns structured references (a planet, or an aspect between two bodies), and the page looks the numbers up in the chart it already has and draws them with the existing glyphs. That way a degree on screen can never be invented. A reference that is not in the chart is silently dropped.

## How it is built

**Prompt in English, answer in the visitor's language** (my call). Today the prompt is translated into 13 languages because the visitor pastes it into their own chat. Now nobody sees it: one English instruction set on the server, plus "Write in <language>" and that language's gender-neutral note. Fewer strings to maintain, and models follow English instructions most reliably. The chart data stays in English, as today.

**Model**: Claude Haiku 5.5 (`claude-haiku-5-5`) on Anthropic's API, through the official TypeScript SDK (`@anthropic-ai/sdk`), streaming. Low effort (`output_config.effort: "low"`); the builder may turn thinking off if quality holds, measured on samples (my call: a reading is writing, not reasoning). The response follows a JSON schema (structured output) for: sections (heading, basis references, paragraphs, optional strengths and watch-outs), summary.

**A server function** (my call). Hosting stays on Vercel, same project, same previews; only the build setting changes. Today the site is pure files (`@sveltejs/adapter-static`): Vercel only hands out pages, with nowhere to run code. The API key must stay secret, so it cannot be in the page; one small piece of code has to run on Vercel's side. The design switches to `@sveltejs/adapter-vercel`, which still prerenders every page as static HTML and adds one SvelteKit endpoint, e.g. `src/routes/api/reading/+server.ts`, as a Vercel function. That keeps it in the same project, sharing `$lib` types and the chart text builders. (The alternative, keeping adapter-static and adding a separate `api/` folder, cannot share `$lib` cleanly.) `vercel.json` (`framework: null`, `outputDirectory: build`) will need adjusting; the builder checks that every page is still served as static HTML and that preview deploys work as before.

**What the browser sends**: the chart's computed data **at full precision** (owner's decision), never the birth date, time, place or any name: for each body its longitude, house and retrograde flag; the house cusps; the aspects with their orbs; the settings; whether the birth time is known. For a pair: both charts and the cross-aspects. Plus topic, language, and which page block asked (top or bottom, for analytics). Exact positions could in principle be turned back into the birth moment, so the privacy line does not claim otherwise (see "Privacy"); Anthropic does not train on it and does not keep it beyond its retention rule.

**The server never takes free text** (my call). It checks the payload strictly (known body and aspect ids, longitudes in range, bounded counts, topic and language from the known lists), then builds the prompt itself from that data. Anyone calling the endpoint directly can only get an astrology reading of a chart, never use it as a free general AI.

**Nothing is kept** (owner's decision). No database, no key-value store, no saved readings, no logs of chart data or readings. The server takes the chart, streams the reading back and forgets both. Every tap is a new reading (and a new cost); the in-page memory above is the only reuse.

**Limits, without storing anything** (my call):
- per visitor: **one Vercel Firewall rate-limit rule** on the reading endpoint (e.g. 5 requests per IP per hour; Hobby allows one such rule). Vercel enforces it before our code runs, and we keep nothing. The builder confirms the rule's cost on the owner's plan;
- a **kill switch** environment setting that stops all new readings at once;
- the **spending ceiling lives in the Claude Console**: the organization used only for this site, with a monthly spend limit set in **Settings → Limits** at or under the credit, no other credit, no auto-reload and no card-funded overage. When it is reached, the API refuses and the site shows "unavailable".

**Strings**: the new visible strings (buttons, writing state, the three messages, privacy line, copy confirmation, section labels like "Strengths" / "Watch out for", the closing disclaimer) in all 13 languages. Removed strings: `buttons.askAi`, `buttons.aiOr`, `buttons.copiedAi`, `buttons.aiPaste`, `pair.askAi` and their subs, as they stop being used. `src/lib/export/aiLinks.ts` and its test go. `buildAiText` / `buildPairAiText` stay for the Download .txt.

**Analytics** (Vercel Web Analytics, as today; my call). These are the site's own named events, sent from `src/lib/analytics.ts` and shown in Vercel under Analytics → Events. `ask_ai` and `copy_ai` stop (their buttons are gone; their history stays in Vercel). New events, so the same dashboard shows how the reading is used:
- `reading_request`: topic, place (top or bottom), mode (single or pair);
- `reading_done`: topic, mode;
- `reading_fail`: reason (busy, unavailable, error);
- `reading_save`: how (copy or txt), topic, mode.

Still no birth data in any event (the existing guard in `src/lib/analytics.ts` applies).

## Privacy

The quiet line under the button says, in plain words: your chart (the planet positions, not your name) is sent to Anthropic's Claude to write the reading; it is not used for training, and we don't keep your chart or your reading. The builder checks every existing privacy sentence in all 13 languages (for example "Nothing is stored or sent" on the second-person form) and makes sure none becomes untrue: those that are about the chart calculation stay true, but nothing may suggest the reading is written on the device. Whether the site needs a privacy page for the EU is the owner's call outside this design.

## Cost

Estimates, to be measured on the first real readings:
- one reading: ~2,000 tokens in, ~1,500-2,500 out (Russian and other Cyrillic text use more tokens) → about $0.0015, so **about $1.50 per 1,000 readings**;
- $100 a month ≈ **60,000 readings a month**, ≈ 2,000 a day. With nothing saved, a refresh or a repeat costs a new reading, which is fine at this price;
- Vercel Firewall rate limiting: usage-based, to confirm on the owner's plan.

## Before building (owner's steps)

1. On claude.ai: **Settings → Billing → API credits → Link organization**. Link a **new Console organization made only for this site** (the link cannot be changed later without support). The credit starts after 7 days on the plan.
2. In that organization (platform.claude.com): create an API key; in **Settings → Limits** set a monthly spend limit at or under the credit, and check that no other credit, auto-reload or overage can be charged.
3. Read the supplemental credit terms when accepting them, to make sure using the credit for a public site is allowed.
4. In Vercel: add the API key as an environment variable (production and preview).

## Testing

- Unit tests (vitest, as the project uses): payload checks (bad ids, out-of-range numbers, oversize lists are refused), the prompt built from a chart (single, pair, unknown time), the kill switch, the plain-text form used by "Copy text" and "Save as .txt", basis lookup (a reference not in the chart is dropped), `ANALYTICS_EVENTS` updated.
- Sample readings for a few fixed charts in all 13 languages, checked for: length, structure, no gendered forms in the 9 gendered languages, no invented degrees, unknown-time charts without houses, pair readings naming A and B correctly. **Who checks** (owner's decision): a model-assisted check of all 13 languages, and the owner reads the Russian ones. Launch does not wait for native speakers of the other languages.
- On a real phone (iPhone 17 Pro simulator and desktop, both themes): the writing state, sections appearing, spacing between sections and lists (44 px tap targets on topic buttons, "Copy text" and "Save as .txt"), the three messages, opening and closing the reading view (×, Escape, Back gesture on iPhone and Android, the dimmed area on desktop) without leaving the site or losing the reading.
- On a Vercel preview: every page still prerendered, the endpoint streams, the firewall rule answers "busy" past its limit, and no chart data or reading text appears in Vercel's function logs.

## Owner's decisions

- On-site reading instead of sending visitors away. Claude Haiku 5.5 through Anthropic's API, paid by the Max plan's $100 monthly credit.
- One reading per request, no follow-up chat.
- ChatGPT, Perplexity and Gemini buttons removed completely; any backup is added separately later.
- About half of a long ChatGPT reading: roughly 800-1,000 words.
- Gender-neutral wording; gender is not asked.
- No images from other sites, no AI images.
- "The year ahead" is not offered as a free reading.
- The endpoint and AI instructions live in this public (AGPL) repo, not a private service.
- Language check: model-assisted for all 13, the owner reads Russian; no native-speaker gate.
- Full-precision chart data is sent (no rounding); still no birth date, place or name.
- Nothing is kept: no database, no saved readings. A refresh loses the reading, and the page says so at the top and before the save buttons.
- Keep it simple: a reading is kept only by "Copy text" or "Save as .txt". No email.
- The reading opens in a reading view over the page (full-screen sheet on phones, centered column on desktop), not inside the panel or on a separate page.

# Light chart image and sharing it to Reddit and Instagram

Status: design, agreed with the owner in conversation on 2026-11-06. The last piece before buying the domain.

## Why

On the astrology subreddits (r/AstrologyCharts and others) people post their chart as a picture: they write the post title and their question themselves, and the picture does the rest. Almost all of these pictures are Astro-Seek charts on a **white background**, which read well in Reddit's light and dark themes and on phones. Our downloadable image is dark (the site's night theme), which looks out of place there and is harder to read. And there is no way to send our picture straight into a Reddit or Instagram post: today "Share" only sends a text with a link.

So the work is: a good light picture by default, and the shortest path from "I have my chart" to "it is attached to my Reddit post / Instagram".

## Goals

1. **The chart image is light, always.** White background, dark lines and text, the element colours (fire, earth, air, water) as on the site's light theme. It replaces the dark image; there is no dark image any more (owner's call: "light will be the only one"). The site itself stays as it is (dark by default, light theme on the toggle); only the exported picture changes.
2. **"Share" menu with two ticks: "Image" and "Text".** The visitor picks what to share: only the image, only the text, or both. **When the menu opens, only "Image" is ticked** (owner: "by default only the picture is shared; text is less important, but one can tick it"). At least one tick always stays on: the last ticked one cannot be unticked (my call; keeps every button meaningful). Below the ticks: the networks (Reddit, Instagram, Telegram, WhatsApp, X, Threads, Facebook) and "Other apps". The "Copy link" action that exists today stays.
3. **"Hide date and place of birth" tick.** Shown only while "Image" is ticked; affects **only the image**: instead of the date, time and city the header says "Birth data hidden" (translated). The wheel and the table stay. The link inside the text is **not** affected (it still opens the chart with the data); the existing line "Anyone with the link sees this birth data." stays visible whenever "Text" is ticked, so nobody thinks everything is hidden.
4. **A separate 4:5 image for Instagram.** Instagram's feed crops anything taller than 4:5, and our image (1200 × 1924, wheel over a table) would be cut. When the visitor shares to Instagram, they get a 4:5 picture: a large wheel, Sun, Moon and Rising, the site's name. No table. Same light look, same "hide" rule.
5. **All 13 languages** for every new string (en, ru, uk, pl, ro, it, es, pt, fr, de, tr, zh, ja), as the rest of the site.

## Non-goals (now)

- A dark version of the image.
- Hiding the birth data in the link itself (an unreadable link plus a "hidden" mode of the chart page). Discussed and postponed: the data has to travel in the link for the browser to compute the chart, so it would only hide it from casual eyes; to revisit if visitors ask.
- Any server: everything stays in the browser, as now. No uploads, no image hosting, no accounts.
- Posting on the visitor's behalf through network APIs.

## How sharing behaves

**Only "Text"** (image unticked): exactly as today. The network's own compose page opens with the post text and the chart link filled in (`networkUrl` in `src/lib/share/social.ts`); "Other apps" uses the system share with text and link.

**"Image" ticked (with or without "Text"), on a phone or tablet:** the system share sheet opens with the picture attached as a file (Web Share API with `files`), plus the text and link when "Text" is ticked. The visitor picks Reddit, Instagram, Telegram… in the sheet and lands in a new post with the picture already attached. Every network button in our menu does this on a phone (we cannot target a specific app from the web); the button only decides which picture is made: **Instagram → the 4:5 picture, everything else → the tall picture.** Some apps ignore the text (Instagram does); that is fine.

**"Image" ticked, on a computer:** neither Reddit nor Instagram (nor X, Threads, Facebook, Telegram, WhatsApp) accept a picture through a link from a web page. So: the picture is **downloaded**, the text with the link (if "Text" is ticked) is **copied to the clipboard**, a short note says so ("Image saved, text copied — drop the image into your post"), and the network's page opens in a new tab:
- Reddit: the new-post page of **r/AstrologyCharts**, image post type (`https://www.reddit.com/r/AstrologyCharts/submit?type=IMAGE`);
- X, Threads, Telegram, WhatsApp, Facebook: their compose page as today (text prefilled where the network accepts it);
- Instagram: no web compose page worth opening; the 4:5 picture is downloaded and the note says to post it from the phone app.

**The link travels only when "Text" is ticked** (my call, from the builder check). With "Image" alone nothing carries the chart link, so the birth data does not leave with it: on a computer, after the download only Reddit's r/AstrologyCharts new-post page and X's empty compose page open (they make sense without a link); for Facebook, Telegram, WhatsApp and Threads, whose share pages need a link or text, nothing opens and the note says the image is saved.

**Instagram with only "Text" ticked:** the Instagram button is disabled (Instagram takes no text from the web), with a short hint to tick "Image" (my call).

**"Other apps" on a computer with "Image" ticked:** the system share sheet with the picture attached when the browser supports sharing files (desktop Safari, Chrome on Windows: AirDrop, Messages, Mail); otherwise the button is not shown, as today (my call).

**Pictures are prepared as soon as the menu is open with "Image" ticked** (and re-prepared if "Hide" changes), not after the tap (my call, from the builder check). Browsers only allow sharing a file, copying to the clipboard or opening a tab for a moment after a tap, and building the picture takes longer than that on phones (iPhone Safari is strict). The export code is still loaded only when the Share menu is opened, never on page load. While the pictures are being prepared the buttons show a brief "Preparing…" state.

**File name when hidden:** with "Hide date and place of birth" ticked the file name carries no birth date (e.g. `natal-chart.jpg`); otherwise it stays `natal-chart-<date>.jpg` (my call; Telegram, WhatsApp and the share sheet show the name).

"Phone or tablet" vs "computer" is decided by whether the device can share files through the system sheet **and** is touch-first (`navigator.canShare({ files })` and `(pointer: coarse)`). Desktop Safari and Chrome on Windows can share files too, but their share sheets don't offer Reddit or Instagram, so on a computer the download path is the useful one. (Builder's call how exactly to detect; this is the intent.)

The **Download** menu keeps "Image" (now the light tall picture) and "Text for AI". It does not get the Instagram picture (it comes through Share → Instagram) and has no "hide" tick (owner placed the tick in Share).

## The images

**Tall image (Reddit, download, other apps):** today's layout from `buildChartSvg` in `src/lib/export/chartImage.ts`: header (title, date · place, Sun/Moon/Rising), the live wheel, the positions table with the aspect staircase and the elements × modes grid, footer with the site name. Changes: light palette; header line "Birth data hidden" instead of date · place when hidden. The wheel is the live page SVG with its CSS variables resolved (`resolveCssVars`), so passing the light palette recolours it; the wheel must look right on white (axis degrees around the circle, aspect lines, glyph halos — halos are drawn in the background colour, so they become white).

**Instagram image (4:5, e.g. 1080 × 1350):** header with the title and (unless hidden) date · place; the wheel large; Sun, Moon, Rising under it in large type; the site name at the bottom. Same light palette and fonts.

**Light palette:** background pure white (`#ffffff`, as the Astro-Seek pictures), text and lines near-black, element and aspect colours from the site's light theme (`:root[data-theme="light"]` in `src/app.css`: fire `#b5381d`, earth `#56702a`, air `#a07a12`, water `#1d6a78`, soft/hard aspects likewise), metal/accent `#7c2d1a`. Builder may tune contrast; the target is "reads like an Astro-Seek chart on Reddit".

Both pictures are built in the browser on demand (as now: the export code is loaded only when needed) and stay JPEG.

## Constraints

- No server, no third-party upload; nothing about the birth data leaves the browser except through what the visitor chooses to share.
- Analytics keep their rule: no birth data in events. Events can note what was shared (image/text/both, network, hidden yes/no).
- The existing English fixtures in `src/lib/i18n/en-snapshot.test.ts` pin today's image output; they will change on purpose (light palette) and must be re-recorded deliberately, not loosened.
- Mobile UX: 44 px touch targets, the menu opens downward inside the card as the current drawers do.
- Reduced motion and both site themes keep working; the picture is the same whatever theme the site is in.

## Left to the builder

- Exact detection of "phone" vs "computer" (intent above).
- The note's wording and how long it stays; how the ticks look (they should match the site's existing checkbox style, e.g. "I don't know the birth time").
- Instagram picture layout details within the description above.
- Exact light colours after a contrast check.
- Whether the ticks remember their state between visits (nice to have; localStorage only, never birth data).

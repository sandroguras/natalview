# Blog API for an external publisher

Date: 2026-12-14. Status: approved by the owner. Follows PR 101 (the blog at `/blog/`).

## Why

Each article is a page in the code, so a new one needs a commit and a deploy. An external publisher should be able to
send articles that appear without either. The hand-made article stays in the code. Both kinds share the list, the tags,
the pin, the article layout and the sitemap.

## Goals

- Create a draft, add a picture with alt text, get a private preview link, publish, correct, unpublish, read the status.
- Sending the same article twice makes one article.
- Articles from the API get the same structured data, link previews and speed as the one in the code.
- Published articles stay online when the API or the storage is down.

## Non-goals

- Other languages than English (the field is there). New tags without a deploy. Deleting. Resizing pictures. A web editor.
- The chart and reading API.

## Approaches

- **Files in a private Vercel Blob store (chosen).** Articles and pictures in one place, no database, no fixed cost
  ($0.023 per GB a month and operations in the cents). Writes can refuse to overwrite, or to overwrite a newer version.
- **Postgres.** Good at lists and rules, but pictures need a second storage.
- **Commits to the repository.** Free and simple, but every article needs a deploy.

## How a page goes live

- `/blog/`, `/blog/<slug>/` and `/sitemap.xml` are Vercel functions with incremental static regeneration (ISR): a
  visitor gets a saved copy. Publishing, correcting and unpublishing ask Vercel to make the three again. Once an hour a
  visit also does, in case a refresh was missed.
- ISR drops the last slash of an address when it calls the function. With `trailingSlash = 'always'` that would be an
  endless redirect, so these routes use `'ignore'`, `vercel.json` adds the slash, and asset addresses are absolute
  (`paths.relative = false`).
- Each deploy starts with no saved copies. So the build takes a copy of the published articles and their pictures with
  it, and stops if it can't read them: the site that is live stays.

## When the storage is down

- A page that has a saved copy: Vercel keeps it, because the function answers 503 (a 404 would replace it).
- A page that has none yet: the function answers from the build's copy, with status 503 so that it is not saved.
- An address in neither: 503, never 404.

## What is stored

`<environment>/articles/<slug>.json` and `<environment>/pictures/<hash>-<width>x<height>.jpg`, so previews never touch
the live articles. A record has the article as sent (Markdown), its status, its days, the preview's secret and when it was
pinned. Pages read past the store's own cache, which can be a minute old.

## Rules

- Key: `Authorization: Bearer <BLOG_API_KEY>`, checked with `authorized()` of the chart API. Vercel's refresh token is
  derived from it.
- Body: Markdown. `##` and `###` headings, paragraphs, lists, tables, quotes, pictures from the API, links to `https://`
  addresses and to the site's own pages, bold and italic. Anything else is refused, raw HTML included. The page never gets
  HTML from an article: it draws a checked tree.
- Refused with the field, the line and the reason: missing fields, a title over 53 characters (65 with the site's
  name), a description over 160, unknown tags, another language than `en`, long dashes, a picture without alt text.
- Address: lower-case letters, digits and hyphens. Taken: articles in the code, `preview`, `pictures`, and any other
  article's. The same article again answers with the one there is. A different one is refused.
- Publishing needs the top picture: a 3:2 JPEG, 1200 to 2400 px wide, at most 400 KB.
- A correction goes live at once and shows "Updated". Sending the same text again changes nothing.
- One article is on top. The newest pin wins, so pinning one replaces the pin there was.
- A preview is never cached, indexed or counted in the statistics, and its address is not sent to other sites.

# The blog API

An external publisher sends articles to the blog at `https://natalview.com/blog/`. They appear without a commit or a
deploy. All calls are under:

```
https://natalview.com/api/blog/articles
```

Every call needs the blog's key, and all bodies are JSON:

```
Authorization: Bearer <BLOG_API_KEY>
Content-Type: application/json
```

Send that content type with calls that have no body, too. A form's content type (which `curl -d ''` sends by itself) is
refused with `403`.

## The order of things

1. **Create** a draft.
2. **Add its picture** (`"top": true`). It is needed before publishing.
3. Pictures inside the text: **add** each one, put the Markdown you get back into the text, and **correct** the draft.
4. Look at the **private preview**.
5. **Publish.**

Send one call at a time, and wait for its answer. Every call is safe to repeat when an answer gets lost: the same call
twice in a row gives the same result.

## The calls

### 1. Create a draft: `POST /api/blog/articles`

```json
{
	"slug": "moon-signs",
	"title": "What your Moon sign says",
	"description": "The Moon sign in plain words: what it describes and how to find yours.",
	"body": "Your Sun sign is the story you tell.\n\n## What it describes\n\nYour Moon sign is what you do when nobody is listening.",
	"tags": ["Birth chart"],
	"language": "en",
	"pinned": false
}
```

Answers `201` with the article:

```json
{
	"article": {
		"slug": "moon-signs",
		"status": "draft",
		"address": null,
		"preview": "https://natalview.com/blog/preview/moon-signs/q1w2e3r4t5y6/",
		"title": "What your Moon sign says",
		"language": "en",
		"tags": ["Birth chart"],
		"pinned": false,
		"picture": null,
		"created": "2027-01-04T09:00:00.000Z",
		"published": null,
		"updated": null
	}
}
```

`preview` is the private link. Anyone who has it can see the draft. It is in no list and no search engine.

The same article again answers `200` with the one there is. Another article at the same address is refused with `409`.

| Field | Rules |
| --- | --- |
| `slug` | The address: lower-case letters, digits and single hyphens, at most 80 characters. It never changes. |
| `title` | At most 53 characters. " \| NatalView" is added for search results. |
| `description` | For search results and link previews. At most 160 characters. |
| `body` | Markdown, see below. At most 60,000 characters. |
| `tags` | One or more of `AI`, `Birth chart`, `Match`, `Vedic`, `Map`. |
| `language` | `en`, the only one for now. |
| `pinned` | Optional. `true` keeps the article on top of the blog. The newest pin wins. |

### 2. Add a picture: `POST /api/blog/articles/{slug}/pictures`

```json
{
	"alt": "A birth chart wheel with the Moon marked",
	"jpeg": "/9j/4AAQSkZJRgABAQAASABIAAD...",
	"top": true
}
```

`jpeg` is the file as base64, at most 400 KB. `alt` says what the picture shows, at most 250 characters.

- With `"top": true` it becomes the article's own picture, which also goes with shared links. It has to be 3:2, from 1200
  to 2400 pixels wide, for example 1200 x 800. A new one takes the place of the old one.
- Without it, it is a picture for the text, from 600 to 2400 pixels wide. Put the `markdown` from the answer in the body,
  in a paragraph of its own, and send the body with call 4.

Answers `200` with the `article` and:

```json
{
	"picture": {
		"src": "/blog/pictures/200af3924ee79cbea3cd24100680f58f-1200x800.jpg",
		"width": 1200,
		"height": 800,
		"alt": "A birth chart wheel with the Moon marked",
		"top": true,
		"markdown": "![A birth chart wheel with the Moon marked](/blog/pictures/200af3924ee79cbea3cd24100680f58f-1200x800.jpg)"
	}
}
```

### 3. Publish: `POST /api/blog/articles/{slug}/publish`

No body. Answers `200` with the article once its page, the list and the sitemap are up to date. `status` is now
`published` and `address` is the public one: `https://natalview.com/blog/moon-signs/`.

### 4. Correct: `PUT /api/blog/articles/{slug}`

The whole article again, as in call 1, with the changes in it. `slug` can be left out. It works for drafts too. A
published article changes at once. A correction on a later day than the first publishing also shows that day as "Updated"
on the page. The same text again changes nothing.

```json
{
	"title": "What your Moon sign says about you",
	"description": "The Moon sign in plain words: what it describes and how to find yours.",
	"body": "Your Sun sign is the story you tell.\n\n## What it describes\n\nYour Moon sign is what you do when nobody is watching.",
	"tags": ["Birth chart"],
	"language": "en"
}
```

Leaving out `pinned` takes the pin away.

### 5. Take it offline: `POST /api/blog/articles/{slug}/unpublish`

No body. The page answers "not found" and leaves the list and the sitemap. The article is kept: publishing it again brings
it back, with its first day.

### 6. Where it stands: `GET /api/blog/articles/{slug}`

Answers `200` with the article, as in call 1. `status` is `draft`, `published` or `unpublished`. `address` is the public
address, or `null` while there is none.

```
curl https://natalview.com/api/blog/articles/moon-signs -H "Authorization: Bearer $BLOG_API_KEY"
```

## The text

Allowed: `##` and `###` headings, paragraphs, lists, tables, quotes, pictures sent with call 2, links, **bold** and
_italic_. Links go to `https://` addresses or to the site's own pages (`/vedic/`, `/blog/birth-chart-chatgpt/`).

Refused: HTML, code, footnotes, titles on links, character codes other than the usual ones (write © and not `&copy;`),
`#` headings (the title is sent on its own), dividing lines, checkboxes, struck-out text, pictures from other sites and
long dashes (use a comma, a colon or a full stop).

## When something is wrong

Every refusal has an `error` for the program and a `message` for a person. Nothing is saved, except with
`pages_not_refreshed`.

```json
{
	"error": "invalid",
	"message": "Nothing was saved. Fix the problems and send it again.",
	"problems": [
		{ "field": "title", "message": "At most 53 characters. This has 61." },
		{ "field": "body", "line": 7, "message": "No long dashes: use a comma, a colon or a full stop." }
	]
}
```

`line` is where the paragraph, list or table in question starts.

| Status | `error` | What to do |
| --- | --- | --- |
| 400 | `not_json` | Send valid JSON. |
| 401 | `unauthorized` | Check the key. |
| 404 | `not_found` | The API has no article at this address. |
| 409 | `address_in_use` | Choose another `slug`, or correct that article with call 4. |
| 409 | `changed_meanwhile` | Two calls at the same moment. Send it again. |
| 409 | `not_published` | The article is a draft, so there is nothing to take offline. |
| 413 | `too_large` | Make the picture much smaller. One a little over 400 KB gets `invalid`. |
| 422 | `invalid` | Fix what `problems` says. |
| 502 | `pages_not_refreshed` | It is saved, but some pages may show the old version for up to an hour. Send the same call again. |
| 503 | `storage_unavailable` | Published pages stay online. Send it again later. |
| 503 | `no_storage` | This deployment has no store (a preview without one). |

# The event chart API

One call for an external publisher: the chart of a moment at a place, the birth charts of a few people, and the
contacts between that sky and each birth chart. The site only calculates. What the figures mean is up to the caller.

```
POST https://natalview.com/api/event-chart
Authorization: Bearer <EVENT_API_KEY>
Content-Type: application/json
```

The calculations are the site's own: tropical zodiac, Placidus houses, mean node (`DEFAULT_SETTINGS`). Nothing is stored
or logged. Birth details go in the body, never in an address.

## The request

```json
{
	"at": "2027-03-20T18:30Z",
	"place": { "lat": 52.52, "lon": 13.405 },
	"people": [
		{
			"id": "a",
			"date": "1990-05-17",
			"time": "14:25",
			"place": { "lat": 48.8566, "lon": 2.3522, "tz": "Europe/Paris" }
		},
		{ "id": "b", "date": "1994-11-02", "time": null, "place": null }
	]
}
```

| Field | Rules |
| --- | --- |
| `at` | The moment in UTC, ending in `Z`, with or without seconds. From 1900 to 366 days ahead. |
| `place` | Where it happens. No time zone is needed, as `at` is in UTC. |
| `people` | 0 to 20 people. |
| `people[].id` | The caller's own label, 1 to 64 characters, different for each person. It comes back in the answer. Use a code, not a name. |
| `people[].date` | Birth date, from 1900 to today. |
| `people[].time` | Birth time on the local clock (`HH:MM`), or `null` when unknown. |
| `people[].place` | Birth place with its time zone. `null` is allowed only when the time is unknown. |
| `people[].overlap` | Optional, `earlier` or `later`: which one, when the clocks went through that time twice. |

The body is at most 8,000 characters.

Without a birth time the chart is cast for noon at the birth place, or noon UTC without a place (and on the rare day the
clocks skipped or repeated noon there). It then has no houses
and no angles. The Sun can be off by about half a degree (one degree without a place), the Moon by 7 or more. `speed`
tells how far any other planet can be off.

## The answer

```json
{
	"status": "ok",
	"event": {
		"at": "2027-03-20T18:30:00.000Z",
		"points": [{ "id": "sun", "lon": 359.92, "speed": 0.993, "sign": 11, "house": 6, "retrograde": false }],
		"cusps": [187.1, 213.4],
		"aspects": [{ "a": "sun", "b": "moon", "type": "trine", "orb": 2.1, "applying": true }]
	},
	"people": [
		{
			"id": "a",
			"timeKnown": true,
			"points": [],
			"cusps": [],
			"contacts": [{ "sky": "mars", "natal": "sun", "type": "square", "orb": 0.42, "applying": false }]
		}
	]
}
```

The figures above only show the shape.

- `lon` is the position in degrees from 0° Aries, `speed` is in degrees per day, `sign` runs from 0 (Aries) to 11
  (Pisces). `points` has the ten planets, `node`, `lilith` and `chiron`, and with a known time also `fortune`,
  `vertex`, `asc` and `mc`. `cusps` has 12 figures, or is `null` without a birth time.
- `aspects` are those within the event's own chart, with the orbs of the site's wheel.
- From 66.5° north or south the houses are Porphyry, as Placidus does not work there, and the Ascendant can jump to the
  opposite side of the chart. Don't rely on the angles of an event that far north or south.
- `contacts` go from the event's sky to the birth chart, closest first. On both sides they use the ten planets, `node`,
  `asc` and `mc`. **Every contact within 5° is listed**, so the caller can set its own tighter limits. `applying` is true
  while the sky is still moving towards the exact contact.
- Without a birth time there are no contacts to the birth Moon, as on the site's transits.

## When it can't answer

| Answer | Meaning |
| --- | --- |
| `401` | The key is missing or wrong. |
| `403` | The call has no `Content-Type: application/json`. |
| `400` `{"error":"bad_request"}` | The body is not in the shape above. |
| `500` `{"error":"unavailable"}` | The calculation failed. Safe to try again. |
| `200` `{"status":"invalid","field":"at"}` | The moment is outside the allowed dates. |
| `200` `{"status":"invalid","field":"date","person":"a"}` | That person's birth date is outside the allowed dates. |
| `200` `{"status":"gap","person":"a"}` | The clocks skipped that birth time, so the record is wrong. Correct it, or send `null` as the time. |
| `200` `{"status":"overlap","person":"a","earlierOffsetMinutes":120,"laterOffsetMinutes":60}` | The clocks went through that birth time twice. Send `overlap`. |

One person who can't be calculated stops the whole call, so an incomplete answer never passes for a complete one.

## Why it is built this way

- **A call of its own**, rather than future dates in `/api/chart`. That call serves birth charts, and there a date in the
  future is a mistake to catch. The rule stays as it was.
- **The site finds the contacts**, rather than only sending positions, so every caller uses the same tested code.
- **A key of its own**, so it can be changed without touching the Telegram bot.
- **Left out for now:** Vedic positions, other house systems, links and pictures.

The code is in `src/lib/server/chartApi/event.ts` and `src/lib/astro/contacts.ts`.

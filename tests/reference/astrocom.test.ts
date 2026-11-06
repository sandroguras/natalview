// Public birth data from Astro-Databank (astro.com), run through the whole pipeline the site uses:
// city search → time zone → UT → chart. Sun, Moon and Ascendant must match Astro.com's own figures.
// The UTC offset must match exactly; with Astro.com's coordinates the Ascendant must too. With our own
// city coordinates (GeoNames) the Ascendant may differ by a few arcminutes, since atlases put a city's
// centre a few kilometres apart; that difference is printed, not asserted.
// Klushino (Gagarin's village) is not in our places data, so the case looks up nearby Gzhatsk.
import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { buildChart } from '$lib/astro/chart';
import { initEphemeris } from '$lib/astro/ephemeris';
import { SIGN_NAMES_EN } from '$lib/astro/glyphs';
import { DEFAULT_SETTINGS } from '$lib/astro/types';
import { loadPlaces, searchPlaces } from '$lib/places/search';
import { resolveBirthTime } from '$lib/time/resolve';
import cases from './astrocom.json';

interface AstroComCase {
	who: string;
	date: string;
	time: string;
	/** What a visitor would type into the place field, and the country it should resolve to. */
	city: string;
	country: string;
	/** Astro.com's coordinates and UTC offset (hours, east positive). */
	lat: number;
	lon: number;
	offsetHours: number;
	/** As printed on the Astro-Databank page, e.g. "23°10' Aries". */
	sun: string;
	moon: string;
	asc: string;
}

const fsFetch = ((url: string) => Promise.resolve(new Response(readFileSync(`static${url}`)))) as unknown as typeof fetch;
const parse = (s: string) => {
	const m = s.match(/^(\d{1,2})°(\d{2})'? (\w+)$/);
	if (!m) throw new Error(`Bad value "${s}"`);
	return SIGN_NAMES_EN.indexOf(m[3]) * 30 + Number(m[1]) + Number(m[2]) / 60;
};
const diffArcmin = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180) * 60;

beforeAll(async () => {
	await initEphemeris();
});

describe('whole pipeline against Astro-Databank', () => {
	for (const c of cases as AstroComCase[]) {
		it(c.who, async () => {
			const hits = searchPlaces(await loadPlaces(c.city, fsFetch), c.city, 20);
			const place = hits.find((h) => h.country === c.country);
			expect(place, `${c.city} (${c.country}) not found`).toBeDefined();
			const t = resolveBirthTime({ date: c.date, time: c.time, tz: place!.tz, lon: place!.lon });
			expect(t.status).toBe('ok');
			if (t.status !== 'ok') return;
			// Same UTC offset as Astro.com, so the same moment in UT.
			expect(t.offsetSeconds / 3600).toBeCloseTo(c.offsetHours, 6);

			const ours = buildChart({ jdUT: t.jdUT, lat: place!.lat, lon: place!.lon, timeKnown: true, settings: DEFAULT_SETTINGS });
			const theirsPlace = buildChart({ jdUT: t.jdUT, lat: c.lat, lon: c.lon, timeKnown: true, settings: DEFAULT_SETTINGS });
			const lon = (ch: typeof ours, id: string) => ch.points.find((p) => p.id === id)!.lon;
			const row = {
				who: c.who,
				tz: place!.tz,
				coordsKm: Math.round(Math.hypot((place!.lat - c.lat) * 111, (place!.lon - c.lon) * 111 * Math.cos((c.lat * Math.PI) / 180))),
				sun: diffArcmin(lon(ours, 'sun'), parse(c.sun)).toFixed(2),
				moon: diffArcmin(lon(ours, 'moon'), parse(c.moon)).toFixed(2),
				ascOurCity: diffArcmin(lon(ours, 'asc'), parse(c.asc)).toFixed(2),
				ascTheirCoords: diffArcmin(lon(theirsPlace, 'asc'), parse(c.asc)).toFixed(2)
			};
			console.log(JSON.stringify(row));
			// Astro.com prints whole arcminutes, so anything under 1′ is the same figure.
			expect(Number(row.sun)).toBeLessThan(1);
			expect(Number(row.moon)).toBeLessThan(1);
			expect(Number(row.ascTheirCoords)).toBeLessThan(1);
		});
	}
});

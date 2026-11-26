import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { initEphemeris } from '$lib/astro/ephemeris';
import { LOCALES } from '$lib/i18n/locales';
import { julianDayUT } from '$lib/astro/julian';
import { buildLines, lineDistance, skyAt, type MapLine } from '$lib/astro/lines';
import { CITIES_PER_COUNTRY, COUNTRIES, HARD_KM, lineDistances, lineId, lineKey, loadCities, loadCityNames, loadOutline, rankPair, rankPlaces, REACH_KM, THEME_KEYS, THEMES, themeLines, WHY_KM, type MapCity } from './places';

/** The committed files, served as the site serves them. */
const fromStatic: typeof fetch = async (url) => {
	try {
		return new Response(readFileSync(`static${String(url)}`, 'utf8'));
	} catch {
		return new Response('', { status: 404 });
	}
};

describe('places that suit a birth', () => {
	let lines: MapLine[];
	let cities: MapCity[];
	beforeAll(async () => {
		await initEphemeris();
		// The invented moment the other map tests use.
		lines = buildLines(skyAt(julianDayUT(1991, 6, 21, 12.6667)));
		cities = await loadCities(fromStatic);
	});

	it('loads the cities, biggest first, without the parts of bigger ones', () => {
		expect(cities.length).toBeGreaterThan(1000);
		expect(cities[0].pop).toBeGreaterThanOrEqual(cities[1].pop);
		const names = new Set(cities.map((c) => c.name));
		expect(names.has('New York City')).toBe(true);
		expect(names.has('The Bronx')).toBe(false);
		expect(names.has('Yokohama')).toBe(true);
	});

	it('measures each line to every city as the exact search does, within reach', () => {
		for (const line of lines) {
			const fast = lineDistances(line, cities);
			cities.forEach((c, i) => {
				const exact = lineDistance(c, line);
				if (exact.km > REACH_KM + 100) return expect(fast[i].km).toBeGreaterThan(REACH_KM);
				expect(Math.abs(fast[i].km - exact.km)).toBeLessThan(1);
				if (exact.km > 5) expect(fast[i].side).toBe(exact.side);
			});
		}
	});

	it('ranks countries by their best city, three cities each, every reason within reach', () => {
		const ranking = rankPlaces(lines, cities);
		for (const theme of THEME_KEYS) {
			const countries = ranking[theme];
			expect(countries.length).toBe(COUNTRIES);
			for (let i = 1; i < countries.length; i++) expect(countries[i].score).toBeLessThanOrEqual(countries[i - 1].score);
			for (const c of countries) {
				expect(c.cities.length).toBeLessThanOrEqual(CITIES_PER_COUNTRY);
				expect(c.score).toBe(c.cities[0].score);
				for (const city of c.cities) {
					expect(city.country).toBe(c.code);
					for (const w of city.why) {
						expect(THEMES[theme][w.key]).toBeGreaterThan(0);
						expect(w.km).toBeLessThanOrEqual(REACH_KM);
						expect(w.km % 10).toBe(0);
					}
					for (const h of city.hard) expect(h.km).toBeLessThan(HARD_KM);
					// Every city listed has a reason to show.
					expect(city.why.some((w) => w.km < WHY_KM)).toBe(true);
				}
			}
		}
	});

	it('finds the mockup’s places for the invented birth', () => {
		const ranking = rankPlaces(lines, cities);
		// Russia first overall (Orël on Jupiter overhead); Moscow among its cities.
		expect(ranking.overall[0].code).toBe('RU');
		expect(ranking.overall[0].cities.map((c) => c.name)).toContain('Moscow');
		// A city named for a line is within WHY_KM of it, and the theme draws that line.
		const drawn = themeLines(ranking.overall, 8);
		const moscow = ranking.overall[0].cities.find((c) => c.name === 'Moscow')!;
		for (const w of moscow.why.filter((w) => w.km < WHY_KM)) expect(drawn).toContain(w.key);
		expect(drawn.every((k) => lines.some((l) => lineKey(l) === k))).toBe(true);
	});

	it('loads a city’s outline, or none', async () => {
		const moscow = cities.find((c) => c.name === 'Moscow')!;
		const ring = await loadOutline(moscow.id, fromStatic);
		expect(ring && ring.length).toBeGreaterThan(10);
		const [lon, lat] = ring![0];
		expect(Math.abs(lon - moscow.lon)).toBeLessThan(1);
		expect(Math.abs(lat - moscow.lat)).toBeLessThan(1);
		expect(ring!.at(-1)).toEqual(ring![0]);
		expect(await loadOutline(-1, fromStatic)).toBeNull();
	});

	it('names the cities in every language, for cities on the list only', async () => {
		const ids = new Set(cities.map((c) => String(c.id)));
		for (const locale of LOCALES) {
			const names = await loadCityNames(locale, fromStatic);
			for (const [id, name] of Object.entries(names)) {
				expect(ids.has(id)).toBe(true);
				expect(name.trim()).toBe(name);
				expect(name.length).toBeGreaterThan(0);
			}
		}
		const moscow = String(cities.find((c) => c.name === 'Moscow')!.id);
		expect((await loadCityNames('ru', fromStatic))[moscow]).toBe('Москва');
		expect((await loadCityNames('de', fromStatic))[moscow]).toBe('Moskau');
		expect(await loadCityNames('xx', fromStatic)).toEqual({});
	});

	it('ranks places for two: each city near a line of the theme for both, every reason tagged with its person', () => {
		// A second invented birth.
		const linesB = buildLines(skyAt(julianDayUT(1988, 3, 10, 8.25)));
		const two = rankPair(lines, linesB, cities);
		const one = rankPlaces(lines, cities);
		for (const theme of THEME_KEYS) {
			for (const c of two[theme]) for (const city of c.cities) {
				const a = city.why.filter((w) => w.who === 0), b = city.why.filter((w) => w.who === 1);
				expect(a.length).toBeGreaterThan(0);
				expect(b.length).toBeGreaterThan(0);
				expect(city.why.some((w) => w.km < WHY_KM)).toBe(true);
			}
			// The drawn lines carry whose they are.
			const ids = themeLines(two[theme], 8);
			expect(ids.some((id) => id.startsWith('b:'))).toBe(true);
		}
		expect(two.overall[0].code).not.toBe(undefined);
		expect(themeLines(one.overall, 8).every((id) => !id.startsWith('b:'))).toBe(true);
		expect(lineId('venus-mc', 1)).toBe('b:venus-mc');
		expect(lineId('venus-mc')).toBe('venus-mc');
	});
});

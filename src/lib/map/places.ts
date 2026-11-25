import { lineDistance, type GeoPoint, type LineDistance, type LineKind, type MapLine, type MapPlanet } from '$lib/astro/lines';

/**
 * Places that suit a birth, by theme: each city scores by how near it lies to the theme's lines, a line counting
 * less with distance and nothing past 700 km. The countries are ranked by their best city, each with its three best.
 */

export const THEME_KEYS = ['overall', 'love', 'career', 'home', 'luck', 'creative'] as const;
export type ThemeKey = (typeof THEME_KEYS)[number];
export type LineKey = `${MapPlanet}-${LineKind}`;
export const lineKey = (l: Pick<MapLine, 'planet' | 'kind'>): LineKey => `${l.planet}-${l.kind}`;

/** Each theme's lines and how much each one counts. */
export const THEMES: Record<ThemeKey, Partial<Record<LineKey, number>>> = {
	overall: { 'venus-asc': 1, 'venus-dsc': 1, 'venus-mc': 1, 'venus-ic': 0.8, 'jupiter-asc': 1, 'jupiter-dsc': 0.9, 'jupiter-mc': 1, 'jupiter-ic': 0.9, 'sun-asc': 0.8, 'sun-mc': 0.9, 'moon-ic': 0.6, 'moon-asc': 0.5 },
	love: { 'venus-dsc': 1, 'venus-asc': 0.9, 'moon-dsc': 0.7, 'jupiter-dsc': 0.7, 'venus-mc': 0.5 },
	career: { 'sun-mc': 1, 'jupiter-mc': 1, 'venus-mc': 0.7, 'sun-asc': 0.6, 'saturn-mc': 0.5, 'mars-mc': 0.4 },
	home: { 'moon-ic': 1, 'venus-ic': 0.9, 'jupiter-ic': 0.9, 'moon-asc': 0.5 },
	luck: { 'jupiter-asc': 1, 'jupiter-dsc': 0.9, 'jupiter-mc': 1, 'jupiter-ic': 0.9 },
	creative: { 'venus-asc': 0.9, 'venus-mc': 0.8, 'neptune-asc': 0.7, 'neptune-mc': 0.7, 'moon-mc': 0.5, 'sun-asc': 0.6 }
};
/** Lines astrologers read as hard going; a fitting city near one says so. */
export const HARD: LineKey[] = ['saturn-asc', 'saturn-dsc', 'mars-asc', 'mars-dsc', 'pluto-asc', 'pluto-dsc'];

/** A line counts up to this far from a city. */
export const REACH_KM = 700;
/** A line this near a city is named for it, drawn on the map and listed in its "why". */
export const WHY_KM = 350;
/** A hard line this near a fitting city is mentioned. */
export const HARD_KM = 300;
/** How many countries are ranked, and cities named for each. */
export const COUNTRIES = 10;
export const CITIES_PER_COUNTRY = 3;

export interface MapCity {
	id: number;
	name: string;
	/** ISO country code. */
	country: string;
	lat: number;
	lon: number;
	pop: number;
}
export interface CityLine {
	key: LineKey;
	/** Rounded to 10 km: the lines move about 28 km for each minute of birth time. */
	km: number;
	side: 'east' | 'west';
}
export interface RankedCity extends MapCity {
	score: number;
	/** The theme's lines within reach, nearest first. */
	why: CityLine[];
	/** Hard lines within HARD_KM. */
	hard: CityLine[];
}
export interface RankedCountry {
	code: string;
	/** Its best city's score. */
	score: number;
	cities: RankedCity[];
}
export type Ranking = Record<ThemeKey, RankedCountry[]>;

const round10 = (km: number) => Math.round(km / 10) * 10;
const RAD = Math.PI / 180;
const unit = (p: GeoPoint) => [Math.cos(p.lat * RAD) * Math.cos(p.lon * RAD), Math.cos(p.lat * RAD) * Math.sin(p.lon * RAD), Math.sin(p.lat * RAD)];

/**
 * lineDistance for many places: a curve's points are turned into unit vectors once, each place finds its nearest
 * point with dot products, and the exact distance is measured on the few segments around it only.
 */
export function lineDistances(line: MapLine, places: GeoPoint[]): LineDistance[] {
	if (line.kind === 'mc' || line.kind === 'ic') return places.map((p) => lineDistance(p, line));
	const runs = line.runs.map((run) => ({ run, xyz: run.flatMap(unit) }));
	return places.map((p) => {
		const [x, y, z] = unit(p);
		let best = -2, br = 0, bi = 0;
		runs.forEach(({ xyz }, r) => {
			for (let i = 0, j = 0; j < xyz.length; i++, j += 3) {
				const d = x * xyz[j] + y * xyz[j + 1] + z * xyz[j + 2];
				if (d > best) {
					best = d;
					br = r;
					bi = i;
				}
			}
		});
		const run = runs[br].run;
		return lineDistance(p, { ...line, runs: [run.slice(Math.max(0, bi - 3), Math.min(run.length, bi + 4))] });
	});
}

/** Every theme's countries and cities for a birth's lines. */
export function rankPlaces(lines: MapLine[], cities: MapCity[]): Ranking {
	const byKey = new Map(lines.map((l) => [lineKey(l), l]));
	// Each line's distance to each city, once: the themes share lines.
	const needed = new Set<LineKey>([...HARD, ...THEME_KEYS.flatMap((t) => Object.keys(THEMES[t]) as LineKey[])]);
	const dist = new Map<LineKey, { km: number; side: 'east' | 'west' }[]>();
	for (const key of needed) {
		const line = byKey.get(key);
		if (line) dist.set(key, lineDistances(line, cities));
	}
	const out = {} as Ranking;
	for (const theme of THEME_KEYS) {
		const weights = Object.entries(THEMES[theme]) as [LineKey, number][];
		const scored: RankedCity[] = [];
		cities.forEach((c, i) => {
			let score = 0;
			const why: CityLine[] = [];
			for (const [key, w] of weights) {
				const d = dist.get(key)?.[i];
				if (!d || d.km > REACH_KM) continue;
				score += w * (1 - d.km / REACH_KM) ** 1.5;
				why.push({ key, km: round10(d.km), side: d.side });
			}
			// A city is listed for a line it lies near; lines further out only add to its score.
			if (score <= 0 || !why.some((w) => w.km < WHY_KM)) return;
			const hard = HARD.flatMap((key) => {
				const d = dist.get(key)?.[i];
				return d && d.km < HARD_KM ? [{ key, km: round10(d.km), side: d.side }] : [];
			});
			scored.push({ ...c, score, why: why.sort((a, b) => a.km - b.km), hard });
		});
		const best = new Map<string, RankedCity[]>();
		for (const c of scored.sort((a, b) => b.score - a.score)) {
			const list = best.get(c.country) ?? [];
			if (list.length < CITIES_PER_COUNTRY) list.push(c);
			best.set(c.country, list);
		}
		out[theme] = [...best.entries()]
			.map(([code, cs]) => ({ code, score: cs[0].score, cities: cs }))
			.sort((a, b) => b.score - a.score)
			.slice(0, COUNTRIES);
	}
	return out;
}

/** The lines a theme draws: those within WHY_KM of the cities of its first `n` countries. */
export function themeLines(countries: RankedCountry[], n: number): LineKey[] {
	const keys = new Set<LineKey>();
	for (const c of countries.slice(0, n)) for (const city of c.cities) for (const w of city.why) if (w.km < WHY_KM) keys.add(w.key);
	return [...keys];
}

/** The cities ranked (static/data/map/cities.json, built by scripts/build-map-cities.mjs). */
export async function loadCities(fetchFn: typeof fetch = fetch): Promise<MapCity[]> {
	const res = await fetchFn('/data/map/cities.json');
	if (!res.ok) throw new Error(`cities: ${res.status}`);
	const { cities } = (await res.json()) as { cities: [number, string, string, number, number, number][] };
	return cities.map(([id, name, country, lat, lon, pop]) => ({ id, name, country, lat, lon, pop }));
}

/** A city's outline as [lon, lat] points (closed), or null where it has none (scripts/build-map-outlines.py). */
export async function loadOutline(id: number, fetchFn: typeof fetch = fetch): Promise<[number, number][] | null> {
	const res = await fetchFn(`/data/map/outlines/${String(id % 64).padStart(2, '0')}.json`);
	if (!res.ok) return null;
	const shard = (await res.json()) as Record<string, [number, number][]>;
	return shard[String(id)] ?? null;
}

/** The cities' names in a language, where they differ from their own (scripts/build-map-names.py). */
export async function loadCityNames(locale: string, fetchFn: typeof fetch = fetch): Promise<Record<string, string>> {
	const res = await fetchFn(`/data/map/names/${locale}.json`);
	return res.ok ? ((await res.json()) as Record<string, string>) : {};
}

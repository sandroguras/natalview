import { normalize } from './normalize';

/** Row layout of static/data/places.json. */
export type PlaceTuple = [
	id: number,
	name: string,
	country: string,
	admin1: string,
	lat: number,
	lon: number,
	tz: string,
	pop: number,
	alt: string[],
	historic: string[]
];

export interface PlaceFile {
	v: 1;
	countries: Record<string, string>;
	rows: PlaceTuple[];
}

export interface PlaceRow {
	id: number;
	name: string;
	country: string;
	admin1: string;
	lat: number;
	lon: number;
	tz: string;
	pop: number;
	historic: string[];
	alt: string[];
	nName: string;
	nAlt: string[];
	nHistoric: string[];
}

export interface PlaceIndex {
	rows: PlaceRow[];
	countries: Record<string, string>;
}

export interface PlaceHit {
	id: number;
	name: string;
	/** English country name. */
	country: string;
	/** ISO code, for the country's name in the visitor's language. */
	countryCode: string;
	admin1: string;
	/** Other spellings of the name, for telling whether the region only repeats it. */
	alt: string[];
	lat: number;
	lon: number;
	tz: string;
	/** Historic name the query matched, e.g. "Bombay". */
	formerly: string | null;
	/** Other spelling the query matched when it is not a historic name, e.g. "Kishinëv". */
	alsoKnownAs: string | null;
}

export function indexPlaces(file: PlaceFile): PlaceIndex {
	const rows = file.rows.map(([id, name, country, admin1, lat, lon, tz, pop, alt, historic]) => ({
		id, name, country, admin1, lat, lon, tz, pop, historic, alt,
		nName: normalize(name),
		nAlt: alt.map(normalize),
		nHistoric: historic.map(normalize)
	}));
	rows.sort((a, b) => b.pop - a.pop);
	return { rows, countries: file.countries };
}

const CJK_CHAR = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u;
const NOT_CJK = /[^\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}ー]/gu;

/** True when the text has Chinese characters or Japanese kana. */
export const hasCjk = (s: string) => CJK_CHAR.test(s);

/** Only the Chinese/Japanese characters of a normalized text ("東京 japan" → "東京"). */
const cjkOnly = (s: string) => s.replace(NOT_CJK, '');

/** Pack file for Chinese/Japanese names: first such character's code point mod 64 (matches the build script). */
export function cjkShardKey(s: string): string {
	const cp = cjkOnly(normalize(s)).codePointAt(0) ?? 0;
	return 'c' + (cp % 64).toString(16).padStart(2, '0');
}

/** Shard file name for a name or query: hex code point of its first folded character (matches the build script). */
export function shardKey(s: string): string {
	const first = normalize(s).codePointAt(0) ?? 0;
	return first.toString(16).padStart(4, '0');
}

const shards = new Map<string, Promise<PlaceIndex>>();
let countries: Promise<Record<string, string>> | null = null;

async function getJson<T>(fetchFn: typeof fetch, url: string): Promise<T> {
	const r = await fetchFn(url);
	if (!r.ok) throw new Error(`places: HTTP ${r.status} for ${url}`);
	return r.json() as Promise<T>;
}

/**
 * Loads (once) the shard that can answer `query`: every place with a name starting with the query's first
 * letter, or for Chinese/Japanese input the pack of names starting with that character.
 */
export function loadPlaces(query: string, fetchFn: typeof fetch = fetch): Promise<PlaceIndex> {
	// Chinese and Japanese names live in their own packs, downloaded only when such characters are typed.
	const cjk = hasCjk(query);
	const key = cjk ? cjkShardKey(query) : shardKey(query);
	let hit = shards.get(key);
	if (!hit) {
		const names = (countries ??= getJson<Record<string, string>>(fetchFn, '/data/places/countries.json'));
		hit = Promise.all([getJson<PlaceFile>(fetchFn, cjk ? `/data/places-cjk/${key}.json` : `/data/places/${key}.json`), names])
			.then(([file, c]) => indexPlaces({ ...file, countries: c }))
			.catch((e) => {
				shards.delete(key);
				// A missing shard just means no place starts with that letter; the countries file is fine.
				if (String(e).includes('HTTP 404')) return { rows: [], countries: {} };
				// A failed countries load must not stick either: a long-lived server would fail every later search.
				if (countries === names) countries = null;
				throw e;
			});
		shards.set(key, hit);
	}
	return hit;
}

/**
 * Match tiers, best first: exact current name; exact former or other name; a prefix of any name
 * (ranked by population, so "lenin" finds Saint Petersburg before Leningradskaya); substring of the name.
 * Within a tier, larger population first.
 */
export function searchPlaces(index: PlaceIndex, query: string, limit = 8): PlaceHit[] {
	// With Chinese/Japanese characters, only they count: "東京 Japan" searches for 東京.
	const n = normalize(query);
	const q = hasCjk(n) ? cjkOnly(n) : n;
	if (!q) return [];
	const scored: { row: PlaceRow; tier: number; formerly: string | null; alsoKnownAs: string | null }[] = [];
	for (const row of index.rows) {
		let tier = -1;
		let formerly: string | null = null;
		let alsoKnownAs: string | null = null;
		const h = bestPrefix(row.nHistoric, q);
		const a = h < 0 ? bestPrefix(row.nAlt, q) : -1;
		if (row.nName === q) tier = 0;
		else if ((h >= 0 && row.nHistoric[h] === q) || (a >= 0 && row.nAlt[a] === q)) tier = 1;
		else if (row.nName.startsWith(q) || h >= 0 || a >= 0) tier = 2;
		else if (row.nName.includes(q)) tier = 3;
		if (tier < 0) continue;
		if (tier > 0 && !row.nName.startsWith(q)) {
			if (h >= 0) formerly = row.historic[h];
			else if (a >= 0) alsoKnownAs = row.alt[a];
		}
		scored.push({ row, tier, formerly, alsoKnownAs });
	}
	scored.sort((x, y) => x.tier - y.tier || y.row.pop - x.row.pop);
	return scored.slice(0, limit).map(({ row, formerly, alsoKnownAs }) => ({
		id: row.id,
		name: row.name,
		country: index.countries[row.country] ?? row.country,
		countryCode: row.country,
		admin1: row.admin1,
		alt: row.alt,
		lat: row.lat,
		lon: row.lon,
		tz: row.tz,
		formerly,
		alsoKnownAs
	}));
}

/** Index of the name that best matches a prefix: an exact match, else the shortest name starting with it. */
function bestPrefix(names: string[], q: string): number {
	let best = -1;
	for (let i = 0; i < names.length; i++) {
		if (names[i] === q) return i;
		if (names[i].startsWith(q) && (best < 0 || names[i].length < names[best].length)) best = i;
	}
	return best;
}

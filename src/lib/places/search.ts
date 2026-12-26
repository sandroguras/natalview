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
		id,
		name,
		country,
		admin1,
		lat,
		lon,
		tz,
		pop,
		historic,
		alt,
		nName: normalize(name),
		nAlt: alt.map(searchKey),
		nHistoric: historic.map(searchKey)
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

/** Normalize separators on both sides of a match, e.g. アル・アイン and 德拉·伊斯·梅尔汗. */
function searchKey(s: string): string {
	const n = normalize(s);
	return hasCjk(n) ? cjkOnly(n) : n;
}

const shards = new Map<string, Promise<PlaceIndex>>();
let countries: Promise<Record<string, string>> | null = null;

async function getJson<T>(fetchFn: typeof fetch, url: string): Promise<T> {
	const r = await fetchFn(url);
	if (!r.ok) throw new Error(`places: HTTP ${r.status} for ${url}`);
	return r.json() as Promise<T>;
}

// The map dictionaries include local spellings missing from the GeoNames search
// packs. Group those by the same key, without duplicating an existing place ID.
const aliasPacks = new Map<boolean, Promise<Map<string, PlaceTuple[]> | null>>();

const retryAliasesAt = new Map<boolean, number>();

function aliases(cjk: boolean, fetchFn: typeof fetch) {
	if ((retryAliasesAt.get(cjk) ?? 0) > Date.now()) return Promise.resolve(null);
	const cached = aliasPacks.get(cjk);
	if (cached) return cached;
	const pending = getJson<PlaceFile>(
		(url) => fetchFn(url, { signal: AbortSignal.timeout(3000) }),
		cjk ? '/data/map/aliases-cjk.json' : '/data/map/aliases.json'
	)
		.then((file) => {
			const groups = new Map<string, PlaceTuple[]>();
			for (const row of file.rows) {
				for (const key of new Set([...row[8], ...row[9]].map(cjk ? cjkShardKey : shardKey))) {
					const rows = groups.get(key) ?? [];
					rows.push(row);
					groups.set(key, rows);
				}
			}
			return groups;
		})
		.catch(() => {
			// The primary shard remains useful offline. Avoid repeating the timeout on every keystroke.
			retryAliasesAt.set(cjk, Date.now() + 10000);
			aliasPacks.delete(cjk);
			return null;
		});
	aliasPacks.set(cjk, pending);
	return pending;
}

function withAliases(rows: PlaceTuple[], extra: PlaceTuple[]): PlaceTuple[] {
	if (!extra.length) return rows;
	const byId = new Map(extra.map((row) => [row[0], row]));
	for (const row of rows) {
		const local = byId.get(row[0]);
		if (local) {
			row[8] = [...new Set([...row[8], ...local[8]])];
			row[9] = [...new Set([...row[9], ...local[9]])];
		}
		byId.delete(row[0]);
	}
	return rows.concat([...byId.values()]);
}

/** Loads the first-letter shard and its local spellings. No search string leaves the device. */
export function loadPlaces(query: string, fetchFn: typeof fetch = fetch): Promise<PlaceIndex> {
	const cjk = hasCjk(query);
	const key = cjk ? cjkShardKey(query) : shardKey(query);
	const cached = shards.get(key);
	if (cached) return cached;
	const names = (countries ??= getJson<Record<string, string>>(fetchFn, '/data/places/countries.json').catch(
		(error: unknown) => {
			countries = null;
			throw error;
		}
	));
	const url = cjk ? `/data/places-cjk/${key}.json` : `/data/places/${key}.json`;
	const base = fetchFn(url).then(async (r) => {
		if (r.status === 404) return [];
		if (!r.ok) throw new Error(`places: HTTP ${r.status}`);
		return ((await r.json()) as PlaceFile).rows;
	});
	const pending = Promise.all([base, names, aliases(cjk, fetchFn)])
		.then(([rows, c, groups]) => {
			if (!groups) shards.delete(key);
			return indexPlaces({ v: 1, countries: c, rows: withAliases(rows, groups?.get(key) ?? []) });
		})
		.catch((error: unknown) => {
			shards.delete(key);
			throw error;
		});
	shards.set(key, pending);
	return pending;
}

/**
 * Match tiers, best first: exact current name or spelling; exact former name; a prefix of any name
 * (ranked by population, so "lenin" finds Saint Petersburg before Leningradskaya); substring of the name.
 * Within a tier, larger population first.
 */
export function searchPlaces(index: PlaceIndex, query: string, limit = 8): PlaceHit[] {
	// With Chinese/Japanese characters, only they count: "東京 Japan" searches for 東京.
	const q = searchKey(query);
	const literal = query.trim().normalize('NFC').toLowerCase();
	if (!q) return [];
	const scored: { row: PlaceRow; tier: number; formerly: string | null; alsoKnownAs: string | null }[] = [];
	for (const row of index.rows) {
		let tier = -1;
		let formerly: string | null = null;
		let alsoKnownAs: string | null = null;
		const h = bestPrefix(row.nHistoric, q);
		const a = bestPrefix(row.nAlt, q);
		const exactAlias = a >= 0 && row.nAlt[a] === q;
		if (row.nName === q || exactAlias) tier = 0;
		else if (h >= 0 && row.nHistoric[h] === q) tier = 1;
		else if (row.nName.startsWith(q) || h >= 0 || a >= 0) tier = 2;
		else if (row.nName.includes(q)) tier = 3;
		if (tier < 0) continue;
		// Preserve exact accents and kana voicing before the population tie-break.
		if (
			tier === 0 &&
			(hasCjk(q) || literal !== q) &&
			[row.name, ...row.alt].some((n) => n.normalize('NFC').toLowerCase() === literal)
		)
			tier = -1;
		if (!row.nName.startsWith(q)) {
			if (h >= 0 && row.nHistoric[h] === q) formerly = row.historic[h];
			else if (exactAlias) alsoKnownAs = row.alt[a];
			else if (h >= 0) formerly = row.historic[h];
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

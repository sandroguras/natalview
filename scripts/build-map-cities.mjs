// Builds the cities the astrocartography map ranks: static/data/map/cities.json.
// From the city search's own data (static/data/places/, GeoNames, CC BY 4.0): every place of 300,000 people or more,
// once each, biggest first. A place within 15 km of a bigger one, or within 25 km of one three times its size, is
// part of it (a district such as the Bronx, a twin such as Howrah) and is left out, so a country's list names three
// different cities.
// Run: node scripts/build-map-cities.mjs (the result is committed; rerun after `npm run build:places`).
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';

const DIR = 'static/data/places';
const MIN_POP = 300_000;
const SAME_KM = 15;
const PART_KM = 25;
const PART_RATIO = 3;
/** GeoNames entries that are districts, not cities, placed where the 15 km rule can't catch them. */
const NOT_CITIES = new Set([
	11836117, // Suginami, a ward of Tokyo, recorded 70 km away in Ibaraki
	13580034 // Pravyi Bereh, the right bank of Mariupol
]);

const rows = new Map();
for (const f of readdirSync(DIR)) {
	if (!/^[0-9a-f]{4}\.json$/.test(f)) continue;
	for (const r of JSON.parse(readFileSync(`${DIR}/${f}`, 'utf8')).rows) if (r[7] >= MIN_POP && !NOT_CITIES.has(r[0])) rows.set(r[0], r);
}

const R = Math.PI / 180;
const km = (a, b) => {
	const h = Math.sin(((b[4] - a[4]) * R) / 2) ** 2 + Math.cos(a[4] * R) * Math.cos(b[4] * R) * Math.sin(((b[5] - a[5]) * R) / 2) ** 2;
	return 12742 * Math.asin(Math.sqrt(h));
};
const kept = [];
const part = (big, r) => { const d = km(big, r); return d < SAME_KM || (d < PART_KM && big[7] >= PART_RATIO * r[7]); };
for (const r of [...rows.values()].sort((a, b) => b[7] - a[7])) {
	const big = kept.find((k) => part(k, r));
	if (!big) kept.push(r);
	else if (process.env.VERBOSE) console.log(`${r[1]} (${r[2]}) is part of ${big[1]}`);
}

const r4 = (n) => Math.round(n * 1e4) / 1e4;
const cities = kept.map((r) => [r[0], r[1], r[2], r4(r[4]), r4(r[5]), r[7]]);
mkdirSync('static/data/map', { recursive: true });
writeFileSync('static/data/map/cities.json', JSON.stringify({ v: 1, cities }));
console.log(`${cities.length} cities (${rows.size - cities.length} parts of bigger ones left out)`);

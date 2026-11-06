// Builds static/data/places.json from GeoNames (CC BY 4.0). Run: npm run build:places
import { spawn } from 'node:child_process';
import { createWriteStream, existsSync, mkdirSync, rmSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { createInterface } from 'node:readline';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import * as OpenCC from 'opencc-js';

const BASE = 'https://download.geonames.org/export/dump/';
const CACHE = new URL('../.cache/geonames/', import.meta.url).pathname;
const LANGS = new Set((process.env.PLACE_LANGS ?? 'en,ru,uk,de,fr,es,it,pt,pl,ro,').split(','));
const LATIN_OR_CYRILLIC = /^[\p{Script=Latin}\p{Script=Cyrillic}\p{M}\s\-'’.()]+$/u;
const SKIP_LANGS = new Set(['link', 'post', 'iata', 'icao', 'faac', 'abbr', 'wkdt', 'unlc', 'fr_1793']);

async function download(file) {
	const path = CACHE + file;
	if (existsSync(path)) return path;
	console.log(`downloading ${file}…`);
	const res = await fetch(BASE + file);
	if (!res.ok) throw new Error(`${file}: HTTP ${res.status}`);
	await pipeline(Readable.fromWeb(res.body), createWriteStream(path));
	return path;
}

function lines(path, member) {
	const proc = member ? spawn('unzip', ['-p', path, member]) : spawn('cat', [path]);
	return createInterface({ input: proc.stdout, crlfDelay: Infinity });
}

// Must match src/lib/places/normalize.ts.
const fold = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/ß/g, 'ss').replace(/ı/g, 'i').replace(/[-'’‘`.,()]/g, ' ').replace(/\s+/g, ' ').trim();
// Chinese and Japanese names go to separate packs (static/data/places-cjk), loaded only for such input.
const CJK_LANGS = new Set(['zh', 'zh-CN', 'zh-Hans', 'zh-SG', 'zh-TW', 'zh-HK', 'zh-Hant', 'ja']);
// GeoNames often has Chinese names only in Traditional characters (紐約, 基輔): add the Simplified form too,
// so a visitor typing 纽约 finds New York. Build-time only (OpenCC dictionaries); nothing ships to the browser.
const toSimplifiedTw = OpenCC.Converter({ from: 'tw', to: 'cn' });
const toSimplifiedHk = OpenCC.Converter({ from: 'hk', to: 'cn' });
const CJK_CHAR = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u;
const NOT_CJK = /[^\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}ー]/gu;
// Must match cjkShardKey in src/lib/places/search.ts.
const cjkShardKey = (s) => 'c' + ((fold(s).replace(NOT_CJK, '').codePointAt(0) ?? 0) % 64).toString(16).padStart(2, '0');
mkdirSync(CACHE, { recursive: true });
const [cities, alternates, admin1File, countryFile] = await Promise.all(
	['cities1000.zip', 'alternateNamesV2.zip', 'admin1CodesASCII.txt', 'countryInfo.txt'].map(download)
);

const countries = {};
for await (const l of lines(countryFile)) {
	if (!l || l.startsWith('#')) continue;
	const c = l.split('\t');
	countries[c[0]] = c[4];
}
const admin1 = new Map();
for await (const l of lines(admin1File)) {
	const [code, name] = l.split('\t');
	admin1.set(code, name);
}

const rows = new Map();
for await (const l of lines(cities, 'cities1000.txt')) {
	const c = l.split('\t');
	if (c.length < 18) continue;
	rows.set(Number(c[0]), {
		id: Number(c[0]), name: c[1], country: c[8], admin1: admin1.get(`${c[8]}.${c[10]}`) ?? '',
		lat: Math.round(Number(c[4]) * 1e4) / 1e4, lon: Math.round(Number(c[5]) * 1e4) / 1e4,
		tz: c[17], pop: Number(c[14]) || 0, alt: new Map(), historic: new Map(), cjk: new Set()
	});
}
console.log(`${rows.size} cities`);

for await (const l of lines(alternates, 'alternateNamesV2.txt')) {
	const c = l.split('\t');
	const row = rows.get(Number(c[1]));
	if (!row) continue;
	const lang = c[2];
	const name = c[3];
	const historic = c[7] === '1';
	if (SKIP_LANGS.has(lang) || !name || name.length > 60) continue;
	if (CJK_LANGS.has(lang) && !historic && CJK_CHAR.test(name)) {
		row.cjk.add(name);
		row.cjk.add(toSimplifiedTw(name));
		row.cjk.add(toSimplifiedHk(name));
		continue;
	}
	const key = fold(name);
	if (!key || key === fold(row.name)) continue;
	// Only Latin and Cyrillic spellings: other scripts multiply the data without helping our English UI.
	if (!LATIN_OR_CYRILLIC.test(name)) continue;
	if (historic) row.historic.set(key, name);
	else if (LANGS.has(lang)) row.alt.set(key, name);
}

// Former names that GeoNames lacks or does not flag as historic (scripts/historic-names.json).
const extra = JSON.parse(await (await import('node:fs/promises')).readFile(new URL('./historic-names.json', import.meta.url), 'utf8'));
for (const [id, names] of Object.entries(extra)) {
	const row = rows.get(Number(id));
	if (!row || !Array.isArray(names)) continue;
	for (const n of names) row.historic.set(fold(n), n);
}

const all = [];
for (const r of rows.values()) {
	for (const k of r.historic.keys()) r.alt.delete(k);
	all.push([r.id, r.name, r.country, r.admin1, r.lat, r.lon, r.tz, r.pop, [...r.alt.values()], [...r.historic.values()]]);
}

// One shard per first character of any searchable name, so typing loads only the shard it needs.
export const shardKey = (s) => fold(s).codePointAt(0).toString(16).padStart(4, '0');
const shards = new Map();
for (const row of all) {
	const keys = new Set([row[1], ...row[8], ...row[9]].filter((n) => fold(n)).map(shardKey));
	for (const k of keys) {
		if (!shards.has(k)) shards.set(k, []);
		shards.get(k).push(row);
	}
}
const dir = new URL('../static/data/places/', import.meta.url).pathname;
rmSync(dir, { recursive: true, force: true });
mkdirSync(dir, { recursive: true });
for (const [k, list] of shards) await writeFile(`${dir}${k}.json`, JSON.stringify({ v: 1, countries: {}, rows: list }));
await writeFile(`${dir}countries.json`, JSON.stringify(countries));
console.log(`wrote ${all.length} places into ${shards.size} shards in static/data/places/`);

// Chinese/Japanese packs: the same row layout, with the Latin name (so share-link slugs stay Latin) and
// the zh/ja names as the searchable alternates.
const cjkShards = new Map();
let cjkRows = 0;
for (const r of rows.values()) {
	if (!r.cjk.size) continue;
	cjkRows++;
	const row = [r.id, r.name, r.country, r.admin1, r.lat, r.lon, r.tz, r.pop, [...r.cjk], []];
	for (const k of new Set([...r.cjk].map(cjkShardKey))) {
		if (!cjkShards.has(k)) cjkShards.set(k, []);
		cjkShards.get(k).push(row);
	}
}
const cjkDir = new URL('../static/data/places-cjk/', import.meta.url).pathname;
rmSync(cjkDir, { recursive: true, force: true });
mkdirSync(cjkDir, { recursive: true });
for (const [k, list] of cjkShards) await writeFile(`${cjkDir}${k}.json`, JSON.stringify({ v: 1, countries: {}, rows: list }));
console.log(`wrote ${cjkRows} places with Chinese/Japanese names into ${cjkShards.size} packs in static/data/places-cjk/`);

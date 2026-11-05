// Copies the Swiss Ephemeris WASM and its bundled ephemeris data into static/sweph/ so the site can serve them.
import { copyFileSync, mkdirSync } from 'node:fs';

const from = new URL('../node_modules/swisseph-wasm/wasm/', import.meta.url);
const to = new URL('../static/sweph/', import.meta.url);
mkdirSync(to, { recursive: true });
for (const f of ['swisseph.wasm', 'swisseph.data']) copyFileSync(new URL(f, from), new URL(f, to));
console.log('copied swisseph.wasm and swisseph.data to static/sweph/');

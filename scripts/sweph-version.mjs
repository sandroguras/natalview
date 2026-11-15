// The Swiss Ephemeris files' version: a short hash of their contents. They are served from /sweph/<version>/,
// so the browser can keep them for a year (vercel.json) and a new swisseph-wasm release gets a new address.
// Shared by scripts/copy-sweph.mjs (where the files go) and vite.config.ts (where the page looks for them).
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

export const SWEPH_FILES = ['swisseph.wasm', 'swisseph.data'];
export const SWEPH_SOURCE = new URL('../node_modules/swisseph-wasm/wasm/', import.meta.url);

/** @returns {string} */
export function swephVersion() {
	const hash = createHash('sha256');
	for (const f of SWEPH_FILES) hash.update(readFileSync(new URL(f, SWEPH_SOURCE)));
	return hash.digest('hex').slice(0, 10);
}

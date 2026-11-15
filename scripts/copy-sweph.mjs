// Copies the Swiss Ephemeris WASM and its bundled ephemeris data into static/sweph/<version>/ so the site can
// serve them (the version is a hash of the files: see scripts/sweph-version.mjs).
import { copyFileSync, mkdirSync, rmSync } from 'node:fs';
import { SWEPH_FILES, SWEPH_SOURCE, swephVersion } from './sweph-version.mjs';

const root = new URL('../static/sweph/', import.meta.url);
const version = swephVersion();
const to = new URL(`${version}/`, root);
// Only the current version: an older copy (or the files from before versioning) would be published too.
rmSync(root, { recursive: true, force: true });
mkdirSync(to, { recursive: true });
for (const f of SWEPH_FILES) copyFileSync(new URL(f, SWEPH_SOURCE), new URL(f, to));
console.log(`copied ${SWEPH_FILES.join(' and ')} to static/sweph/${version}/`);

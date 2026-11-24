// Builds the world outline the astrocartography map is drawn on: static/data/world.json.
// Natural Earth land and country borders at 1:110m (public domain), from the world-atlas package (ISC), as SVG path
// data in the map's plain projection: x = longitude, y = −latitude, in degrees, one decimal (about 10 km).
// Run: node scripts/build-world.mjs (the result is committed; rerun only to change the outline).
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { feature, mesh } from 'topojson-client';

const require = createRequire(import.meta.url);
const topo = JSON.parse(readFileSync(require.resolve('world-atlas/countries-110m.json'), 'utf8'));

const r = (n) => Math.round(n * 10) / 10;
/** One ring or line as path data, skipping repeated points after rounding. */
function path(coords, close) {
	let out = '';
	let last = '';
	for (const [lon, lat] of coords) {
		const p = `${r(lon)} ${r(-lat)}`;
		if (p === last) continue;
		out += (out ? 'L' : 'M') + p;
		last = p;
	}
	return out + (close ? 'Z' : '');
}

/**
 * A ring that crosses the 180° meridian jumps from one edge of the map to the other, which draws a stroke across the
 * world. Its longitudes are made continuous instead (past ±180), and a copy shifted by 360° fills the other edge;
 * the map's frame cuts both.
 */
function unwrap(ring) {
	const out = [ring[0]];
	for (let i = 1; i < ring.length; i++) {
		let lon = ring[i][0];
		const prev = out[i - 1][0];
		while (lon - prev > 180) lon -= 360;
		while (lon - prev < -180) lon += 360;
		out.push([lon, ring[i][1]]);
	}
	const lons = out.map((p) => p[0]);
	if (Math.max(...lons) > 180) return [out, out.map(([lon, lat]) => [lon - 360, lat])];
	if (Math.min(...lons) < -180) return [out, out.map(([lon, lat]) => [lon + 360, lat])];
	return [out];
}

const land = feature(topo, topo.objects.land);
const geoms = land.type === 'FeatureCollection' ? land.features.map((f) => f.geometry) : [land.geometry];
const polys = geoms.flatMap((g) => (g.type === 'MultiPolygon' ? g.coordinates : [g.coordinates]));
const landPath = polys.flatMap((poly) => poly.flatMap((ring) => unwrap(ring).map((r) => path(r, true)))).join('');

// Borders between countries only (not coasts), as lines.
const borders = mesh(topo, topo.objects.countries, (a, b) => a !== b);
const borderPath = borders.coordinates.flatMap((line) => unwrap(line).map((l) => path(l, false))).join('');

const out = { source: 'Natural Earth 1:110m via world-atlas 2.0.2', land: landPath, borders: borderPath };
writeFileSync('static/data/world.json', JSON.stringify(out));
console.log(`static/data/world.json: ${(JSON.stringify(out).length / 1024).toFixed(1)} KB`);

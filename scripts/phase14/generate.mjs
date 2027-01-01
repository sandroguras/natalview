// Keep the historical NASA fixture intact for comparisons and extended dates.
import { findEclipses } from 'sizuste-ephemeris';
import { readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import catalog from '../phase6/maxima.json' with { type: 'json' };
const codes = { partial: 'P', total: 'T', annular: 'A', hybrid: 'H', penumbral: 'N' };
const output = {};
for (const key of ['SE', 'LE']) {
	const events = findEclipses(2415020.5, 2488434.5, key === 'SE' ? 'solar' : 'lunar');
	const rows = events.map(({ jdTT, type }) => [Math.round((jdTT - 2451545) * 86400000) / 1000, codes[type]]);
	const yearStart = (s) => 2451545 + s / 86400;
	const old = catalog[key].filter(([s]) => yearStart(s) >= 2415020.5 && yearStart(s) < 2488434.5);
	assert.equal(rows.length, old.length);
	for (const [i, [time, type]] of rows.entries()) {
		assert.equal(type, old[i][1]);
		assert.ok(Math.abs(time - old[i][0]) < (key === 'SE' ? 1 : 16));
	}
	output[key] = [
		...catalog[key].filter(([s]) => yearStart(s) < 2415020.5),
		...rows,
		...catalog[key].filter(([s]) => yearStart(s) >= 2488434.5)
	];
}
const file = new URL('./maxima.json', import.meta.url);
const data = JSON.stringify(output) + '\n';
if (process.argv.includes('--write')) writeFileSync(file, data);
else {
	const stored = JSON.parse(readFileSync(file, 'utf8'));
	assert.deepEqual(Object.keys(stored), Object.keys(output));
	for (const key of Object.keys(output)) {
		assert.equal(stored[key].length, output[key].length);
		for (const [i, [s, type]] of output[key].entries()) {
			const [time, code] = stored[key][i];
			assert.equal(type, code);
			// The floating point minimum can fall on opposite sides of a millisecond
			// rounding boundary on different CPUs. Compare integer ticks within one
			// unit of the stored precision. Extended catalog entries must be exact.
			const jd = 2451545 + s / 86400;
			const tolerance = jd >= 2415020.5 && jd < 2488434.5 ? 1 : 0;
			assert.equal(Math.round(time * 1000) / 1000, time);
			assert.ok(
				Math.abs(Math.round(s * 1000) - Math.round(time * 1000)) <= tolerance,
				`${key} entry ${i}: expected ${s}, got ${time}`
			);
		}
	}
}

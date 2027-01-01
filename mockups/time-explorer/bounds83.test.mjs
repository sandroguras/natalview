import test from 'node:test';
import assert from 'node:assert/strict';
import Swiss from 'swisseph-wasm';
import { tables83, at83, export83 } from './bounds83.mjs';
import { distribute83, validate83 } from './distribute83.mjs';
import { zodiac82 } from './primary82.mjs';
const sw = new Swiss();
await sw.initSwissEph();
const birth = 2451545;
for (const [name, table] of Object.entries(tables83)) {
	test(name + ' table covers each sign exactly once', () => {
		validate83(table);
		assert.deepEqual(
			[2, 3, 4, 5, 6].map((id) => table.flat().reduce((sum, [i, n]) => sum + (i === id ? n : 0), 0)),
			name === 'Egyptian' ? [76, 82, 66, 79, 57] : [79, 83, 67, 75, 56]
		);
	});
	for (const direction of ['direct', 'converse'])
		for (const key of ['ptolemy', 'naibod']) {
			test([name, direction, key, 'Swiss Ascendant crosses each bound at the reported date'].join(' '), () => {
				for (const [lat, lng] of [
					[51.5, 0],
					[-32, 125],
					[65, 15],
					[-65, -120],
					[0, 95]
				]) {
					const ramc = sw.sidtime(birth) * 15 + lng;
					const rows = distribute83({
						birth,
						lat,
						ramc,
						obliquity: sw.calc_ut(birth, -1, 2)[0],
						zodiac: zodiac82,
						table,
						direction,
						key
					});
					const asc = (t) =>
						sw.houses_ex(
							birth,
							2,
							lat,
							lng +
								(((direction === 'direct' ? 1 : -1) * (t - birth)) / 365.2422) *
									(key === 'naibod' ? 0.98564736 : 1),
							'E'
						).ascmc[0];
					rows.forEach((r, i) => {
						const mid = asc((r.start + r.end) / 2);
						assert.equal(Math.floor(mid / 30), r.sign);
						assert.ok(mid % 30 >= r.from && mid % 30 < r.to);
						if (i) {
							const lon = r.sign * 30 + (direction === 'direct' ? r.from : r.to);
							const delta = (t) => ((asc(t) - lon + 540) % 360) - 180;
							assert.ok(Math.abs(delta(r.start)) < 1e-6);
							assert.equal(delta(r.start - 1 / 86400) < 0, direction === 'direct');
							assert.equal(delta(r.start + 1 / 86400) > 0, direction === 'direct');
						}
						assert.equal(at83(rows, r.start), i);
					});
				}
			});
		}
}
test('cursor clipping and export identify each system', () => {
	const row = { start: 1, end: 2, sign: 0, ruler: 5, from: 0, to: 6, arcStart: 0, arcEnd: 1 };
	assert.equal(at83([row], 2), 0);
	assert.equal(at83([row], 3), -1);
	const result = export83(
		{ Egyptian: [row], Ptolemaic: [row] },
		'Direct',
		'Naibod',
		{ 5: 'Jupiter' },
		['Aries'],
		String
	);
	assert.deepEqual(
		result.slice(1).map((r) => r[0]),
		['Egyptian', 'Ptolemaic']
	);
	assert.deepEqual(result[1].slice(1, 7), ['Direct', 'Naibod', 'Aries', 0, 6, 'Jupiter']);
});

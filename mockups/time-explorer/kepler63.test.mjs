import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compare63, radii63 } from './kepler63.mjs';
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-10);
test('inverse ratio of inradius to circumradius for each solid, Earth at 1 AU', () => {
	const [mer, ven, earth, mars, jup, sat] = radii63();
	const phi = (Math.sqrt(5) + 1) / 2;
	near(ven / mer, Math.sqrt(3));
	near(earth / ven, (Math.sqrt(1 + phi ** 2) * Math.sqrt(3)) / (1 + phi));
	near(earth, 1);
	near(mars / earth, earth / ven);
	near(jup / mars, 3);
	near(sat / jup, Math.sqrt(3));
});
test('pinning any planet rescales the entire nest', () => {
	const reference = radii63();
	for (let i = 0; i < 6; i++) {
		const fitted = radii63(i, 2.54);
		near(fitted[i], 2.54);
		fitted.forEach((d, k) => near(d / reference[k], 2.54 / reference[i]));
	}
	for (const i of [-1, 6, 2.1]) assert.throws(() => radii63(i), RangeError);
	assert.throws(() => radii63(2, 0), RangeError);
});
test('chart date drives true heliocentric positions and signed CSV differences', () => {
	const ids = [],
		sw = {
			calc_ut(jd, id, flags) {
				assert.equal(jd, 2451545);
				assert.equal(flags, 26);
				ids.push(id);
				return [id * 20, 0, id === 14 ? 0.98 : id];
			}
		};
	const a = compare63(sw, 2451545);
	assert.deepEqual(ids, [2, 3, 14, 4, 5, 6]);
	near(a.delta[2], 100 * (1 / 0.98 - 1));
	assert.ok(a.delta[0] < 0);
	assert.equal(a.cells[3][0], 'Earth');
	assert.equal(a.cells[3][4], '280.00000');
	const b = compare63(sw, 2451545, 4);
	near(b.delta[4], 0);
	assert.equal(b.cells[1][5], 'Jupiter');
	assert.throws(() => compare63({ calc_ut: () => [0, 0, 0] }, 2451545), RangeError);
});

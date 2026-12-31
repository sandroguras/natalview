import test from 'node:test';
import assert from 'node:assert/strict';
import Swiss from 'swisseph-wasm';
import { frame82, arc82, dial82 } from './angles82.mjs';
import { primary82, zodiac82 } from './primary82.mjs';
const sw = new Swiss();
await sw.initSwissEph();
const birth = 2451545;
// Houlding, An Easy Introduction to Primary Directions pp. 12–14.
// Compare rounded intermediate angles only, using a synthetic epoch.
test('published oblique ascension example and Naibod table', () => {
	const directed = (ramc, ra, dec) =>
		primary82({ birth, lat: 48, ramc, bodies: [{ id: 4, ra, dec }], key: 'naibod' }).events.find(
			(e) => e.angle === 'AC'
		);
	const modern = directed(306, 104 + 11 / 60, 22.85);
	assert.equal(modern.direction, 'direct');
	assert.equal(arc82(modern.arc), '40°17′');
	const historical = directed(270 + 35 + 58 / 60, 76 + 16 / 60, 0);
	assert.equal(arc82(historical.arc), '40°18′');
	assert.ok(Math.abs(historical.jd - birth - 40 * 365.2422 - 324 - 7 / 24) < 0.5);
});
test('Swiss horizontal coordinates confirm natal directions in both hemispheres', () => {
	for (const [lat, lng] of [
		[-34, 151],
		[51, -0.12],
		[69, 23]
	]) {
		const f = frame82(sw, birth, lat, lng, null);
		assert.ok(Math.abs(f.ramc - sw.houses_ex(birth, 2, lat, lng, 'E').ascmc[2]) < 1e-7);
		const { events, polar } = primary82({ ...f, key: 'ptolemy' });
		assert.ok(events.length > 10);
		if (lat === 69) assert.ok(polar.length);
		for (const e of events) {
			const longitude = lng + (e.direction === 'direct' ? 1 : -1) * e.arc;
			const horiz = sw.azalt(birth, 0, [longitude, lat, 0], 0, 15, sw.calc_ut(birth, e.id, 2));
			if (['AC', 'DC'].includes(e.angle)) {
				assert.ok(Math.abs(horiz.trueAltitude) < 1e-5);
				assert.equal(horiz.azimuth > 180, e.angle === 'AC');
			} else {
				assert.ok(Math.abs(Math.sin((horiz.azimuth * Math.PI) / 180)) < 1e-5);
			}
		}
	}
});
test('zodiacal coordinates match Swiss zero latitude rotation', () => {
	const f = frame82(sw, birth, 0, 0, zodiac82);
	for (const { id, ra, dec } of f.bodies) {
		const [lon] = sw.calc_ut(birth, id, 2);
		const alt = sw.azalt(birth, 0, [ra - f.ramc, 0, 0], 0, 15, [lon, 0, 1]).trueAltitude;
		assert.ok(Math.abs(90 - alt - Math.abs(dec)) < 1e-5);
	}
	assert.equal(frame82(sw, birth, '', 0, null), null);
});
test('dial uses opposite sweeps and carries rounded minutes', () => {
	assert.equal(arc82(2.99999), '3°00′');
	for (const direction of ['direct', 'converse']) {
		const svg = dial82({ arc: 90, direction });
		assert.ok(svg.includes('rotate(' + (direction === 'direct' ? 90 : -90) + ' 80 80)'));
	}
});

import test from 'node:test';
import assert from 'node:assert/strict';
import SwissEph from 'swisseph-wasm';
import { traditionPanel16, horizontal16, rise16, zodiac16, zodiacModes16, traditions16 } from './traditions.mjs';
const sw = new SwissEph();
await sw.initSwissEph();
test('sidereal views require a valid ayanamsa and physical projections stay independent', () => {
	for (const kind of traditions16) {
		assert.equal(zodiac16({ kind, zodiac16: 'Tropical' }), 'Lahiri');
		assert.equal(zodiac16({ kind, zodiac16: 'Raman' }), 'Raman');
	}
	for (const kind of ['Cylinder', 'Daily ephemeris', 'Eye', 'Chart waves'])
		assert.equal(zodiac16({ kind, zodiac16: 'Lahiri' }), 'Lahiri');
	assert.equal(zodiac16({ kind: 'Wheel', zodiac16: 'constructor' }), 'Tropical');
	assert.equal(zodiac16({ kind: 'Horizon', zodiac16: 'Raman' }), 'Tropical');
	assert.equal(zodiac16({ kind: 'Wheel', zodiac16: 'Fagan-Bradley' }), 'Fagan-Bradley');
	const sun = sw.calc_ut(2451545, 0, 258)[0];
	for (const [k, v] of Object.entries(zodiacModes16)) {
		if (k === 'Tropical') continue;
		sw.set_sid_mode(v, 0, 0);
		const sid = sw.calc_ut(2451545, 0, 258 | 65536)[0];
		assert.ok(Math.abs(sun - sid - sw.get_ayanamsa_ut(2451545)) < 0.01);
		assert.equal(sw.calc_ut(2451545, 0, 258)[0], sun);
	}
});
test('azimuth starts at north, and the winter noon Sun lies south of Greenwich', () => {
	const sky = horizontal16(sw, 2451545, [0, 51.5, 0]);
	assert.equal(sky.length, 10);
	assert.ok(Math.abs(sky[0].az - 180) < 2);
	assert.ok(Math.abs(sky[0].alt - 15.5) < 1);
});
test('horizon events are chronological and omit circumpolar crossings', () => {
	const t = 2451544.5;
	for (const lat of [0, 85]) {
		const events = rise16(sw, t, [0, lat, 0]);
		assert.ok(events.every((e, i) => e.t > t && e.t <= t + 1 && (!i || e.t >= events[i - 1].t)));
		assert.deepEqual(
			events.filter((e) => !e.i).map((e) => e.action),
			lat ? ['culminates'] : ['rises', 'culminates', 'sets']
		);
	}
});

test('Indian chart layouts retain the division and use a fixed sign grid without a location', () => {
	const index = (x) => Math.floor((x % 360) / 30);
	const env = {
		core: { signOf: index, navamsaSign: (x) => index(9 * x) },
		points: Array.from({ length: 13 }, (_, i) => ({ lon: 40 + i, speed: -1 })),
		names: ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'],
		colors: [],
		glyph: [],
		theme: { metal: '#123456' },
		degrees: String,
		signNames: Array.from({ length: 12 }, (_, i) => 'Sign ' + i)
	};
	for (const kind of ['Rashi', 'Navamsa']) {
		for (const asc of [null, 0, 40]) {
			let input;
			const html = traditionPanel16(
				{ kind, north27: true },
				{
					...env,
					asc,
					square: (args) => {
						input = args;
						return '';
					}
				}
			);
			assert.equal(input.north, asc !== null);
			assert.equal(input.division, kind === 'Rashi' ? 'D1' : 'D9');
			assert.equal(input.lagna, asc === null ? null : index(asc * (kind === 'Rashi' ? 1 : 9)));
			assert.equal(input.planets.length, 9);
			assert.equal(input.planets[0].sign, kind === 'Rashi' ? 1 : 0);
			assert.equal(input.planets[0].retro, true);
			assert.equal(html.includes('Add a location'), asc === null);
		}
	}
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import Swiss from 'swisseph-wasm';
import { east33 } from './east33.mjs';
import { rising32 } from './rising32.mjs';
const sw = new Swiss();
await sw.initSwissEph();
sw.set_sid_mode(1, 0, 0);
const gap = (a, b) => Math.abs(((a - b + 540) % 360) - 180);
test('east intersection agrees with Swiss Ascendant and remains on the physical horizon across zodiacs', () => {
	for (const lat of [-60, -27, 0, 51.50813645, 65])
		for (const lng of [-172, -0.128, 125])
			for (const t of [2451545, 2461400.125]) {
				const tropical = east33(sw, t, lat, lng, 0);
				for (const flags of [0, 65536]) {
					const view = east33(sw, t, lat, lng, flags);
					const asc = sw.houses_ex(t, 2 | flags, lat, lng, 'E').ascmc[0];
					assert.ok(gap(view.longitude, asc) < 0.001);
					assert.ok(view.asc.az >= 0 && view.asc.az <= 180);
					assert.ok(Math.abs(view.asc.alt) < 1e-8);
					assert.ok(gap(view.asc.az, tropical.asc.az) < 1e-8);
				}
				for (let i = 0; i < 360; i += 13) {
					const a = sw.azalt(t, 0, [lng, lat, 0], 0, 15, [i, 0, 1]);
					assert.ok(gap(a.azimuth + 180, tropical.belt[i].az) < 1e-7);
					assert.ok(Math.abs(a.trueAltitude - tropical.belt[i].alt) < 1e-7);
				}
			}
});
test('every dial ingress moves the east marker into the requested sign', () => {
	for (const flags of [0, 65536]) {
		const rows = rising32(2451545, 51.5, (t) => sw.houses_ex(t, 2 | flags, 51.5, 0, 'E').ascmc[0]);
		for (const row of rows) {
			const { longitude } = east33(sw, row.at + 1 / 86400, 51.5, 0, flags);
			assert.equal(Math.floor(longitude / 30), row.index);
		}
	}
});
test('missing and invalid coordinates are rejected', () => {
	for (const lat of [null, NaN, -90, 91]) assert.equal(east33(sw, 2451545, lat, 0, 0), null);
});

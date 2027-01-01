import { test } from 'node:test';
import assert from 'node:assert/strict';
import Swiss from 'swisseph-wasm';
import { catalog23 } from './stars23.mjs';
import { locate23 } from './starPanel23.mjs';
test('bundled named catalogue resolves by designation and agrees with engine magnitudes', async () => {
	const sw = new Swiss();
	await sw.initSwissEph();
	const stars = catalog23(sw.SweModule.FS.readFile('/sweph/sefstars.txt', { encoding: 'utf8' }));
	if (sw.catalogue === 'HYG 4.1') {
		const { default: hyg } = await import('../../scripts/phase10/stars.json', { with: { type: 'json' } });
		assert.equal(stars.length, 566);
		assert.deepEqual(stars.map((s) => s.id).sort(), Object.keys(hyg).sort());
		for (const star of stars) assert.equal(star.mag, hyg[star.id][1]);
	} else assert.equal(stars.length, 520);
	for (const entry of stars) {
		const star = locate23(sw, entry, 2451545, 2);
		assert.ok(star.lon >= 0 && star.lon < 360 && Math.abs(star.lat) <= 90);
		assert.equal(star.mag, sw.fixstar2_mag(',' + star.id));
	}
});

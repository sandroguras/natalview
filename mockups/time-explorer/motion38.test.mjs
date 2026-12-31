import { test } from 'node:test';
import assert from 'node:assert/strict';
import Swiss from 'swisseph-wasm';
import { retroCycles } from './cycles.mjs';
import { scene38, stations38, graph38 } from './motion38.mjs';
const sw = new Swiss();
await sw.initSwissEph();
const position = (t, i) => ({ speed: sw.calc_ut(t, i, 258)[3] });
test('reference ellipses go through current bodies and rays agree with true geocentric longitude', () => {
	for (const t of [2451545, 2461405])
		for (let i = 2; i <= 9; i++) {
			const view = scene38(sw, t, i);
			for (const key of ['earth', 'planet']) {
				const path = view[key + 'Path'];
				assert.ok(path.flat().every(Number.isFinite));
				for (const point of [path[0], path.at(-1)])
					assert.ok(Math.hypot(...point.map((q, k) => q - view[key][k])) < 1e-10);
			}
			for (const { earth, planet, jd } of view.fans) {
				const lon = (Math.atan2(planet[1] - earth[1], planet[0] - earth[0]) * 180) / Math.PI;
				assert.ok(Math.abs(((lon - sw.calc_ut(jd, i, 18)[0] + 540) % 360) - 180) < 0.001);
			}
		}
});
test('station navigation brackets all eight planets and lands on opposite directions', () => {
	for (let i = 2; i <= 9; i++) {
		const [a, b] = stations38(2451545, i, position, retroCycles);
		assert.ok(a.jd < 2451545 && b.jd > 2451545);
		for (const e of [a, b]) {
			assert.equal(position(e.jd + 0.001, i).speed < 0, e.retro);
			assert.notEqual(position(e.jd - 0.001, i).speed < 0, e.retro);
		}
	}
});
test('graph picks exact conjunctions ahead of nearby daily samples and never links across zero', () => {
	const segments = [];
	const ctx = {
		scale() {},
		save() {},
		restore() {},
		beginPath() {},
		moveTo() {},
		lineTo(x, y) {
			if (this.strokeStyle === 'green') segments.push([x, y]);
		},
		stroke() {},
		fill() {},
		arc() {},
		fillText() {},
		rect() {},
		clip() {},
		setLineDash() {}
	};
	const canvas = { clientWidth: 448, clientHeight: 405, getContext: () => ctx };
	const event = { jd: 5.01, target: 0 };
	const hit = graph38(canvas, {
		start: 0,
		end: 10,
		t: 5,
		tracks: new Map([
			[
				2,
				[
					{ jd: 3, lon: 359 },
					{ jd: 4, lon: 1 },
					{ jd: 5, lon: 3 }
				]
			]
		]),
		events: [event],
		targets: [3],
		glyphs: ['', '', 'M'],
		colors: ['', '', 'green'],
		id: 2,
		dark: true,
		signs: [],
		label: String,
		lon: 3
	});
	assert.deepEqual(segments, [[226, 376]]);
	assert.equal(hit(226, 376).event, event);
	assert.equal(hit(186, 378).jd, 4);
	assert.equal(hit(55, 48), null);
});
test('repeated previous and next commands leave a station instead of revisiting it', () => {
	for (const i of [2, 3, 4, 9]) {
		for (const turn of stations38(2451545, i, position, retroCycles).slice(0, 2)) {
			const [before, after, current] = stations38(turn.jd + 1 / 1440, i, position, retroCycles);
			assert.ok(Math.abs(current.jd - turn.jd) < 1 / 1440);
			assert.ok(before.jd < turn.jd - 1 && after.jd > turn.jd + 1);
		}
	}
});

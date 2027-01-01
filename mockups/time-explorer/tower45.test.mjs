// tower45.test.mjs: run with node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import { layout45, radius45, sample45, tower45 } from './tower45.mjs';

const YEAR = 365.2425;
const makeDays = (n, minutes = (i) => 720 + 240 * Math.sin((i / YEAR) * Math.PI * 2)) =>
	Array.from({ length: n }, (_, i) => ({ jd: 2450000 + i, age: i / YEAR, minutes: minutes(i) }));

// Records drawing calls and rejects bad numbers, as a real canvas would for radii.
function fakeCanvas(w = 390, h = 600) {
	const calls = [];
	const state = {};
	const gradient = { addColorStop() {} };
	const ctx = new Proxy(state, {
		get(target, key) {
			if (key in target) return target[key];
			return (...args) => {
				for (const a of args) {
					if (typeof a === 'number') assert.ok(Number.isFinite(a), `${String(key)} got ${a}`);
				}
				if (key === 'ellipse') assert.ok(args[2] >= 0 && args[3] >= 0);
				if (key === 'arc') assert.ok(args[2] >= 0);
				calls.push({ key, args, stroke: target.strokeStyle });
				return String(key).startsWith('create') ? gradient : undefined;
			};
		}
	});
	return { clientWidth: w, clientHeight: h, width: 0, height: 0, calls, getContext: () => ctx };
}

const base = {
	roll: 25,
	tilt: 20,
	dark: true,
	selected: -1,
	hover: -1,
	land: [
		[
			[-10, 36],
			[0, 44],
			[12, 45],
			[28, 41]
		]
	],
	lat: 41.7,
	lng: 44.8
};
const ellipses = (canvas) => canvas.calls.filter((c) => c.key === 'ellipse');
const labels = (canvas) => canvas.calls.filter((c) => c.key === 'fillText').map((c) => c.args[0]);

test('one day draws a selectable ring', () => {
	const canvas = fakeCanvas();
	const hit = tower45(canvas, { ...base, days: makeDays(1), selected: 0 });
	const g = layout45(390, 600, 20, 1);
	assert.equal(g.height, 0);
	assert.equal(hit(g.cx, g.y(0)), 0);
	assert.equal(hit(2, 2), -1);
	assert.ok(ellipses(canvas).length >= 3);
});

test('every day across 27 years can be selected', () => {
	const n = Math.round(27 * YEAR);
	const canvas = fakeCanvas();
	const hit = tower45(canvas, { ...base, days: makeDays(n), selected: 5000, hover: 20 });
	const g = layout45(390, 600, 20, n);
	let misses = 0;
	for (let i = 0; i < n; i++) if (hit(g.cx, g.y(i)) !== i) misses++;
	assert.equal(misses, 0);
	assert.deepEqual(labels(canvas), ['0', '10', '20']);
});

test('the longest span stays bounded and every day remains addressable', () => {
	const n = 146100;
	const canvas = fakeCanvas(900, 700);
	const hit = tower45(canvas, { ...base, days: makeDays(n) });
	const g = layout45(900, 700, 20, n);
	let misses = 0;
	for (let i = 0; i < n; i++) if (hit(g.cx, g.y(i)) !== i) misses++;
	assert.equal(misses, 0);
	assert.ok(ellipses(canvas).length <= 800 * 3);
	const shown = labels(canvas);
	assert.ok(shown.length >= 3 && shown.length <= 30);
});

test('hits clamp near the ends and miss outside the tower', () => {
	const n = 1000;
	const hit = tower45(fakeCanvas(), { ...base, days: makeDays(n) });
	const g = layout45(390, 600, 20, n);
	assert.equal(hit(g.cx, g.base + 5), 0);
	assert.equal(hit(g.cx, g.base - g.height - 5), n - 1);
	assert.equal(hit(g.cx + g.R + 25, g.y(500)), -1);
	assert.equal(hit(g.cx, 599), -1);
	assert.equal(hit(NaN, 20), -1);
});

test('sampling is even, unique and keeps both ends', () => {
	assert.deepEqual(sample45(3), [0, 1, 2]);
	for (const n of [800, 801, 9862, 146100]) {
		const s = sample45(n);
		assert.equal(s.length, 800);
		assert.equal(new Set(s).size, 800);
		assert.equal(s[0], 0);
		assert.equal(s.at(-1), n - 1);
		const gaps = s.slice(1).map((v, i) => v - s[i]);
		assert.ok(Math.max(...gaps) - Math.min(...gaps) <= 1);
	}
});

test('longer days are wider and form clear waists', () => {
	assert.ok(radius45(960, 100) > radius45(480, 100) * 1.6);
	assert.ok(radius45(0, 100) > 0);
	assert.ok(Math.abs(radius45(1440, 100) - 100) < 1e-9);
	assert.equal(radius45(null, 100), radius45(undefined, 100));
});

test('unknown daylight draws safely, alone or as a gap', () => {
	for (const days of [makeDays(400, () => null), makeDays(400, (i) => (i > 100 && i < 200 ? null : 720))]) {
		const hit = tower45(fakeCanvas(), { ...base, days, selected: 150 });
		const g = layout45(390, 600, 20, 400);
		assert.equal(hit(g.cx, g.y(150)), 150);
	}
});

test('the tower fits supported widths, tilts and both themes', () => {
	const days = makeDays(3000, () => 1440);
	for (const w of [230, 390, 900]) {
		for (const tilt of [15, 20, 80]) {
			for (const dark of [true, false]) {
				const canvas = fakeCanvas(w, 420);
				tower45(canvas, { ...base, days, tilt, dark, lat: -33 });
				for (const {
					args: [x, y, rx, ry]
				} of ellipses(canvas)) {
					assert.ok(x - rx >= 0 && x + rx <= w);
					assert.ok(y - ry >= 0 && y + ry <= 420);
				}
			}
		}
	}
});

test('selection adds one rose ring at the chosen day', () => {
	const canvas = fakeCanvas();
	tower45(canvas, { ...base, days: makeDays(2000), selected: 1200 });
	const rose = canvas.calls.filter((c) => c.key === 'stroke' && c.stroke === 'rgba(255,118,158,1)');
	assert.equal(rose.length, 1);
	const y = layout45(390, 600, 20, 2000).y(1200);
	assert.ok(Math.abs(ellipses(canvas).at(-1).args[1] - y) < 1e-9);
});

test('backing size follows DPR while hits stay in CSS pixels', () => {
	const before = Object.getOwnPropertyDescriptor(globalThis, 'devicePixelRatio');
	Object.defineProperty(globalThis, 'devicePixelRatio', { value: 2, configurable: true });
	try {
		const canvas = fakeCanvas(300, 500);
		const hit = tower45(canvas, { ...base, days: makeDays(50) });
		assert.deepEqual([canvas.width, canvas.height], [600, 1000]);
		assert.equal(hit(150, layout45(300, 500, 20, 50).y(25)), 25);
	} finally {
		if (before) Object.defineProperty(globalThis, 'devicePixelRatio', before);
		else delete globalThis.devicePixelRatio;
	}
});

test('an empty tower or hidden canvas returns a safe miss', () => {
	assert.equal(tower45(fakeCanvas(), { ...base, days: [] })(195, 300), -1);
	assert.equal(tower45(fakeCanvas(0, 0), { ...base, days: makeDays(5) })(0, 0), -1);
});

// align39.test.mjs
// Run with: node --test align39.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { align39, arc39 } from './align39.mjs';

const at = (...lons) => lons.map((lon) => ({ lon }));
const names = ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune'];
const signs = [
	'Aries',
	'Taurus',
	'Gemini',
	'Cancer',
	'Leo',
	'Virgo',
	'Libra',
	'Scorpio',
	'Sagittarius',
	'Capricorn',
	'Aquarius',
	'Pisces'
];
const lats = [6, -3, 1.8, 1.3, 2.4, -0.7, 1.7];
const distances = [0.39, 0.72, 1.52, 5.2, 9.5, 19.2, 30];
const planets = names.map((name, i) => ({
	name,
	lon: 10 + i * 50,
	lat: lats[i],
	distance: distances[i],
	color: `#0000a${i}`,
	glyph: '☿♀♂♃♄♅♆'[i]
}));

function draw(options = {}, w = 600, h = 700) {
	const calls = [];
	const fills = [];
	let last = [];
	const ctx = new Proxy(
		{},
		{
			get: (state, key) =>
				key in state
					? state[key]
					: (...args) => {
							calls.push([key, ...args]);
							if (key === 'arc') last = args;
							if (key === 'fill') fills.push({ style: state.fillStyle, x: last[0], y: last[1] });
							return key === 'measureText' ? { width: args[0].length * 6 } : { addColorStop() {} };
						}
		}
	);
	const canvas = { clientWidth: w, clientHeight: h, width: 0, height: 0, getContext: () => ctx };
	const hit = align39(canvas, { planets, roll: 0, tilt: 30, dark: true, signs, selected: -1, hover: -1, ...options });
	// The edge-on view sits above the orrery, so sort each planet's two discs by y.
	const discs = planets.map((p) => fills.filter((f) => f.style === p.color).sort((a, b) => a.y - b.y));
	return { hit, canvas, calls, discs };
}

test('arc39 finds the smallest enclosing arc, including across 0°', () => {
	assert.deepEqual(arc39(at(20, 80, 50)), { start: 20, span: 60 });
	assert.deepEqual(arc39(at(10, 350, 20)), { start: 350, span: 30 });
	assert.deepEqual(arc39(at(-10, 370)), { start: 350, span: 20 });
	assert.deepEqual(arc39(at(0, 90, 180, 270)), { start: 0, span: 270 });
});

test('arc39 handles empty, single and coincident longitudes', () => {
	assert.deepEqual(arc39([]), { start: 0, span: 0 });
	assert.deepEqual(arc39(at(123)), { start: 123, span: 0 });
	assert.deepEqual(arc39(at(5, 5, 365)), { start: 5, span: 0 });
});

test('backing store follows CSS size and device pixel ratio', (t) => {
	const before = globalThis.devicePixelRatio;
	t.after(() => {
		globalThis.devicePixelRatio = before;
	});
	globalThis.devicePixelRatio = 2;
	const { canvas } = draw({}, 230, 320);
	assert.deepEqual([canvas.width, canvas.height], [460, 640]);
});

test('hit finds every planet in both projections and misses elsewhere', () => {
	for (const [w, h] of [
		[230, 320],
		[600, 700],
		[900, 800]
	]) {
		const { hit, discs } = draw({}, w, h);
		discs.forEach((pair, i) => {
			assert.equal(pair.length, 2);
			for (const p of pair) {
				assert.ok(p.x > 0 && p.x < w && p.y > 0 && p.y < h);
				assert.equal(hit(p.x, p.y), i);
			}
		});
		assert.equal(hit(-100, -100), -1);
	}
});

test('projections share x, and latitude lifts planets in the edge-on view', () => {
	const { discs } = draw({ roll: 25 });
	for (const [edge, main] of discs) assert.ok(Math.abs(edge.x - main.x) < 1e-9);
	assert.ok(discs[0][0].y < discs[1][0].y);
});

test('longitude runs counterclockwise and roll moves the hit positions', () => {
	const single = planets.map((p, i) => (i === 3 ? { ...p, lon: 0, lat: 0 } : p));
	const right = draw({ planets: single }).discs[3][1];
	const { discs, hit } = draw({ planets: single, roll: 90 });
	const up = discs[3][1];
	assert.ok(right.x > 300 && Math.abs(up.x - 300) < 1e-9 && up.y < right.y);
	assert.equal(hit(up.x, up.y), 3);
});

test('both themes, extreme tilts and callouts draw with finite coordinates', () => {
	for (const dark of [true, false]) {
		for (const tilt of [0, 30, 90]) {
			const { calls } = draw({ dark, tilt, selected: 4, hover: 6 }, 230, 320);
			assert.ok(calls.flat().every((v) => typeof v !== 'number' || Number.isFinite(v)));
			assert.ok(calls.some(([k, v]) => k === 'fillText' && v.startsWith('Edge-on')));
			assert.ok(calls.some(([k, v]) => k === 'fillText' && v.startsWith('Neptune · 10° Aquarius')));
		}
	}
});

test('a canvas with no layout size is safe', () => {
	assert.equal(draw({}, 0, 0).hit(0, 0), -1);
});

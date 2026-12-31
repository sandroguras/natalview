// eastDial33.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { eastDial33, project33, ribbon33, vector33 } from './eastDial33.mjs';

const D = Math.PI / 180;
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} should be near ${b}`);
const belt = Array.from({ length: 360 }, (_, i) => {
	const x = Math.cos(i * D),
		y = Math.sin(i * D) * Math.cos(50 * D),
		z = Math.sin(i * D) * Math.sin(50 * D);
	return { az: Math.atan2(x, y) / D, alt: Math.asin(z) / D };
});
const signs = Array.from({ length: 12 }, (_, i) => String.fromCodePoint(0x2648 + i));
const makePlanets = (at) => Array.from({ length: 10 }, (_, i) => ({ ...at(i), glyph: `P${i}`, color: '#ffcc88' }));

function render(w, h, planets, extra = {}) {
	const texts = [];
	const target = { fillText: (s, x, y) => texts.push({ s: s.replace('\uFE0E', ''), x, y }) };
	const ctx = new Proxy(target, { get: (o, k) => (k in o ? o[k] : () => ({ addColorStop() {} })) });
	const canvas = { clientWidth: w, clientHeight: h, width: 0, height: 0, getContext: () => ctx };
	const hit = eastDial33(canvas, {
		roll: 0,
		tilt: 35,
		dark: true,
		selected: 0,
		planets,
		belt,
		asc: belt[0],
		signs,
		...extra
	});
	return { canvas, texts, hit, badges: planets.map((p) => texts.find((t) => t.s === p.glyph)) };
}

test('projection puts north far, east right and zenith up', () => {
	const north = project33(vector33({ az: 0, alt: 0 }), 30),
		east = project33(vector33({ az: 90, alt: 0 }), 30);
	near(north.x, 0);
	near(north.y, -0.5);
	assert.ok(north.depth < 0);
	near(east.x, 1);
	near(east.y, 0);
	near(project33(vector33({ az: 0, alt: 90 }), 30).y, -Math.cos(30 * D));
	near(project33(vector33({ az: 0, alt: 0 }, 90), 30).x, 1);
});

test('tilt is limited to 15-80 degrees', () => {
	const v = vector33({ az: 20, alt: 40 });
	assert.deepEqual(project33(v, 0), project33(v, 15));
	assert.deepEqual(project33(v, 90), project33(v, 80));
});

test('ribbon edges sit 4 degrees either side of the belt, including the 0/359 seam', () => {
	for (const i of [0, 90, 217, 359])
		for (const lat of [4, -4]) {
			const p = vector33(belt[i], 25),
				q = ribbon33(belt, i, lat, 25);
			near(Math.hypot(...q), 1);
			near(
				p.reduce((sum, v, k) => sum + v * q[k], 0),
				Math.cos(4 * D)
			);
		}
});

test('crowded planets stay separate, inside the canvas and hittable', () => {
	for (const size of [240, 480, 900])
		for (const roll of [0, 135]) {
			const { badges, hit } = render(
				size,
				size,
				makePlanets((i) => ({ az: 140 + i * 0.2, alt: 30 })),
				{ roll }
			);
			badges.forEach((p, i) => {
				assert.equal(hit(p.x, p.y), i);
				assert.ok(p.x >= 10 && p.y >= 10 && p.x <= size - 10 && p.y <= size - 10);
				for (const q of badges.slice(i + 1)) assert.ok(Math.hypot(p.x - q.x, p.y - q.y) >= 20);
			});
		}
});

test('an unobstructed planet is drawn at its projection and empty space misses', () => {
	const { badges, hit } = render(
		600,
		400,
		makePlanets((i) => ({ az: i * 36 + 10, alt: 50 - i * 9 }))
	);
	const p = project33(vector33({ az: 10, alt: 50 }), 35),
		R = 200 - 400 * 0.09;
	near(badges[0].x, 300 + R * p.x, 1e-6);
	near(badges[0].y, 200 + R * p.y, 1e-6);
	assert.equal(hit(1, 1), -1);
});

test('sets DPR backing and draws every label in both themes', () => {
	const previous = globalThis.devicePixelRatio;
	globalThis.devicePixelRatio = 2;
	try {
		for (const dark of [true, false]) {
			const { canvas, texts } = render(
				320,
				300,
				makePlanets((i) => belt[i * 36]),
				{ dark, selected: -1 }
			);
			assert.deepEqual([canvas.width, canvas.height], [640, 600]);
			for (const s of ['N', 'E', 'S', 'W', 'AC', ...signs])
				assert.ok(
					texts.some((t) => t.s === s),
					s
				);
		}
	} finally {
		globalThis.devicePixelRatio = previous;
	}
});

test('a canvas without layout size is safe', () => {
	assert.equal(
		render(
			0,
			0,
			makePlanets(() => ({ az: 0, alt: 0 }))
		).hit(0, 0),
		-1
	);
});

// tide60.test.mjs
// Not executed by the author. Run: node --test tide60.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { fieldCm60, layout60, tide60, unit60 } from './tide60.mjs';

const near = (actual, expected, tolerance = 1e-7) =>
	assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} is not close to ${expected}`);

const rows = Array.from({ length: 289 }, (_, i) => {
	const minute = i * 5;
	const moon = 18 * Math.cos((minute / 720) * Math.PI * 2);
	const sun = 8 * Math.cos((minute / 720) * Math.PI * 2 + 0.7);
	return { minute, sun, moon, total: sun + moon };
});

const state = (overrides = {}) => ({
	roll: 0,
	tilt: 0,
	dark: true,
	lat: 0,
	lon: 0,
	land: [
		[
			[-30, 10],
			[0, 20],
			[40, 15],
			[120, 5],
			[-170, 0]
		]
	],
	sun: { vector: unit60(0, 90), amplitude: 10 },
	moon: { vector: unit60(0, -90), amplitude: 22 },
	rows,
	minute: 612.5,
	hover: -1,
	mode: 'total',
	relief: false,
	offset: 0,
	...overrides
});

function mockCanvas(width = 480, height = 640) {
	const calls = [];
	const props = {};
	const context = new Proxy(props, {
		get(target, name) {
			if (name in target) return target[name];
			return (...args) => {
				calls.push([name, ...args]);
				for (const arg of args) {
					if (typeof arg === 'number') assert.ok(Number.isFinite(arg), `${String(name)} got ${arg}`);
				}
				if (name === 'measureText') return { width: String(args[0]).length * 6 };
				if (name === 'createLinearGradient' || name === 'createRadialGradient') {
					return {
						addColorStop(at, color) {
							assert.ok(at >= 0 && at <= 1);
							assert.equal(typeof color, 'string');
						}
					};
				}
				return undefined;
			};
		},
		set(target, name, value) {
			target[name] = value;
			if (typeof value !== 'object') calls.push(['set', name, value]);
			return true;
		}
	});
	return { clientWidth: width, clientHeight: height, width: 0, height: 0, calls, getContext: () => context };
}

const texts = (canvas) => canvas.calls.filter(([name]) => name === 'fillText').map(([, text]) => text);

test('unit vectors use the Greenwich, 90 east, north axes', () => {
	[
		[0, 0, [1, 0, 0]],
		[0, 90, [0, 1, 0]],
		[90, 0, [0, 0, 1]]
	].forEach(([lat, lon, expected]) => unit60(lat, lon).forEach((value, i) => near(value, expected[i])));
});

test('field follows the degree-two tide and mode', () => {
	const s = state({
		sun: { vector: [1, 0, 0], amplitude: 10 },
		moon: { vector: [0, 0, 1], amplitude: 20 },
		offset: 3
	});
	near(fieldCm60([1, 0, 0], { ...s, mode: 'sun' }), 10);
	near(fieldCm60([-1, 0, 0], { ...s, mode: 'sun' }), 10);
	near(fieldCm60([0, 1, 0], { ...s, mode: 'sun' }), -5);
	near(fieldCm60([0, 0, 1], { ...s, mode: 'moon' }), 20);
	near(fieldCm60([1, 0, 0], s), 10 - 10 + 3);
});

test('projection centers roll and tilt with east right and north up', () => {
	const view = layout60(480, 640, state({ roll: 35, tilt: 20 }));
	const center = view.project(unit60(20, 35));
	near(center.x, view.cx);
	near(center.y, view.cy);
	near(center.depth, 1);
	assert.ok(view.project(unit60(20, 45)).x > view.cx);
	assert.ok(view.project(unit60(30, 35)).y < view.cy);
	assert.ok(view.project(unit60(-20, -145)).depth < -0.999);
});

test('limb sits one radius away and full turns are equivalent', () => {
	const view = layout60(480, 640, state());
	near(view.project(unit60(0, 90)).x - view.cx, view.R);
	near(view.cy - view.project(unit60(90, 0)).y, view.R);
	const a = layout60(480, 640, state({ roll: 25 })).project(unit60(10, 50));
	const b = layout60(480, 640, state({ roll: 385 })).project(unit60(10, 50));
	near(a.x, b.x);
	near(a.y, b.y);
});

test('tilt is limited to 85 degrees', () => {
	const a = layout60(480, 640, state({ tilt: 85 }));
	const b = layout60(480, 640, state({ tilt: 120 }));
	a.front.forEach((value, i) => near(value, b.front[i]));
});

test('relief moves points outward or inward and is bounded', () => {
	const flat = layout60(480, 640, state());
	const raised = layout60(480, 640, state({ relief: true }));
	const point = unit60(0, 90);
	const radius = (view, cm) => view.project(point, cm).x - view.cx;
	near(radius(flat, 30), flat.R);
	assert.ok(radius(raised, 20) > raised.R);
	assert.ok(radius(raised, -20) < raised.R);
	near(radius(raised, 1e6), raised.R * 1.14);
});

test('orbs stay beyond the relief edge and inside the canvas', () => {
	for (const size of [220, 320, 480, 900]) {
		for (let roll = 0; roll < 360; roll += 30) {
			const view = layout60(size, size, state({ roll, tilt: 40 }));
			for (const orb of [view.sun, view.moon]) {
				assert.ok(Math.hypot(orb.x - view.cx, orb.y - view.cy) > view.R * 1.14);
				assert.ok(orb.x - orb.r >= 0 && orb.x + orb.r <= size);
				assert.ok(orb.y - orb.r >= view.split && orb.y + orb.r <= size);
			}
		}
	}
});

test('coincident Sun and Moon stay separate and selectable', () => {
	for (const lon of [0, 40, 180]) {
		const s = state({
			lat: -60,
			lon: 180,
			sun: { vector: unit60(0, lon), amplitude: 10 },
			moon: { vector: unit60(0, lon), amplitude: 22 }
		});
		const view = layout60(320, 480, s);
		assert.ok(Math.hypot(view.sun.x - view.moon.x, view.sun.y - view.moon.y) > view.sun.r + view.moon.r);
		const hit = tide60(mockCanvas(320, 480), s);
		assert.equal(hit(view.sun.x, view.sun.y), 1440);
		assert.equal(hit(view.moon.x, view.moon.y), 1441);
	}
});

test('chart hits return local minutes from 0 through 1439', () => {
	const s = state();
	const { chart } = layout60(480, 640, s);
	const hit = tide60(mockCanvas(), s);
	const y = (chart.top + chart.bottom) / 2;
	assert.equal(hit(chart.left, y), 0);
	assert.equal(hit((chart.left + chart.right) / 2, y), 720);
	assert.equal(hit(chart.right, y), 1439);
	assert.equal(hit(chart.left - 5, y), 0);
	assert.equal(hit(2, y), -1);
});

test('globe hits identify both bodies, the site and misses', () => {
	const s = state();
	const view = layout60(480, 640, s);
	const hit = tide60(mockCanvas(), s);
	assert.equal(hit(view.sun.x, view.sun.y), 1440);
	assert.equal(hit(view.moon.x, view.moon.y), 1441);
	assert.equal(hit(view.site.x, view.site.y), 1442);
	for (const [x, y] of [
		[2, 638],
		[-1, 20],
		[20, 641],
		[NaN, 20]
	])
		assert.equal(hit(x, y), -1);
});

test('a site on the far side cannot be selected', () => {
	const s = state({ lon: 180 });
	const view = layout60(480, 640, s);
	assert.equal(view.site.visible, false);
	assert.equal(tide60(mockCanvas(), s)(view.site.x, view.site.y), -1);
});

test('drawing includes time ticks, signed centimeters and names', () => {
	const canvas = mockCanvas();
	tide60(canvas, state());
	const labels = texts(canvas);
	for (const label of ['00', '06', '12', '18', '24', 'Sun', 'Moon', '0 cm']) {
		assert.ok(labels.includes(label), `missing ${label}`);
	}
	assert.ok(labels.some((label) => /^\+\d.* cm$/.test(label)));
	assert.ok(labels.some((label) => /^−\d.* cm$/.test(label)));
});

test('chart hover shows its time, while null and body hovers do not', () => {
	const hasTime = (hover) => {
		const canvas = mockCanvas();
		tide60(canvas, state({ hover }));
		return texts(canvas).some((label) => /^\d\d:\d\d/.test(label));
	};
	assert.equal(hasTime(605), true);
	for (const hover of [null, undefined, -1, 1440, 1441, 1442]) assert.equal(hasTime(hover), false);
});

test('backing store follows device pixel ratio without changing hits', () => {
	const previous = Object.getOwnPropertyDescriptor(globalThis, 'devicePixelRatio');
	try {
		Object.defineProperty(globalThis, 'devicePixelRatio', { value: 2, configurable: true, writable: true });
		const canvas = mockCanvas(321, 451);
		const s = state();
		const hit = tide60(canvas, s);
		assert.deepEqual([canvas.width, canvas.height], [642, 902]);
		assert.deepEqual(
			canvas.calls.find(([name]) => name === 'setTransform'),
			['setTransform', 2, 0, 0, 2, 0, 0]
		);
		const { sun } = layout60(321, 451, s);
		assert.equal(hit(sun.x, sun.y), 1440);
	} finally {
		if (previous) Object.defineProperty(globalThis, 'devicePixelRatio', previous);
		else delete globalThis.devicePixelRatio;
	}
});

test('all sizes, themes, modes and relief settings draw finite geometry', () => {
	for (const [width, height] of [
		[220, 220],
		[320, 640],
		[900, 900],
		[900, 220],
		[220, 900]
	]) {
		for (const mode of ['total', 'sun', 'moon']) {
			for (const dark of [true, false]) {
				const canvas = mockCanvas(width, height);
				tide60(canvas, state({ mode, dark, relief: dark, offset: 4, roll: 133, tilt: -85 }));
				assert.ok(canvas.calls.length > 100);
			}
		}
	}
});

test('repeated draws are identical and leave the inputs unchanged', () => {
	const s = state({ relief: true });
	const before = structuredClone(s);
	const first = mockCanvas();
	const second = mockCanvas();
	tide60(first, s);
	tide60(second, s);
	assert.deepEqual(first.calls, second.calls);
	assert.deepEqual(s, before);
});

test('empty rows, flat data and a hidden canvas are safe', () => {
	assert.doesNotThrow(() => tide60(mockCanvas(), state({ rows: [], land: [] })));
	const flat = [0, 1440].map((minute) => ({ minute, total: 0, sun: 0, moon: 0 }));
	assert.doesNotThrow(() => tide60(mockCanvas(), state({ rows: flat })));
	assert.equal(tide60(mockCanvas(0, 0), state())(0, 0), -1);
});
test('local clock mapping applies to both transition day ticks and hover', () => {
	const canvas = mockCanvas();
	tide60(canvas, state({ hover: 615, ticks: ['00', '06:45', '12:30', '18:15', '24'], clockAt: () => '10:49' }));
	assert.ok(texts(canvas).includes('06:45'));
	assert.ok(texts(canvas).some((t) => t.startsWith('10:49')));
});

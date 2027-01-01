// rings69.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { project69, rings69 } from './rings69.mjs';

const SIZES = [
	[220, 220],
	[320, 480],
	[950, 620],
	[700, 240]
];

function mockCanvas(width, height) {
	const calls = [];
	const state = {};
	const ctx = new Proxy(state, {
		get(target, key) {
			if (key in target) return target[key];
			if (key === 'measureText') return (value) => ({ width: String(value).length * 6 });
			if (key === 'createRadialGradient') {
				return (...args) => {
					calls.push([key, ...args]);
					return { addColorStop() {} };
				};
			}
			return (...args) => {
				calls.push([key, ...args]);
			};
		}
	});
	return { clientWidth: width, clientHeight: height, width: 0, height: 0, calls, getContext: () => ctx };
}

function fiber(eta, phase) {
	return Array.from({ length: 97 }, (_, i) => {
		const t = (i / 96) * Math.PI * 2;
		const c = Math.cos(eta),
			s = Math.sin(eta);
		const d = 1 - s * Math.sin(t);
		return [(c * Math.cos(t + phase)) / d, (c * Math.sin(t + phase)) / d, (s * Math.cos(t)) / d];
	});
}

const COLORS = ['#f4c65d', '#5367cc', '#e65345', '#9a65d3'];
const makeRings = (count = 24) =>
	Array.from({ length: count }, (_, i) => ({
		name: `City ${i}`,
		state: ['day', 'night', 'horizon', 'twilight'][i % 4],
		color: i ? COLORS[i % 4] : '#ffffff',
		points: fiber(i ? 0.35 + (i / count) * 0.9 : 0, i * 2.399)
	}));

const makePlanets = () =>
	[...'☉☽☿♀♂♃♄♅♆♇'].map((glyph, i) => {
		const azimuth = (i * Math.PI) / 5;
		const altitude = ((i % 2 ? -30 : 35) * Math.PI) / 180;
		return {
			glyph,
			color: '#ffd778',
			point: [Math.sin(azimuth) * Math.cos(altitude), Math.cos(azimuth) * Math.cos(altitude), Math.sin(altitude)]
		};
	});

const settings = (extra = {}) => ({
	dark: true,
	roll: 20,
	tilt: 55,
	rings: makeRings(),
	planets: [],
	selected: -1,
	hover: -1,
	labels: false,
	zoom: 1,
	...extra
});
const textCalls = (canvas) => canvas.calls.filter(([name]) => name === 'fillText');
const cityCalls = (canvas) => textCalls(canvas).filter(([, value]) => value.startsWith('City'));
const near = (actual, expected, tolerance = 1e-8) =>
	assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} should be near ${expected}`);

test('home diameter is 40 percent of the short dimension and scales with zoom', () => {
	for (const [width, height] of SIZES) {
		for (const zoom of [1, 1.8]) {
			const project = project69({ width, height, roll: 0, tilt: 50, zoom });
			const east = project([1, 0, 0]),
				west = project([-1, 0, 0]);
			near(east.x - west.x, Math.min(width, height) * 0.4 * zoom);
			near((east.x + west.x) / 2, width / 2);
			near(east.y, height / 2);
		}
	}
});

test('projection puts east right, north away and altitude upward', () => {
	const project = project69({ width: 500, height: 400, roll: 0, tilt: 45, zoom: 1 });
	const center = project([0, 0, 0]);
	const north = project([0, 1, 0]),
		south = project([0, -1, 0]);
	assert.ok(project([1, 0, 0]).x > center.x);
	assert.ok(north.y < center.y && south.y > center.y);
	assert.ok(south.z > north.z);
	assert.ok(project([0, 0, 1]).y < center.y);
});

test('roll turns the horizon and tilt opens it', () => {
	const base = { width: 500, height: 400, zoom: 1 };
	const turned = project69({ ...base, roll: 90, tilt: 45 })([1, 0, 0]);
	near(turned.x, 250);
	assert.ok(turned.y < 200);
	const span = (tilt) => {
		const project = project69({ ...base, roll: 0, tilt });
		return project([0, -1, 0]).y - project([0, 1, 0]).y;
	};
	assert.ok(span(80) > span(20) * 2);
});

test('home hoop is hit at every canvas size', () => {
	for (const [width, height] of SIZES) {
		const canvas = mockCanvas(width, height);
		const options = settings({ rings: makeRings(1) });
		const hit = rings69(canvas, options);
		const project = project69({ width, height, ...options });
		for (const index of [0, 17, 48, 80]) {
			const p = project(options.rings[0].points[index]);
			assert.equal(hit(p.x, p.y), 0);
		}
		assert.equal(hit(1, 1), -1);
		assert.equal(hit(-50, -50), -1);
		assert.equal(hit(width + 1, height / 2), -1);
	}
});

test('a linked fiber is hit at every canvas size', () => {
	for (const [width, height] of SIZES) {
		const options = settings({ rings: [makeRings(1)[0], { ...makeRings()[12], points: fiber(0.9, 1.2) }] });
		const canvas = mockCanvas(width, height);
		const hit = rings69(canvas, options);
		const project = project69({ width, height, ...options });
		const home = options.rings[0].points.map(project);
		const candidate = options.rings[1].points
			.map(project)
			.filter((p) => Math.min(p.x, p.y, width - p.x, height - p.y) > 20)
			.map((p) => ({ ...p, gap: Math.min(...home.map((q) => Math.hypot(p.x - q.x, p.y - q.y))) }))
			.sort((a, b) => b.gap - a.gap)[0];
		assert.ok(candidate.gap > 12);
		assert.equal(hit(candidate.x, candidate.y), 1);
	}
});

test('planet hits use the 100-based convention and take priority over rings', () => {
	for (const [width, height] of SIZES) {
		const options = settings({ planets: makePlanets() });
		const hit = rings69(mockCanvas(width, height), options);
		const project = project69({ width, height, ...options });
		options.planets.forEach((planet, index) => {
			const p = project(planet.point);
			assert.equal(hit(p.x, p.y), 100 + index);
		});
	}
});

test('labels false shows only the selected ring', () => {
	const selected = mockCanvas(600, 500);
	rings69(selected, settings({ selected: 3, hover: 5 }));
	assert.deepEqual(
		cityCalls(selected).map((call) => call[1]),
		['City 3']
	);
	assert.ok(textCalls(selected).some((call) => call[1] === 'twilight'));

	for (const index of [-1, 102]) {
		const canvas = mockCanvas(600, 500);
		rings69(canvas, settings({ planets: makePlanets(), selected: index }));
		assert.equal(cityCalls(canvas).length, 0);
	}
});

test('automatic labels do not overlap and are clickable', () => {
	for (const [width, height] of SIZES) {
		const canvas = mockCanvas(width, height);
		const hit = rings69(canvas, settings({ labels: true, rings: makeRings(45) }));
		const drawn = cityCalls(canvas).map(([, name, x, y]) => ({ name, x, y, w: name.length * 6, h: 24 }));
		assert.ok(drawn.length > 0);
		drawn.forEach((a, i) => {
			assert.equal(hit(a.x, a.y), Number(a.name.slice(5)));
			for (const b of drawn.slice(i + 1)) {
				const apart = a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y;
				assert.ok(apart, `${a.name} overlaps ${b.name}`);
			}
		});
	}
});

test('a selected ring outside the view still has a label inside the canvas', () => {
	const rings = makeRings(20);
	rings[4].points = rings[4].points.map(([x, y, z]) => [x + 14, y, z]);
	const canvas = mockCanvas(220, 220);
	rings69(canvas, settings({ rings, selected: 4, zoom: 3 }));
	const [[, name, x, y]] = cityCalls(canvas);
	assert.equal(name, 'City 4');
	assert.ok(x >= 0 && x <= 220 && y >= 0 && y <= 220);
});

test('renders compass marks and finite geometry in both themes at the limits', () => {
	for (const dark of [true, false]) {
		for (const [width, height] of SIZES) {
			for (const tilt of [15, 85]) {
				const canvas = mockCanvas(width, height);
				rings69(canvas, settings({ dark, tilt, planets: makePlanets(), labels: true, rings: makeRings(45) }));
				const words = textCalls(canvas).map((call) => call[1]);
				for (const mark of ['N', 'E', 'S', 'W']) assert.ok(words.includes(mark));
				for (const [name, ...args] of canvas.calls) {
					for (const value of args) {
						if (typeof value === 'number') assert.ok(Number.isFinite(value), `${name} received ${value}`);
					}
				}
			}
		}
	}
});

test('backing store follows DPR while hits stay in CSS pixels', () => {
	const previous = Object.getOwnPropertyDescriptor(globalThis, 'devicePixelRatio');
	try {
		Object.defineProperty(globalThis, 'devicePixelRatio', { value: 2, configurable: true, writable: true });
		const canvas = mockCanvas(375, 420);
		const options = settings({ rings: makeRings(1) });
		const hit = rings69(canvas, options);
		assert.equal(canvas.width, 750);
		assert.equal(canvas.height, 840);
		assert.deepEqual(
			canvas.calls.find(([name]) => name === 'setTransform'),
			['setTransform', 2, 0, 0, 2, 0, 0]
		);
		const p = project69({ width: 375, height: 420, ...options })([1, 0, 0]);
		assert.equal(hit(p.x, p.y), 0);
	} finally {
		if (previous) Object.defineProperty(globalThis, 'devicePixelRatio', previous);
		else delete globalThis.devicePixelRatio;
	}
});

test('empty data is safe', () => {
	const hit = rings69(mockCanvas(300, 300), settings({ rings: [], planets: [], labels: true }));
	assert.equal(hit(150, 150), -1);
});

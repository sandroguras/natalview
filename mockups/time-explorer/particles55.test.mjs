// particles55.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { camera55, ecliptic55, figure55, layout55, particles55, sunVector55 } from './particles55.mjs';

const near = (actual, expected, message) =>
	assert.ok(Math.abs(actual - expected) < 1e-9, `${message ?? 'value'}: ${actual} != ${expected}`);
const nearVector = (actual, expected) => actual.forEach((value, i) => near(value, expected[i], `axis ${i}`));

function mockCanvas(w, h) {
	const calls = [];
	const checkColor = (value) => {
		if (typeof value === 'string') assert.doesNotMatch(value, /NaN|undefined|Infinity/);
	};
	const gradient = () => ({
		addColorStop(offset, color) {
			assert.ok(offset >= 0 && offset <= 1);
			checkColor(color);
		}
	});
	const state = {};
	const ctx = new Proxy(state, {
		get(target, key) {
			if (key in target) return target[key];
			return (...args) => {
				for (const arg of args) {
					if (typeof arg === 'number') assert.ok(Number.isFinite(arg), `${String(key)} got ${arg}`);
				}
				if (key === 'arc') assert.ok(args[2] >= 0, 'negative arc radius');
				if (key === 'createRadialGradient') assert.ok(args[2] >= 0 && args[5] >= 0);
				calls.push([key, ...args]);
				if (key === 'measureText') return { width: String(args[0]).length * 7 };
				if (key === 'createLinearGradient' || key === 'createRadialGradient') return gradient();
				return undefined;
			};
		},
		set(target, key, value) {
			if (typeof value === 'number') assert.ok(Number.isFinite(value), `${String(key)} is ${value}`);
			checkColor(value);
			target[key] = value;
			return true;
		}
	});
	return { clientWidth: w, clientHeight: h, width: 0, height: 0, calls, getContext: () => ctx };
}

const events = Array.from({ length: 300 }, (_, i) => ({
	lon: (i * 137.508) % 360,
	lat: Math.asin(((i + 0.5) / 300) * 2 - 1) * (180 / Math.PI),
	energy: 40 + ((i * 97) % 4000),
	label: '12 Mar 2020'
}));
const points = [
	{ name: 'Sun', glyph: '☉', lon: 359, color: '#e0a030' },
	{ name: 'Moon', glyph: '☽', lon: 2, color: '#8090c0' },
	{ name: 'Node', lon: 5 }
];

function eventPosition(event, w, h, roll, tilt) {
	return camera55({ ...layout55(w, h, tilt, false), roll, tilt })(ecliptic55(event.lon, event.lat));
}

test('ecliptic and local Sun vectors use the documented axes', () => {
	nearVector(ecliptic55(0, 0), [1, 0, 0]);
	nearVector(ecliptic55(90, 0), [0, 1, 0]);
	nearVector(ecliptic55(40, 90), [0, 0, 1]);
	nearVector(sunVector55(0, 0), [0, 1, 0]);
	nearVector(sunVector55(90, 0), [1, 0, 0]);
	nearVector(sunVector55(200, -90), [0, 0, -1]);
	assert.ok(sunVector55(20, -30)[2] < 0);
});

test('camera applies roll, tilt and depth', () => {
	const project = camera55({ roll: 0, tilt: 30 });
	const right = project(ecliptic55(0));
	near(right.x, 1);
	near(right.y, 0);
	const far = project(ecliptic55(90));
	near(far.x, 0);
	near(far.y, -0.5);
	near(far.depth, -Math.sqrt(3) / 2);
	near(project([0, 0, 1]).y, -Math.sqrt(3) / 2);
	const rolled = camera55({ roll: 90, tilt: 30 })(ecliptic55(0));
	near(rolled.x, far.x);
	near(rolled.y, far.y);
});

test('perspective enlarges nearer points', () => {
	const project = camera55({ tilt: 22, k: 0.14 });
	assert.ok(project(ecliptic55(270)).p > 1);
	assert.ok(project(ecliptic55(90)).p < 1);
});

test('mannequin stands on the floor with one hand raised above the head', () => {
	const dots = figure55().flatMap((ring) => ring.pts);
	assert.ok(dots.length > 3000);
	assert.ok(dots.flat().every(Number.isFinite));
	near(Math.min(...dots.map((p) => p[2])), 0);
	const highest = dots.reduce((best, p) => (p[2] > best[2] ? p : best));
	assert.ok(highest[2] > 2.1 && highest[0] > 0.2);
	assert.ok(!dots.some((p) => p[0] < 0 && p[2] > 1.81));
});

test('figure stays inside the canvas at supported sizes', () => {
	for (const [w, h] of [
		[230, 320],
		[390, 520],
		[950, 640]
	]) {
		for (const tilt of [15, 22, 50, 80]) {
			for (const roll of [0, 90, 217]) {
				const project = camera55({ ...layout55(w, h, tilt, true), roll, tilt });
				for (const { pts } of figure55()) {
					for (const point of pts) {
						const p = project(point);
						assert.ok(p.x >= 0 && p.x <= w && p.y >= 0 && p.y <= h, `${w}x${h} tilt ${tilt} roll ${roll}`);
					}
				}
			}
		}
	}
});

test('both views render finite geometry in both themes', () => {
	for (const [w, h] of [
		[230, 260],
		[390, 480],
		[950, 620]
	]) {
		for (const dark of [true, false]) {
			for (const tilt of [15, 22, 80]) {
				const sphere = mockCanvas(w, h);
				particles55(sphere, { solar: false, roll: 73, tilt, dark, events, points, selected: 4, hover: 8 });
				assert.ok(sphere.calls.length > 1000);
				for (const sun of [
					{ az: 180, alt: 60 },
					{ az: 0, alt: -40 },
					{ az: 90, alt: 0 },
					{ az: 5, alt: 90 },
					{ az: 5, alt: -90 }
				]) {
					const body = mockCanvas(w, h);
					particles55(body, { solar: true, roll: 31, tilt, dark, sun, phase: 0.37 });
					assert.ok(body.calls.length > 3000);
				}
			}
		}
	}
});

test('backing store follows the device pixel ratio', () => {
	const previous = Object.getOwnPropertyDescriptor(globalThis, 'devicePixelRatio');
	Object.defineProperty(globalThis, 'devicePixelRatio', { value: 2, configurable: true });
	try {
		const canvas = mockCanvas(320, 400);
		particles55(canvas, { solar: false });
		assert.equal(canvas.width, 640);
		assert.equal(canvas.height, 800);
		assert.deepEqual(
			canvas.calls.find(([name]) => name === 'setTransform'),
			['setTransform', 2, 0, 0, 2, 0, 0]
		);
	} finally {
		if (previous) Object.defineProperty(globalThis, 'devicePixelRatio', previous);
		else delete globalThis.devicePixelRatio;
	}
});

test('hits return original indexes and skip invalid events', () => {
	const list = [
		{ lon: NaN, lat: 0, energy: 1, label: '' },
		{ lon: 270, lat: 25, energy: 200, label: '1 Jan 2020' },
		{ lon: 0, lat: 40, energy: 3000, label: '2 Feb 2021' }
	];
	const hit = particles55(mockCanvas(600, 600), { solar: false, roll: 12, tilt: 35, events: list });
	for (const index of [1, 2]) {
		const p = eventPosition(list[index], 600, 600, 12, 35);
		assert.equal(hit(p.x, p.y), index);
		assert.equal(hit(p.x + 6, p.y - 6), index);
	}
	assert.equal(hit(2, 2), -1);
	assert.equal(hit(NaN, 10), -1);
});

test('default tilt is 22 degrees', () => {
	const event = { lon: 300, lat: 20, energy: 150, label: '3 Mar 2022' };
	const hit = particles55(mockCanvas(500, 500), { solar: false, roll: 0, events: [event] });
	const p = eventPosition(event, 500, 500, 0, 22);
	assert.equal(hit(p.x, p.y), 0);
});

test('empty sphere, solar view and unsized canvas have no hits', () => {
	assert.equal(particles55(mockCanvas(400, 400), { solar: false, events: [] })(200, 200), -1);
	assert.equal(particles55(mockCanvas(400, 400), { solar: true, events })(200, 200), -1);
	assert.equal(particles55(mockCanvas(0, 0), { solar: false, events })(0, 0), -1);
});

test('focused events draw their date labels', () => {
	const list = [
		{ lon: 270, lat: 30, energy: 200, label: 'first' },
		{ lon: 275, lat: 32, energy: 200, label: 'second' }
	];
	const canvas = mockCanvas(400, 400);
	particles55(canvas, { solar: false, events: list, selected: 0, hover: 1 });
	const texts = canvas.calls.filter(([name]) => name === 'fillText').map((call) => call[1]);
	assert.ok(texts.includes('first') && texts.includes('second'));
});

test('solar animation is deterministic, moves with phase and loops', () => {
	const render = (phase) => {
		const canvas = mockCanvas(360, 480);
		particles55(canvas, { solar: true, sun: { az: 135, alt: 30 }, phase });
		return JSON.stringify(canvas.calls);
	};
	assert.equal(render(0.2), render(0.2));
	assert.notEqual(render(0.2), render(0.3));
	assert.equal(render(0), render(1));
});

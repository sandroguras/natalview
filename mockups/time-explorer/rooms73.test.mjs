// rooms73.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { rooms73 } from './rooms73.mjs';

const GLYPHS = [...'♈♉♊♋♌♍♎♏♐♑♒♓'];
const SIGNS = [8, 3, 11];
const SIZES = [
	[220, 220],
	[320, 480],
	[390, 640],
	[600, 600],
	[768, 700],
	[950, 640],
	[950, 950]
];

function fakeCanvas(width, height) {
	const calls = [];
	const context = new Proxy(
		{},
		{
			get(target, key) {
				if (key in target) return target[key];
				return (...args) => {
					calls.push([key, args]);
					if (String(key).startsWith('create')) {
						assert.ok(args.every(Number.isFinite), `${String(key)} needs finite coordinates`);
						return { addColorStop() {} };
					}
					if (key === 'measureText') return { width: 10 };
					return undefined;
				};
			}
		}
	);
	return { clientWidth: width, clientHeight: height, width: 0, height: 0, calls, getContext: () => context };
}

function render(width, height, options = {}) {
	const canvas = fakeCanvas(width, height);
	const hit = rooms73(canvas, {
		dark: true,
		roll: 35,
		tilt: 18,
		zoom: 1,
		signs: SIGNS,
		glyphs: GLYPHS,
		hover: -1,
		...options
	});
	return { canvas, hit, points: hit.points };
}

function withDpr(value, run) {
	const original = Object.getOwnPropertyDescriptor(globalThis, 'devicePixelRatio');
	Object.defineProperty(globalThis, 'devicePixelRatio', { value, configurable: true, writable: true });
	try {
		return run();
	} finally {
		if (original) Object.defineProperty(globalThis, 'devicePixelRatio', original);
		else delete globalThis.devicePixelRatio;
	}
}

function checkGeometry({ hit, points }, width, height) {
	assert.equal(new Set(points.map((p) => p.id)).size, points.length, 'ids are unique');
	for (const p of points) {
		assert.ok(Number.isInteger(p.id) && p.id >= 0 && p.id <= 35);
		assert.equal(p.id, p.axis * 12 + p.sign);
		assert.ok(p.x >= 0 && p.x <= width && p.y >= 0 && p.y <= height, `glyph ${p.id} is on the canvas`);
		assert.equal(hit(p.x, p.y), p.id, `glyph ${p.id} round trips`);
	}
	for (let i = 0; i < points.length; i++) {
		for (let j = i + 1; j < points.length; j++) {
			const [a, b] = [points[i], points[j]];
			assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= a.r + b.r, `glyphs ${a.id} and ${b.id} do not overlap`);
		}
	}
}

for (const [width, height] of SIZES) {
	test(`shows and hits all 36 signs at ${width}x${height}`, () => {
		const view = render(width, height);
		checkGeometry(view, width, height);
		assert.deepEqual(
			view.points.map((p) => p.id).sort((a, b) => a - b),
			Array.from({ length: 36 }, (_, i) => i)
		);
	});

	test(`puts the current signs on the cube at ${width}x${height}`, () => {
		const faces = render(width, height).points.filter((p) => p.face);
		assert.deepEqual(
			faces.map((p) => p.id),
			[8, 15, 35]
		);
	});

	test(`misses empty space at ${width}x${height}`, () => {
		const { hit } = render(width, height);
		assert.equal(hit(1, 1), -1);
		assert.equal(hit(-50, -50), -1);
		assert.equal(hit(width + 50, height + 50), -1);
		assert.equal(hit(NaN, 10), -1);
	});
}

test('stays valid through camera angles and zoom levels', () => {
	for (const [width, height] of [
		[220, 220],
		[390, 640],
		[950, 640]
	]) {
		for (const roll of [-180, -90, -35, 0, 45, 90, 135, 270]) {
			for (const tilt of [-90, -40, 0, 18, 60, 90]) {
				for (const zoom of [0.6, 1, 2]) {
					const view = render(width, height, { roll, tilt, zoom });
					checkGeometry(view, width, height);
					assert.equal(view.points.filter((p) => p.face).length, 3);
				}
			}
		}
	}
});

test('rendering is deterministic', () => {
	const first = render(390, 640);
	const second = render(390, 640);
	assert.deepEqual(first.points, second.points);
	assert.deepEqual(first.canvas.calls, second.canvas.calls);
});

test('hover and theme do not move the geometry', () => {
	const plain = render(390, 640);
	assert.deepEqual(render(390, 640, { hover: 15 }).points, plain.points);
	assert.deepEqual(render(390, 640, { dark: false }).points, plain.points);
});

test('hover adds a halo', () => {
	const arcs = (view) => view.canvas.calls.filter(([name]) => name === 'arc').length;
	assert.ok(arcs(render(390, 640, { hover: 15 })) > arcs(render(390, 640)));
});

test('new room signs change the cube faces', () => {
	const faces = render(390, 640, { signs: [0, 11, 5] }).points.filter((p) => p.face);
	assert.deepEqual(
		faces.map((p) => p.id),
		[0, 23, 29]
	);
});

test('camera controls change the projection', () => {
	const place = (options) => render(600, 600, options).points.map((p) => [p.x, p.y]);
	const base = place({});
	assert.notDeepEqual(place({ roll: 60 }), base);
	assert.notDeepEqual(place({ tilt: 40 }), base);
	assert.notDeepEqual(place({ zoom: 1.4 }), base);
});

test('zoom is clamped', () => {
	assert.deepEqual(render(600, 600, { zoom: 9 }).points, render(600, 600, { zoom: 2 }).points);
	assert.deepEqual(render(600, 600, { zoom: 0.1 }).points, render(600, 600, { zoom: 0.6 }).points);
});

test('device pixel ratio changes the backing size, not the hit coordinates', () => {
	const normal = withDpr(1, () => render(390, 640));
	const retina = withDpr(2, () => render(390, 640));
	assert.deepEqual([normal.canvas.width, normal.canvas.height], [390, 640]);
	assert.deepEqual([retina.canvas.width, retina.canvas.height], [780, 1280]);
	assert.deepEqual(retina.points, normal.points);
	for (const p of normal.points) assert.equal(retina.hit(p.x, p.y), p.id);
	const transform = retina.canvas.calls.find(([name]) => name === 'setTransform');
	assert.deepEqual(transform[1], [2, 0, 0, 2, 0, 0]);
});

test('default camera is roll 35, tilt 18, zoom 1', () => {
	const hit = rooms73(fakeCanvas(600, 600), { signs: SIGNS, glyphs: GLYPHS });
	assert.deepEqual(hit.points, render(600, 600).points);
});

test('a hidden canvas returns a miss', () => {
	const { hit, points } = render(0, 0);
	assert.equal(hit(0, 0), -1);
	assert.deepEqual(points, []);
});

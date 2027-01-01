// globe35.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { earthVector, globe35, nearestTerminator, nightOutline, skyVector, viewer } from './globe35.mjs';

const near = (actual, expected, epsilon = 1e-9) =>
	actual.forEach((v, i) => assert.ok(Math.abs(v - expected[i]) < epsilon, `${actual} should be near ${expected}`));
const dot = (a, b) => a.reduce((sum, v, i) => sum + v * b[i], 0);

const GLYPHS = ['☉', '☽', '☿', '♀', '♂', '♃', '♄', '♅', '♆', '♇'];
const PLANETS = GLYPHS.map((glyph, i) => ({
	glyph,
	color: `hsl(${i * 36} 70% 60%)`,
	az: (i * 47 + 100) % 360,
	alt: [35, 60, 20, 8, -25, 45, -50, 12, -10, 75][i]
}));
const COAST = [
	[
		[-10, 35],
		[0, 45],
		[10, 55],
		[25, 60],
		[40, 45]
	]
];

function mockCanvas(w = 480, h = 480) {
	const calls = [];
	const state = {};
	const ctx = new Proxy(state, {
		get(target, key) {
			if (key in target) return target[key];
			return (...args) => {
				calls.push({ name: key, args, alpha: target.globalAlpha });
				return String(key).startsWith('create') ? { addColorStop() {} } : undefined;
			};
		},
		set(target, key, value) {
			target[key] = value;
			return true;
		}
	});
	return { clientWidth: w, clientHeight: h, width: 0, height: 0, calls, getContext: () => ctx };
}

function render(overrides = {}, w, h) {
	const canvas = mockCanvas(w, h);
	const hit = globe35(canvas, {
		roll: 20,
		tilt: 40,
		dark: true,
		selected: -1,
		hover: -1,
		planets: PLANETS,
		land: COAST,
		lat: 41.7,
		lng: 44.8,
		light: false,
		...overrides
	});
	const count = (name) => canvas.calls.filter((c) => c.name === name).length;
	const glyphAt = (glyph) =>
		canvas.calls.find((c) => c.name === 'fillText' && c.args[0].startsWith(glyph))?.args.slice(1);
	return { canvas, hit, count, glyphAt };
}

const withSun = (az, alt) => [{ ...PLANETS[0], az, alt }, ...PLANETS.slice(1)];

test('sky vectors use north 0 and east 90', () => {
	near(skyVector(0, 0), [0, 1, 0]);
	near(skyVector(90, 0), [1, 0, 0]);
	near(skyVector(210, 90), [0, 0, 1]);
});

test('Earth points are expressed in the local site frame', () => {
	near(earthVector(44.8, 41.7, 44.8, 41.7), [0, 0, 1]);
	near(earthVector(-135.2, -41.7, 44.8, 41.7), [0, 0, -1]);
	near(earthVector(90, 0, 0, 0), [1, 0, 0]);
	near(earthVector(0, 90, 0, 0), [0, 1, 0]);
	// The pole stands due north at an altitude equal to the latitude.
	near(earthVector(12, 90, 44.8, 41.7), skyVector(0, 41.7));
});

test('the view keeps the site up and centered through roll', () => {
	for (const roll of [0, 77, 180, 300]) {
		const p = viewer(roll, 30)([0, 0, 1]);
		near(p, [0, Math.cos(Math.PI / 6), 0.5]);
	}
	assert.ok(viewer(0, 30)([1, 0, 0])[0] > 0.99);
	assert.ok(viewer(180, 30)([1, 0, 0])[0] < -0.99);
	near(viewer(0, 2)([0, 0, 1]), viewer(0, 15)([0, 0, 1]));
	near(viewer(0, 90)([0, 0, 1]), viewer(0, 80)([0, 0, 1]));
	const p = viewer(33, 52)(skyVector(120, 25));
	assert.ok(Math.abs(Math.hypot(...p) - 1) < 1e-9);
});

test('the nearest terminator point is on the terminator at the solar altitude distance', () => {
	for (const [az, alt] of [
		[100, 30],
		[250, -20],
		[10, 0],
		[0, 90]
	]) {
		const sun = skyVector(az, alt);
		const arc = nearestTerminator(sun);
		assert.ok(Math.abs(dot(arc.near, sun)) < 1e-6);
		assert.ok(Math.abs(dot(arc.along, sun)) < 1e-6);
		assert.ok(Math.abs(Math.hypot(...arc.along) - 1) < 1e-6);
		const separation = Math.acos(Math.min(1, arc.near[2])) * (180 / Math.PI);
		assert.ok(Math.abs(separation - Math.abs(alt)) < 1e-4);
	}
});

test('night shading lies opposite the Sun and shrinks as light faces the viewer', () => {
	const area = (points) =>
		Math.abs(
			points.reduce((sum, [x, y], i) => {
				const [nx, ny] = points[(i + 1) % points.length];
				return sum + x * ny - nx * y;
			}, 0)
		) / 2;
	const half = nightOutline([1, 0, 0]);
	assert.ok(half.every(([x]) => x < 1e-9));
	assert.ok(Math.abs(area(half) - Math.PI / 2) < 0.02);
	assert.ok(area(nightOutline([0.6, 0, 0.8])) < area(half));
	assert.ok(area(nightOutline([0.6, 0, -0.8])) > area(half));
	assert.deepEqual(nightOutline([0, 0, 1]), []);
});

test('backing size follows DPR and drawing stays in CSS pixels', () => {
	const previous = Object.getOwnPropertyDescriptor(globalThis, 'devicePixelRatio');
	Object.defineProperty(globalThis, 'devicePixelRatio', { value: 2, configurable: true });
	try {
		const { canvas } = render({}, 320, 400);
		assert.deepEqual([canvas.width, canvas.height], [640, 800]);
		const transform = canvas.calls.find((c) => c.name === 'setTransform');
		assert.deepEqual(transform.args, [2, 0, 0, 2, 0, 0]);
	} finally {
		if (previous) Object.defineProperty(globalThis, 'devicePixelRatio', previous);
		else delete globalThis.devicePixelRatio;
	}
});

test('both views render valid geometry across sizes, themes and angles', () => {
	const suns = [
		[100, 35],
		[280, -30],
		[0, 90],
		[0, -90],
		[180, 0]
	];
	for (const [w, h] of [
		[240, 240],
		[320, 480],
		[900, 600]
	])
		for (const light of [false, true])
			for (const dark of [false, true])
				for (const tilt of [15, 80])
					for (const [az, alt] of suns) {
						const { canvas, count } = render(
							{ light, dark, tilt, selected: 0, planets: withSun(az, alt) },
							w,
							h
						);
						for (const { name, args, alpha } of canvas.calls) {
							for (const value of args)
								if (typeof value === 'number')
									assert.ok(Number.isFinite(value), `${String(name)}: ${args}`);
							if (name === 'arc') assert.ok(args[2] >= 0);
							if (alpha !== undefined) assert.ok(alpha >= 0 && alpha <= 1);
						}
						assert.equal(count('save'), count('restore'));
						assert.ok(count('stroke') > 10);
					}
});

test('coastlines appear on the near side and are hidden on the far side', () => {
	const site = { lat: 0, lng: 0 };
	const empty = render({ ...site, land: [] }).count('lineTo');
	const front = render({
		...site,
		land: [
			[
				[-5, 0],
				[0, 5],
				[5, 0]
			]
		]
	}).count('lineTo');
	const back = render({
		...site,
		land: [
			[
				[175, 0],
				[180, 5],
				[185, 0]
			]
		]
	}).count('lineTo');
	assert.equal(front, empty + 2);
	assert.equal(back, empty);
});

test('every sky badge stays inside the canvas and returns its planet index', () => {
	for (const [w, h] of [
		[240, 240],
		[320, 480],
		[900, 600]
	]) {
		const { hit, glyphAt } = render({}, w, h);
		PLANETS.forEach(({ glyph }, i) => {
			const [x, y] = glyphAt(glyph);
			assert.ok(x > 0 && x < w && y > 0 && y < h);
			assert.equal(hit(x, y), i);
		});
		assert.equal(hit(-100, -100), -1);
		assert.equal(hit(NaN, NaN), -1);
	}
});

test('conjunct planets remain separately selectable', () => {
	const planets = PLANETS.map((p) => ({ ...p, az: 120, alt: 40 }));
	const { hit, glyphAt } = render({ planets }, 480, 480);
	planets.forEach(({ glyph }, i) => assert.equal(hit(...glyphAt(glyph)), i));
});

test('the light view aligns the Sun and only exposes the Sun to hit testing', () => {
	const planets = withSun(90, 0);
	const east = render({ light: true, roll: 0, planets }, 480, 480);
	const turned = render({ light: true, roll: 180, planets }, 480, 480);
	const [x, y] = east.glyphAt('☉');
	assert.ok(x > 400);
	assert.ok(Math.abs(y - 240) < 1);
	assert.ok(turned.glyphAt('☉')[0] < 80);
	assert.equal(east.hit(x, y), 0);
	assert.equal(east.hit(240, 240), -1);
	assert.equal(east.count('fillText'), 1);
});

test('a Sun behind the Earth remains selectable', () => {
	// Facing south puts the northern Sun toward the viewer; facing north puts it behind.
	const { hit, glyphAt } = render({ light: true, roll: 0, tilt: 60, planets: withSun(0, -30) });
	assert.equal(hit(...glyphAt('☉')), 0);
});

test('an unsized canvas is safe', () => {
	const { hit, canvas } = render({}, 0, 0);
	assert.equal(hit(0, 0), -1);
	assert.equal(canvas.calls.length, 0);
});

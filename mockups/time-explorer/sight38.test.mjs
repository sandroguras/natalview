// sight38.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {
	RING_OUTER,
	createView,
	formatLongitude,
	geoLongitude,
	isRetrograde,
	nearestIndex,
	norm360,
	overlaps,
	placeLabel,
	ringPoint,
	ringRadius,
	sight38,
	sightView,
	signIndex,
	starField,
	tickLength,
	tickStep,
	uprightAngle
} from './sight38.mjs';

const SIGNS = [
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
const close = (a, b, eps = 1e-7) => assert.ok(Math.abs(a - b) < eps, `${a} is not close to ${b}`);
const polar = (r, deg) => ringPoint([0, 0], deg, r);
const orbit = (r) => Array.from({ length: 72 }, (_, i) => polar(r, i * 5));

function fakeCanvas(clientWidth, clientHeight) {
	const calls = [];
	const ctx = new Proxy(
		{},
		{
			get: (target, key) =>
				key in target
					? target[key]
					: (...args) => {
							calls.push([key, ...args]);
							if (key === 'measureText') return { width: String(args[0]).length * 6 };
							if (String(key).startsWith('create')) return { addColorStop() {} };
							return undefined;
						}
		}
	);
	return { clientWidth, clientHeight, width: 0, height: 0, calls, getContext: () => ctx };
}

const scene = (extra = {}) => ({
	roll: 0,
	tilt: 32,
	dark: true,
	signs: SIGNS,
	earth: [1, 0],
	planet: polar(1.5, 20),
	fans: [0, 20, 40].map((deg, i) => ({ earth: polar(1, i * 10 - 10), planet: polar(1.5, deg), speed: i - 1 })),
	earthPath: orbit(1),
	planetPath: orbit(1.5),
	color: '#e88060',
	glyph: '♂',
	speed: -0.3,
	...extra
});
const texts = (canvas) => canvas.calls.filter(([name]) => name === 'fillText').map((call) => call[1]);

for (const [input, expected] of [
	[0, 0],
	[360, 0],
	[-30, 330],
	[725, 5]
]) {
	test(`norm360(${input}) is ${expected}`, () => assert.equal(norm360(input), expected));
}

for (const [planet, expected] of [
	[[2, 0], 0],
	[[2, 1], 45],
	[[1, 1], 90],
	[[0, 0], 180],
	[[1, -1], 270]
]) {
	test(`geocentric longitude of ${planet} from [1,0] is ${expected}`, () => {
		close(geoLongitude([1, 0], planet), expected);
	});
}

for (const [lon, expected] of [
	[0, 0],
	[29.999, 0],
	[30, 1],
	[-1, 11]
]) {
	test(`longitude ${lon} is in sign ${expected}`, () => assert.equal(signIndex(lon), expected));
}

test('formats degrees and minutes within a sign', () => {
	assert.equal(formatLongitude(42.5, SIGNS), '12°30′ Taurus');
});
test('formatting never rounds into the next sign', () => {
	assert.equal(formatLongitude(359.9999, SIGNS), '29°59′ Pisces');
});
test('formats short sign names', () => assert.equal(formatLongitude(245, SIGNS, true), '5°00′ Sag'));

test('only negative speed is retrograde', () => {
	assert.equal(isRetrograde(-0.1), true);
	assert.equal(isRetrograde(0), false);
	assert.equal(isRetrograde(0.1), false);
});

test('ring radius is the padded orbit bound', () => close(ringRadius([1, 0], [orbit(1.5)]), 2.65));
test('ring encloses the Sun and both orbits from any Earth position', () => {
	for (let deg = 0; deg < 360; deg += 10) {
		const earth = polar(1, deg);
		const radius = ringRadius(earth, [orbit(1), orbit(30)]);
		for (const p of [[0, 0], ...orbit(1), ...orbit(30)]) {
			assert.ok(Math.hypot(p[0] - earth[0], p[1] - earth[1]) < radius);
		}
	}
});
test('ring radius has a safe fallback', () => assert.equal(ringRadius([0, 0], []), 1));

const view = (extra = {}) => createView({ w: 400, h: 400, roll: 0, tilt: 0, earth: [1, 0], radius: 2, ...extra });

test('current Earth projects to the canvas centre', () => {
	const [x, y] = view({ roll: 73, tilt: 41 }).project([1, 0]);
	close(x, 200);
	close(y, 200);
});
test('longitude 90 points up at roll 0', () => {
	const [x, y] = view().project([1, 1]);
	close(x, 200);
	assert.ok(y < 200);
});
test('roll 90 turns longitude 0 to point up', () => {
	const [x, y] = view({ roll: 90 }).project([2, 0]);
	close(x, 200);
	assert.ok(y < 200);
});
test('tilt 60 halves vertical distances', () => {
	const v = view({ tilt: 60 });
	close((200 - v.project([1, 1])[1]) / (v.project([2, 0])[0] - 200), 0.5);
});

for (const [w, h] of [
	[230, 230],
	[480, 360],
	[950, 600]
]) {
	test(`outer ring fits ${w} by ${h}`, () => {
		const earth = [1, 0];
		const v = createView({ w, h, roll: 25, tilt: 32, earth, radius: 2.65 });
		for (let deg = 0; deg < 360; deg += 5) {
			const [x, y] = v.project(ringPoint(earth, deg, 2.65 * RING_OUTER));
			assert.ok(x >= 0 && x <= w && y >= 0 && y <= h);
		}
	});
}

test('Earth, planet and its longitude tick stay collinear when rolled and tilted', () => {
	const earth = polar(1, 57);
	const planet = polar(1.5, 131);
	const v = createView({ w: 640, h: 420, roll: 37, tilt: 48, earth, radius: 3 });
	const a = v.project(earth);
	const b = v.project(planet);
	const c = v.project(ringPoint(earth, geoLongitude(earth, planet), 3));
	const u = [b[0] - a[0], b[1] - a[1]];
	const t = [c[0] - a[0], c[1] - a[1]];
	close(u[0] * t[1] - u[1] * t[0], 0, 1e-6);
	assert.ok(u[0] * t[0] + u[1] * t[1] > 0);
});

test('ticks thin out on small rings and keep a length hierarchy', () => {
	assert.deepEqual([250, 100, 40].map(tickStep), [1, 5, 10]);
	assert.ok(tickLength(30) > tickLength(10));
	assert.ok(tickLength(10) > tickLength(5));
	assert.ok(tickLength(5) > tickLength(1));
});
test('label angles never turn text upside down', () => {
	for (let a = -3.1; a <= 3.1; a += 0.1) assert.ok(Math.cos(uprightAngle(a)) >= 0);
});
test('overlap detects intersection but not touching edges', () => {
	const box = { x: 0, y: 0, w: 10, h: 10 };
	assert.equal(overlaps(box, { x: 9, y: 9, w: 5, h: 5 }), true);
	assert.equal(overlaps(box, { x: 10, y: 0, w: 5, h: 5 }), false);
});
test('label placement avoids an occupied position', () => {
	const blocked = { x: 105, y: 90, w: 60, h: 20 };
	const box = placeLabel(100, 100, 40, 12, 8, [blocked], 200, 200);
	assert.equal(overlaps(box, blocked), false);
});
test('crowded labels still stay on the canvas', () => {
	const box = placeLabel(198, 198, 40, 12, 8, [{ x: 0, y: 0, w: 200, h: 200 }], 200, 200);
	assert.ok(box.x >= 0 && box.y >= 0 && box.x + box.w <= 200 && box.y + box.h <= 200);
});

for (const [distance, expected] of [
	[11.9, 0],
	[12, 0],
	[12.1, -1]
]) {
	test(`a sample ${distance}px away returns ${expected}`, () => {
		assert.equal(nearestIndex([[0, 0]], distance, 0), expected);
	});
}
test('the nearest of two samples wins', () =>
	assert.equal(
		nearestIndex(
			[
				[0, 0],
				[10, 0]
			],
			7,
			0
		),
		1
	));
test('no samples means no hit', () => assert.equal(nearestIndex([], 0, 0), -1));

test('stars are deterministic and within the unit square', () => {
	const stars = starField(40);
	assert.deepEqual(stars, starField(40));
	assert.ok(stars.every((s) => s.x >= 0 && s.x <= 1 && s.y >= 0 && s.y <= 1));
});

test('sets the DPR backing size and transform', () => {
	const before = Object.getOwnPropertyDescriptor(globalThis, 'devicePixelRatio');
	Object.defineProperty(globalThis, 'devicePixelRatio', { value: 2, configurable: true, writable: true });
	try {
		const canvas = fakeCanvas(230, 180);
		sight38(canvas, scene());
		assert.deepEqual([canvas.width, canvas.height], [460, 360]);
		assert.deepEqual(
			canvas.calls.find(([name]) => name === 'setTransform'),
			['setTransform', 2, 0, 0, 2, 0, 0]
		);
	} finally {
		if (before) Object.defineProperty(globalThis, 'devicePixelRatio', before);
		else delete globalThis.devicePixelRatio;
	}
});
test('returned hit finds a projected fan planet', () => {
	const data = scene({ roll: 15 });
	const hit = sight38(fakeCanvas(400, 400), data);
	const [x, y] = sightView(400, 400, data).project(data.fans[1].planet);
	assert.equal(hit(x + 3, y + 2), 1);
	assert.equal(hit.hit(x, y), 1);
});
test('returned hit misses empty space and empty fans', () => {
	assert.equal(sight38(fakeCanvas(400, 400), scene())(0, 0), -1);
	assert.equal(sight38(fakeCanvas(400, 400), scene({ fans: [] }))(200, 200), -1);
});
test('a hidden canvas is left untouched', () => {
	const canvas = fakeCanvas(0, 0);
	assert.equal(sight38(canvas, scene())(0, 0), -1);
	assert.equal(canvas.calls.length, 0);
});
test('narrow canvas uses short sign names', () => {
	const canvas = fakeCanvas(230, 230);
	sight38(canvas, scene());
	assert.ok(texts(canvas).includes('Sag'));
	assert.ok(!texts(canvas).includes('Sagittarius'));
});
test('wide light canvas uses full names and marks retrograde', () => {
	const canvas = fakeCanvas(950, 600);
	sight38(canvas, scene({ dark: false }));
	for (const name of SIGNS) assert.ok(texts(canvas).includes(name));
	assert.ok(texts(canvas).some((label) => label.endsWith('℞')));
});

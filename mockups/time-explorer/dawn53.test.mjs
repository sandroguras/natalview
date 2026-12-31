// dawn53.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { dawn53, frame53, project53 } from './dawn53.mjs';

const near = (actual, expected, message) =>
	assert.ok(Math.abs(actual - expected) < 1e-9, `${message ?? 'value'}: ${actual} vs ${expected}`);

function check(name, args) {
	for (const arg of args.flat()) {
		if (typeof arg === 'number') assert.ok(Number.isFinite(arg), `${name} received ${arg}`);
		if (typeof arg === 'string') assert.doesNotMatch(arg, /NaN|undefined|Infinity/, name);
	}
}

function fakeCanvas(width, height) {
	const log = [];
	const state = {};
	const gradient =
		(name) =>
		(...args) => {
			check(name, args);
			log.push([name, ...args]);
			return {
				addColorStop(offset, color) {
					check('addColorStop', [offset, color]);
					assert.ok(offset >= 0 && offset <= 1);
					log.push(['addColorStop', offset, color]);
				}
			};
		};
	const methods = {
		createLinearGradient: gradient('createLinearGradient'),
		createRadialGradient: gradient('createRadialGradient'),
		measureText: (text) => ({ width: text.length * 7 })
	};
	const ctx = new Proxy(state, {
		get(target, key) {
			if (key in methods) return methods[key];
			if (key in target) return target[key];
			return (...args) => {
				check(String(key), args);
				if (key === 'arc') assert.ok(args[2] >= 0, 'arc radius must not be negative');
				if (key === 'ellipse') assert.ok(args[2] >= 0 && args[3] >= 0, 'ellipse radii');
				log.push([String(key), ...args]);
			};
		},
		set(target, key, value) {
			check(String(key), [value]);
			target[key] = value;
			log.push([`set ${String(key)}`, typeof value === 'object' ? 'gradient' : value]);
			return true;
		}
	});
	return { clientWidth: width, clientHeight: height, width: 0, height: 0, getContext: () => ctx, log };
}

const line = (n, make) => Array.from({ length: n }, (_, i) => make(i));
const sun = { alt: -14, az: 96 };
const stars = [
	{ name: 'Alpha', alt: 60, az: 0, mag: 0.1 },
	{ name: 'Beta', alt: 25, az: 250, mag: 2.4 },
	{ name: 'Hidden', alt: -30, az: 180, mag: 1 },
	{ name: 'Gamma', alt: 40, az: 140, mag: 4.8 }
];
const base = {
	roll: 0,
	tilt: 25,
	dark: true,
	stars,
	planets: [{ name: 'Venus', color: '#f0c0a0', glyph: '♀', alt: 18, az: 110 }],
	sun,
	source: null,
	trail: line(25, (i) => ({ alt: -4 + i * 0.7, az: 100 + i * 0.5 })),
	cone: line(61, (i) => ({ alt: -14 + i * 0.85, az: 96 + i * 0.5 })),
	best: line(61, (i) => ({ alt: -14 + i * 0.6, az: 96 + i * 0.8 })),
	hover: -1
};
const source = { name: 'Sirius', alt: 6, az: 108 };

function position(star, w, h, options = base) {
	const { cx, cy, R } = frame53(w, h, options);
	const p = project53(star.alt, star.az, options.roll, options.tilt);
	return [cx + p.x * R, cy - p.y * R];
}

test('north is at the back and east is on the right at roll 0', () => {
	const north = project53(0, 0, 0, 25);
	near(north.x, 0);
	near(north.y, Math.sin((25 * Math.PI) / 180));
	assert.ok(north.z < 0);
	const east = project53(0, 90, 0, 25);
	near(east.x, 1);
	near(east.y, 0);
	assert.ok(project53(0, 180, 0, 25).z > 0);
});

test('roll brings its own azimuth to the back', () => {
	const p = project53(0, 90, 90, 30);
	near(p.x, 0);
	near(p.y, 0.5);
	near(project53(0, 0, 90, 30).x, -1);
});

test('the zenith ignores roll and every projected point stays on the unit sphere', () => {
	for (const roll of [0, 77, 200, -45]) {
		const p = project53(90, 12, roll, 25);
		near(p.x, 0);
		near(p.y, Math.cos((25 * Math.PI) / 180));
	}
	for (let alt = -90; alt <= 90; alt += 15) {
		for (let az = 0; az < 360; az += 30) {
			const p = project53(alt, az, 33, 48);
			near(Math.hypot(p.x, p.y, p.z), 1);
		}
	}
});

test('the whole horizon and sun fit inside the canvas', () => {
	for (const [w, h] of [
		[230, 260],
		[390, 420],
		[950, 560]
	]) {
		for (const tilt of [15, 25, 80]) {
			const options = { roll: 0, tilt, sun: { alt: -50, az: 180 } };
			const { cx, cy, R } = frame53(w, h, options);
			assert.ok(cx - R > 0 && cx + R < w);
			assert.ok(cy - R >= 0);
			assert.ok(cy + R * Math.sin((tilt * Math.PI) / 180) < h);
			const y = position(options.sun, w, h, options)[1];
			assert.ok(y > 0 && y < h);
		}
	}
});

test('both modes render finite values across sizes, themes and angles', () => {
	for (const [w, h] of [
		[230, 260],
		[390, 420],
		[950, 560]
	]) {
		for (const dark of [true, false]) {
			for (const tilt of [15, 25, 80]) {
				for (const roll of [0, 96, 275]) {
					for (const star of [null, source, { ...source, alt: -5 }]) {
						const canvas = fakeCanvas(w, h);
						const hit = dawn53(canvas, { ...base, dark, tilt, roll, source: star, hover: 0 });
						assert.equal(typeof hit, 'function');
						assert.ok(canvas.log.length > 100);
					}
				}
			}
		}
	}
});

test('missing, invalid and degenerate data are safe', () => {
	const same = line(61, () => ({ alt: 20, az: 90 }));
	const below = line(61, () => ({ alt: -20, az: 90 }));
	for (const cone of [[], same, below, [{ alt: NaN, az: 1 }], [{ alt: 5, az: 5 }]]) {
		dawn53(fakeCanvas(320, 320), { ...base, cone, best: undefined });
	}
	const bad = [
		{ name: 'Bad', alt: NaN, az: 0, mag: 1 },
		{ name: 'No mag', alt: 20, az: 10 }
	];
	dawn53(fakeCanvas(320, 320), { ...base, stars: bad, tilt: NaN, sun: null, source, trail: null });
	assert.equal(dawn53(fakeCanvas(320, 320), {})(160, 160), -1);
});

test('the backing store follows the device pixel ratio', () => {
	const before = Object.getOwnPropertyDescriptor(globalThis, 'devicePixelRatio');
	Object.defineProperty(globalThis, 'devicePixelRatio', {
		value: 2,
		configurable: true,
		writable: true
	});
	try {
		const canvas = fakeCanvas(390, 420);
		dawn53(canvas, base);
		assert.equal(canvas.width, 780);
		assert.equal(canvas.height, 840);
		assert.deepEqual(
			canvas.log.find(([name]) => name === 'setTransform'),
			['setTransform', 2, 0, 0, 2, 0, 0]
		);
	} finally {
		if (before) Object.defineProperty(globalThis, 'devicePixelRatio', before);
		else delete globalThis.devicePixelRatio;
	}
});

test('hit returns original star indexes and ignores empty sky', () => {
	for (const [w, h] of [
		[230, 260],
		[950, 560]
	]) {
		const hit = dawn53(fakeCanvas(w, h), base);
		for (const index of [0, 1, 3]) {
			const [x, y] = position(stars[index], w, h);
			assert.equal(hit(x, y), index);
			assert.equal(hit(x + 4, y - 3), index);
		}
		assert.equal(hit(1, 1), -1);
		assert.equal(hit(NaN, NaN), -1);
	}
});

test('hit skips stars below the horizon and prefers the nearest star', () => {
	const [w, h] = [600, 500];
	const hidden = [stars[2]];
	const hiddenHit = dawn53(fakeCanvas(w, h), { ...base, stars: hidden });
	assert.equal(hiddenHit(...position(hidden[0], w, h)), -1);
	const pair = [
		{ name: 'A', alt: 40, az: 90, mag: 1 },
		{ name: 'B', alt: 41, az: 90, mag: 1 }
	];
	const hit = dawn53(fakeCanvas(w, h), { ...base, stars: pair });
	assert.equal(hit(...position(pair[0], w, h)), 0);
	assert.equal(hit(...position(pair[1], w, h)), 1);
});

test('hover and source labels appear', () => {
	const canvas = fakeCanvas(390, 420);
	dawn53(canvas, { ...base, source, hover: 1 });
	const text = canvas.log.filter(([name]) => name === 'fillText').map(([, value]) => value);
	for (const label of ['N', 'E', 'S', 'W', 'Beta', 'Sirius']) assert.ok(text.includes(label), label);
});

test('the same input always draws the same picture', () => {
	const first = fakeCanvas(500, 460);
	const second = fakeCanvas(500, 460);
	dawn53(first, base);
	dawn53(second, base);
	assert.deepEqual(first.log, second.log);
});

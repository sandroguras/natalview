// plate36.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { plate36 } from './plate36.mjs';

function fakeCanvas(width = 600, height = width) {
	const calls = [];
	const state = {};
	const special = {
		measureText: (text) => ({ width: String(text).length * 6 }),
		createRadialGradient: () => ({ addColorStop() {} })
	};
	const ctx = new Proxy(state, {
		get(target, key) {
			if (key in target) return target[key];
			return (...args) => {
				calls.push({ name: key, args });
				return special[key]?.(...args);
			};
		}
	});
	return { clientWidth: width, clientHeight: height, width: 0, height: 0, calls, getContext: () => ctx };
}

const belt = Array.from({ length: 360 }, (_, i) => {
	const a = (i * Math.PI) / 180;
	return { x: 0.7155 * Math.cos(a), y: 0.2845 + 0.7155 * Math.sin(a) };
});
const planet = (x, y, glyph = '☉') => ({ x, y, glyph, color: '#fc6' });
const base = (extra = {}) => ({
	dark: true,
	selected: -1,
	hover: -1,
	planets: [],
	stars: [],
	grid: [],
	belt,
	signs: [...'♈♉♊♋♌♍♎♏♐♑♒♓'],
	roll: 0,
	lat: 51.5,
	...extra
});
const textAt = (canvas, text) => {
	const call = canvas.calls.find((c) => c.name === 'fillText' && c.args[0].replace('\uFE0E', '') === text);
	assert.ok(call, `${text} was not drawn`);
	return { x: call.args[1], y: call.args[2] };
};
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} is not ${b}`);

test('sets the backing store from the device pixel ratio', () => {
	const before = Object.getOwnPropertyDescriptor(globalThis, 'devicePixelRatio');
	Object.defineProperty(globalThis, 'devicePixelRatio', { value: 2, configurable: true });
	try {
		const canvas = fakeCanvas(300);
		plate36(canvas, base());
		assert.deepEqual([canvas.width, canvas.height], [600, 600]);
		const transform = canvas.calls.find((c) => c.name === 'setTransform');
		assert.deepEqual(transform.args, [2, 0, 0, 2, 0, 0]);
	} finally {
		if (before) Object.defineProperty(globalThis, 'devicePixelRatio', before);
		else delete globalThis.devicePixelRatio;
	}
});

test('hour scale runs clockwise with 12 at the top and 24 at the bottom', () => {
	const canvas = fakeCanvas();
	plate36(canvas, base());
	near(textAt(canvas, '12').x, 300);
	assert.ok(textAt(canvas, '12').y < 300);
	assert.ok(textAt(canvas, '18').x > 300);
	near(textAt(canvas, '24').x, 300);
	assert.ok(textAt(canvas, '24').y > 300);
	assert.ok(textAt(canvas, '6').x < 300);
});

test('hit returns the nearest planet in CSS coordinates, or -1', () => {
	const canvas = fakeCanvas();
	const hit = plate36(canvas, base({ planets: [planet(0.1, 0, 'A'), planet(0.16, 0, 'B')] }));
	const a = textAt(canvas, 'A');
	const b = textAt(canvas, 'B');
	assert.equal(hit(a.x, a.y), 0);
	assert.equal(hit(b.x, b.y), 1);
	assert.equal(hit(2, 2), -1);
});

test('roll turns the scale and the planets clockwise together', () => {
	const canvas = fakeCanvas();
	const hit = plate36(canvas, base({ roll: 90, planets: [planet(0, -0.5, 'A')] }));
	const a = textAt(canvas, 'A');
	assert.ok(a.x > 300);
	near(a.y, 300);
	assert.equal(hit(a.x, a.y), 0);
	assert.ok(textAt(canvas, '12').x > 300);
	near(textAt(canvas, '12').y, 300);
});

test('planets off the plate or not finite keep the other indices intact', () => {
	const canvas = fakeCanvas();
	const planets = [planet(NaN, 0, 'A'), planet(1.2, 0, 'B'), planet(-0.4, 0, 'C')];
	const hit = plate36(canvas, base({ planets }));
	const c = textAt(canvas, 'C');
	assert.equal(hit(c.x, c.y), 2);
	const drawn = canvas.calls.filter((k) => k.name === 'fillText').map((k) => k.args[0]);
	assert.ok(!drawn.includes('A\uFE0E') && !drawn.includes('B\uFE0E'));
});

test('curves break at discontinuities', () => {
	const canvas = fakeCanvas();
	const row = [-0.9, -0.85, 0.85, 0.9].map((x) => ({ x, y: 0.3 }));
	plate36(canvas, base({ belt: [], grid: [row], planets: [planet(0.5, 0, 'A')] }));
	const R = (textAt(canvas, 'A').x - 300) / 0.5;
	const used = (name, x) =>
		canvas.calls.some(
			(c) =>
				c.name === name &&
				Math.abs(c.args[0] - (300 + x * R)) < 1e-6 &&
				Math.abs(c.args[1] - (300 + 0.3 * R)) < 1e-6
		);
	assert.ok(used('lineTo', -0.85));
	assert.ok(used('moveTo', 0.85));
	assert.ok(!used('lineTo', 0.85));
	assert.ok(used('lineTo', 0.9));
});

test('never passes a nonfinite number to the canvas, at any size or theme', () => {
	const gap = belt.map((p, i) => (i > 40 && i < 60 ? { x: Infinity, y: NaN } : p));
	for (const size of [240, 390, 600, 900]) {
		for (const dark of [true, false]) {
			const canvas = fakeCanvas(size);
			plate36(
				canvas,
				base({
					dark,
					belt: gap,
					selected: 0,
					hover: 1,
					roll: 33,
					grid: [
						[
							{ x: 0, y: 0 },
							{ x: NaN, y: 0 },
							{ x: 0.1, y: 0.1 }
						],
						[null, { x: 0.2, y: 0 }]
					],
					planets: [planet(0.2, 0.3), planet(-0.2, 0.3), planet(NaN, NaN)],
					stars: [
						{ x: 0.1, y: -0.4, name: 'Vega', mag: 0 },
						{ x: NaN, y: 0, name: 'Lost', mag: 1 }
					]
				})
			);
			const numbers = canvas.calls.flatMap((c) => c.args).filter((v) => typeof v === 'number');
			assert.ok(numbers.every(Number.isFinite));
			const count = (name) => canvas.calls.filter((c) => c.name === name).length;
			assert.equal(count('save'), count('restore'));
		}
	}
});

test('labels the brightest stars first and limits labels on phones', () => {
	const canvas = fakeCanvas(320);
	const stars = Array.from({ length: 8 }, (_, i) => ({
		x: 0,
		y: 0.7 - i * 0.2,
		name: `Star${i}`,
		mag: 7 - i
	}));
	plate36(canvas, base({ belt: [], stars }));
	const names = canvas.calls
		.filter((c) => c.name === 'fillText' && c.args[0].startsWith('Star'))
		.map((c) => c.args[0]);
	assert.deepEqual(names, ['Star7', 'Star6', 'Star5', 'Star4']);
});

test('a canvas without layout is safe', () => {
	assert.equal(plate36(fakeCanvas(0), base())(0, 0), -1);
});

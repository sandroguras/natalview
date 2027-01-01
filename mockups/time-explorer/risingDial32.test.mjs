// risingDial32.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
	DIAL,
	buildDial,
	createProjection,
	formatDuration,
	hitDial,
	pointInPolygon,
	risingDial32
} from './risingDial32.mjs';

const SIGNS = 'Aries Taurus Gemini Cancer Leo Virgo Libra Scorpio Sagittarius Capricorn Aquarius Pisces'.split(' ');
const MINUTES = [62, 76, 104, 137, 158, 163, 163, 158, 137, 104, 76, 62];
const makeRows = (minutes = MINUTES) =>
	SIGNS.map((name, i) => ({ name, glyph: String.fromCodePoint(0x2648 + i), minutes: minutes[i] }));
const near = (actual, expected, epsilon = 1e-6) =>
	assert.ok(Math.abs(actual - expected) <= epsilon, `${actual} is not close to ${expected}`);

function fakeCanvas(width, height) {
	const texts = [];
	const methods = {
		measureText: (text) => ({ width: text.length * 5 }),
		fillText: (text) => texts.push(text),
		createLinearGradient: () => ({ addColorStop() {} }),
		createRadialGradient: () => ({ addColorStop() {} })
	};
	const ctx = new Proxy(methods, { get: (target, key) => target[key] ?? (() => {}) });
	return { clientWidth: width, clientHeight: height, width: 0, height: 0, texts, getContext: () => ctx };
}

test('ground reverses the projection of the base plane', () => {
	for (const tilt of [15, 42, 80]) {
		const view = createProjection(600, 480, tilt);
		for (const deg of [0, 37, 143, 222, 359]) {
			const point = view.ground(...view.project(0.8, deg));
			near(point.r, 0.8);
			near(Math.cos(((point.deg - deg) * Math.PI) / 180), 1);
		}
	}
});

test('tilt is limited to 15-80 degrees', () => {
	assert.equal(createProjection(500, 500, 2).s, createProjection(500, 500, 15).s);
	assert.equal(createProjection(500, 500, 90).s, createProjection(500, 500, 80).s);
});

test('bar heights are proportional to minutes', () => {
	const { bars } = buildDial(600, 600, makeRows());
	bars.forEach((bar, i) => near(bar.height, (MINUTES[i] / 163) * DIAL.height));
});

test('empty and invalid durations stay finite', () => {
	for (const minutes of [Array(12).fill(0), Array(12).fill(NaN)]) {
		const { bars } = buildDial(400, 400, makeRows(minutes));
		assert.ok(bars.every((bar) => bar.height === 0 && bar.top.flat().every(Number.isFinite)));
	}
});

test('Aries starts at the left and signs run counter-clockwise', () => {
	const { bars, cx, cy } = buildDial(600, 600, makeRows(Array(12).fill(0)), { roll: 0, tilt: 80 });
	assert.ok(bars[0].center[0] < cx && bars[0].center[1] > cy);
	assert.ok(bars[3].center[0] > cx && bars[3].center[1] > cy);
	assert.ok(bars[6].center[0] > cx && bars[6].center[1] < cy);
});

test('wedges are ordered from rear to front', () => {
	for (const roll of [-725, 0, 15, 44, 190]) {
		const { order } = buildDial(600, 600, makeRows(), { roll, tilt: 30 });
		const depths = order.map((bar) => Math.sin((bar.mid * Math.PI) / 180));
		assert.equal(new Set(order.map((bar) => bar.index)).size, 12);
		depths.slice(1).forEach((depth, i) => assert.ok(depth <= depths[i] + 1e-12));
	}
});

test('only walls facing the camera are built', () => {
	const { bars } = buildDial(600, 600, makeRows(), { roll: 15, tilt: 30 });
	const kinds = (i) => bars[i].faces.map((face) => face.kind);
	assert.ok(kinds(2).includes('outer') && !kinds(2).includes('inner'));
	assert.ok(kinds(8).includes('inner') && !kinds(8).includes('outer'));
});

test('each visible top and each glyph returns its own sign', () => {
	for (const roll of [-370, 0, 13, 95, 271]) {
		const scene = buildDial(600, 600, makeRows(), { roll, tilt: 80 });
		for (const bar of scene.bars) {
			assert.equal(hitDial(scene, ...bar.center), bar.index);
			assert.equal(hitDial(scene, ...bar.glyph), bar.index);
		}
	}
});

test('hollow center, outside and invalid coordinates return -1', () => {
	const scene = buildDial(600, 600, makeRows(), { tilt: 80 });
	assert.equal(hitDial(scene, ...scene.project(0, 0)), -1);
	assert.equal(hitDial(scene, 0, 0), -1);
	assert.equal(hitDial(scene, NaN, NaN), -1);
});

test('a tall front wall blocks the sign behind it', () => {
	const options = { roll: 15, tilt: 15 };
	const empty = buildDial(600, 600, makeRows(Array(12).fill(0)), options);
	const tall = buildDial(600, 600, makeRows(SIGNS.map((_, i) => (i === 2 ? 120 : 0))), options);
	const point = tall.project(DIAL.outer, 270, DIAL.height * 0.7);
	assert.equal(hitDial(empty, ...point), 8);
	assert.equal(hitDial(tall, ...point), 2);
});

test('bars, glyphs and pointers fit from 240 to 900 pixels', () => {
	for (const [width, height] of [
		[240, 240],
		[320, 240],
		[600, 420],
		[900, 900]
	]) {
		for (const tilt of [15, 45, 80]) {
			for (const roll of [0, 15]) {
				const scene = buildDial(width, height, makeRows(), { roll, tilt });
				const reach = scene.glyphRadius + scene.pointerSize;
				const inside = ([x, y], pad = 0) =>
					x - pad >= 0 && y - pad >= 0 && x + pad <= width && y + pad <= height;
				for (const bar of scene.bars) {
					assert.ok(
						bar.top.every((point) => inside(point)),
						`top at ${width}x${height}, tilt ${tilt}`
					);
					assert.ok(inside(bar.glyph, reach), `glyph at ${width}x${height}, tilt ${tilt}`);
				}
			}
		}
	}
});

test('point in polygon handles a concave shape', () => {
	const shape = [
		[0, 0],
		[6, 0],
		[6, 6],
		[4, 6],
		[4, 2],
		[2, 2],
		[2, 6],
		[0, 6]
	];
	assert.equal(pointInPolygon(1, 4, shape), true);
	assert.equal(pointInPolygon(3, 4, shape), false);
});

test('durations carry rounded minutes into the hour', () => {
	assert.equal(formatDuration(0), '0:00');
	assert.equal(formatDuration(65), '1:05');
	assert.equal(formatDuration(119.6), '2:00');
});

test('rendering sets the DPR backing size and returns a CSS-pixel hit test', () => {
	const previous = Object.getOwnPropertyDescriptor(globalThis, 'devicePixelRatio');
	Object.defineProperty(globalThis, 'devicePixelRatio', { value: 2, configurable: true, writable: true });
	try {
		for (const dark of [true, false]) {
			const canvas = fakeCanvas(600, 500),
				options = { roll: 20, tilt: 70 };
			const hit = risingDial32(canvas, makeRows(), { ...options, dark, active: 1, selected: 4, hover: 7 });
			assert.deepEqual([canvas.width, canvas.height], [1200, 1000]);
			assert.equal(canvas.texts.filter((text) => text.endsWith('\uFE0E')).length, 12);
			assert.ok(canvas.texts.includes('2:38'));
			const scene = buildDial(600, 500, makeRows(), options);
			assert.equal(hit(...scene.bars[4].glyph), 4);
		}
	} finally {
		if (previous) Object.defineProperty(globalThis, 'devicePixelRatio', previous);
		else delete globalThis.devicePixelRatio;
	}
});

test('a canvas without a layout size is safe', () => {
	assert.equal(risingDial32(fakeCanvas(0, 0), makeRows(), {})(10, 10), -1);
});

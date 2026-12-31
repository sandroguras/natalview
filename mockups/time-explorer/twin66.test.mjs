// twin66.test.mjs
// Written without a runtime at hand: not yet executed. Run with `node --test`.
import assert from 'node:assert/strict';
import test from 'node:test';
import { twin66 } from './twin66.mjs';

const EVEN = [0, 51, 103, 154, 206, 257, 309];
const NUMERIC = new Set([
	'arc',
	'ellipse',
	'moveTo',
	'lineTo',
	'bezierCurveTo',
	'fillRect',
	'clearRect',
	'translate',
	'scale',
	'rotate',
	'setTransform',
	'createRadialGradient',
	'createLinearGradient'
]);

function fakeCanvas(width, height = width) {
	const calls = [];
	const state = {};
	const ctx = new Proxy(state, {
		get(target, key) {
			if (key in target) return target[key];
			return (...args) => {
				calls.push([key, args]);
				if (NUMERIC.has(key)) {
					for (const v of args) {
						if (typeof v !== 'boolean') assert.ok(Number.isFinite(v), `${String(key)} received ${v}`);
					}
				}
				if (key === 'arc') assert.ok(args[2] >= 0, 'negative arc radius');
				if (key === 'ellipse') assert.ok(args[2] >= 0 && args[3] >= 0, 'negative ellipse radius');
				if (String(key).startsWith('create')) {
					return {
						addColorStop(offset, color) {
							assert.ok(offset >= 0 && offset <= 1);
							assert.equal(typeof color, 'string');
						}
					};
				}
				return undefined;
			};
		}
	});
	return { clientWidth: width, clientHeight: height, width: 0, height: 0, calls, getContext: () => ctx };
}

function render(options = {}, width = 400, height = width) {
	const canvas = fakeCanvas(width, height);
	const hit = twin66(canvas, {
		dark: true,
		roll: 0,
		tilt: 55,
		natal: EVEN,
		match: EVEN,
		phase: 1,
		selected: -1,
		hover: -1,
		...options
	});
	return { canvas, hit };
}

/** Area and centroid of every clickable region, found only through hit(). */
function regions(hit, width, height = width, step = 2) {
	const out = Array.from({ length: 7 }, () => ({ area: 0, x: 0, y: 0 }));
	for (let y = 0; y <= height; y += step) {
		for (let x = 0; x <= width; x += step) {
			const i = hit(x, y);
			assert.ok(Number.isInteger(i) && i >= -1 && i < 7);
			if (i < 0) continue;
			out[i].area += step * step;
			out[i].x += x * step * step;
			out[i].y += y * step * step;
		}
	}
	return out.map(({ area, x, y }) => ({ area, x: x / area, y: y / area }));
}

const near = (a, b, tolerance = 1) =>
	assert.ok(Math.hypot(a.x - b.x, a.y - b.y) <= tolerance, `${JSON.stringify(a)} is not near ${JSON.stringify(b)}`);

test('overlapping bodies stay clickable at every angle and size', () => {
	const charts = {
		same: Array(7).fill(12),
		tight: [100, 101, 102, 103, 104, 105, 106],
		chain: [0, 9, 18, 27, 36, 45, 54],
		wrap: [357, 359, 1, 3, 358, 0, 2],
		opposite: [90, 90, 90, 90, 270, 270, 270],
		mirrored: [80, 100, 260, 280, 90, 270, 85]
	};
	for (const size of [220, 390, 950]) {
		const step = size > 500 ? 4 : 2;
		for (const tilt of [15, 35, 60, 90]) {
			for (const roll of [0, 45, 90, 180, 270]) {
				for (const [name, match] of Object.entries(charts)) {
					const { hit } = render({ match, tilt, roll }, size);
					regions(hit, size, size, step).forEach(({ area }, i) => {
						assert.ok(
							area >= 60,
							`${name}: planet ${i} has ${area}px at size ${size}, tilt ${tilt}, roll ${roll}`
						);
					});
				}
			}
		}
	}
});

test('interpolation crosses 0 Aries by the shortest arc in both directions', () => {
	const at = (lon) => [lon, ...EVEN.slice(1)];
	const expected = regions(render({ natal: at(0), match: at(0) }).hit, 400)[0];
	for (const [from, to] of [
		[350, 10],
		[10, 350],
		[-10, 370]
	]) {
		const actual = regions(render({ natal: at(from), match: at(to), phase: 0.5 }).hit, 400)[0];
		near(actual, expected);
	}
});

test('phase endpoints show natal and match, and out-of-range phases are clamped', () => {
	const match = EVEN.map((lon) => lon + 20);
	const natalView = regions(render({ match: EVEN }).hit, 400);
	const matchView = regions(render({ natal: match, match }).hit, 400);
	for (const phase of [0, -3]) {
		regions(render({ match, phase }).hit, 400).forEach((r, i) => near(r, natalView[i]));
	}
	for (const phase of [1, 4]) {
		regions(render({ match, phase }).hit, 400).forEach((r, i) => near(r, matchView[i]));
	}
});

test('roll turns the disk and a lower tilt flattens it', () => {
	const left = regions(render({ tilt: 90 }).hit, 400)[0];
	assert.ok(left.x < 80 && Math.abs(left.y - 200) < 6);
	const bottom = regions(render({ tilt: 90, roll: 90 }).hit, 400)[0];
	assert.ok(bottom.y > 320 && Math.abs(bottom.x - 200) < 6);
	const flat = regions(render({ tilt: 20, roll: 90 }).hit, 400)[0];
	assert.ok(flat.y > 200 && flat.y < bottom.y - 60);
	const turned = regions(render({ tilt: 90, roll: 360 }).hit, 400)[0];
	near(turned, left);
});

test('Earth, corners and points outside the canvas are not planets', () => {
	const { hit } = render({ tilt: 90 }, 500);
	for (const [x, y] of [
		[250, 250],
		[0, 0],
		[500, 500],
		[-5, 250],
		[250, 505],
		[NaN, 10]
	]) {
		assert.equal(hit(x, y), -1);
	}
});

test('selection and hover change the drawing without moving hit areas', () => {
	const plain = render();
	const marked = render({ selected: 6, hover: 1 });
	assert.ok(marked.canvas.calls.length > plain.canvas.calls.length);
	const before = regions(plain.hit, 400);
	regions(marked.hit, 400).forEach((r, i) => assert.deepEqual(r, before[i]));
});

test('uses a device pixel backing store while hits remain in CSS pixels', () => {
	const previous = Object.getOwnPropertyDescriptor(globalThis, 'devicePixelRatio');
	const expected = regions(render({}, 320, 360).hit, 320, 360);
	try {
		Object.defineProperty(globalThis, 'devicePixelRatio', { value: 2, configurable: true, writable: true });
		const { canvas, hit } = render({}, 320, 360);
		assert.deepEqual([canvas.width, canvas.height], [640, 720]);
		assert.deepEqual(canvas.calls.find(([key]) => key === 'setTransform')[1], [2, 0, 0, 2, 0, 0]);
		assert.deepEqual(regions(hit, 320, 360), expected);
	} finally {
		if (previous) Object.defineProperty(globalThis, 'devicePixelRatio', previous);
		else delete globalThis.devicePixelRatio;
	}
});

test('draws all signs and planet glyphs in both themes', () => {
	for (const dark of [true, false]) {
		const { canvas } = render({ dark });
		const text = canvas.calls
			.filter(([key]) => key === 'fillText')
			.map(([, args]) => args[0])
			.join('');
		for (const glyph of '♈♉♊♋♌♍♎♏♐♑♒♓☉☽☿♀♂♃♄') assert.ok(text.includes(glyph), `missing ${glyph}`);
		const saves = canvas.calls.filter(([key]) => key === 'save').length;
		const restores = canvas.calls.filter(([key]) => key === 'restore').length;
		assert.equal(saves, restores);
	}
});

test('leaves chart data untouched and handles a hidden canvas', () => {
	const natal = Object.freeze([...EVEN]);
	const match = Object.freeze(EVEN.map((lon) => lon + 170));
	assert.doesNotThrow(() => render({ natal, match, phase: 0.4 }));
	const { hit, canvas } = render({}, 0);
	assert.equal(hit(0, 0), -1);
	assert.equal(canvas.calls.length, 0);
});

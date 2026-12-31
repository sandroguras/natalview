// wings71.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { wings71 } from './wings71.mjs';

const SIZES = [
	[220, 180],
	[320, 240],
	[480, 330],
	[768, 520],
	[950, 640]
];

function mock(w, h, layered = false) {
	const calls = [];
	const layers = [];
	const state = {};
	const ctx = new Proxy(state, {
		get(target, key) {
			if (key in target) return target[key];
			if (key === 'measureText') return (text) => ({ width: String(text).length * 6 });
			return (...args) => {
				for (const arg of args) {
					if (typeof arg === 'number') assert.ok(Number.isFinite(arg), `${String(key)}: finite arguments`);
				}
				if (key === 'arc') assert.ok(args[2] >= 0, 'arc radius is not negative');
				calls.push({ name: key, args, align: target.textAlign });
				if (String(key).endsWith('Gradient')) {
					return { addColorStop: (stop) => assert.ok(stop >= 0 && stop <= 1) };
				}
				return undefined;
			};
		},
		set(target, key, value) {
			target[key] = value;
			return true;
		}
	});
	const canvas = { clientWidth: w, clientHeight: h, width: 0, height: 0, getContext: () => ctx };
	if (layered) {
		canvas.ownerDocument = {
			createElement() {
				const layer = mock(w, h);
				layers.push(layer);
				return layer.canvas;
			}
		};
	}
	return { canvas, calls, layers };
}

function geometry(w, h) {
	const R = Math.min(w * 0.3, h * 0.46);
	const pad = w < 420 ? 5 : 16;
	const gap = Math.max(8, w * 0.012);
	const wing = w / 2 - R - gap - pad;
	const half = Math.min(R * 0.86, h / 2 - 18);
	return {
		R,
		disk: (x, y) => [w / 2 + x * R, h / 2 + y * R],
		wing: (dt, lat) => [w / 2 + (dt < 0 ? -1 : 1) * (R + gap) + (dt / 11) * wing, h / 2 - (lat / 45) * half]
	};
}

const options = (extra = {}) => ({
	dark: true,
	groups: [],
	history: [],
	selected: -1,
	hover: -1,
	scale: 1,
	grid: false,
	year: 2001,
	...extra
});
const texts = (calls) => calls.filter((call) => call.name === 'fillText');
const hasArc = (calls, x, y, r) =>
	calls.some(
		({ name, args }) =>
			name === 'arc' &&
			Math.abs(args[0] - x) < 1e-6 &&
			Math.abs(args[1] - y) < 1e-6 &&
			Math.abs(args[2] - r) < 1e-6
	);

for (const [w, h] of SIZES) {
	test(`projects and hits groups and wings at ${w}px`, () => {
		const { canvas } = mock(w, h);
		const g = geometry(w, h);
		const groups = [
			{ id: 'A', x: -0.5, y: -0.4, area: 300 },
			{ id: 'B', x: 0.6, y: 0.3, area: 80 },
			{ id: 'C', x: 0, y: 0.8, area: 10 }
		];
		const history = [
			{ dt: -11, lat: 25, area: 90 },
			{ dt: -0.5, lat: -12, area: 400 },
			{ dt: 0, lat: 8, area: 20 },
			{ dt: 11, lat: -30, area: 900 }
		];
		const hit = wings71(canvas, options({ groups, history }));
		groups.forEach((p, i) => assert.equal(hit(...g.disk(p.x, p.y)), i));
		history.forEach((p, i) => assert.equal(hit(...g.wing(p.dt, p.lat)), 1000 + i));
		assert.equal(hit(w / 2, h / 2), -1);
		assert.equal(hit(0, 0), -1);
		assert.equal(hit(NaN, 10), -1);
	});

	test(`keeps labels inside the canvas at ${w}px`, () => {
		const places = [
			[-0.97, 0],
			[0.97, 0],
			[0, -0.97],
			[0, 0.97]
		];
		const groups = places.map(([x, y], i) => ({ id: `AR1234${i}`, x, y, area: 1200 }));
		groups.forEach((group, index) => {
			const { canvas, calls } = mock(w, h);
			wings71(canvas, options({ groups, selected: index, scale: 3 }));
			const labels = texts(calls).filter(({ args }) => args[0] === group.id || args[0] === '1200 MSH');
			assert.equal(labels.length, 2);
			for (const {
				args: [text, x, y],
				align
			} of labels) {
				assert.equal(align, 'left');
				assert.ok(x >= 0 && x + text.length * 6 <= w);
				assert.ok(y >= 10 && y <= h);
			}
		});
	});
}

test('left wing is the past, right wing the future, and north is up', () => {
	const [w, h] = [950, 640];
	const { canvas } = mock(w, h);
	const history = [
		{ dt: -11, lat: 20, area: 9 },
		{ dt: 11, lat: -20, area: 9 }
	];
	const hit = wings71(canvas, options({ history }));
	const g = geometry(w, h);
	const [x0, y0] = g.wing(-11, 20);
	const [x1, y1] = g.wing(11, -20);
	assert.ok(Math.abs(x0 - 16) < 1e-6 && Math.abs(x1 - (w - 16)) < 1e-6);
	assert.ok(y0 < h / 2 && y1 > h / 2);
	assert.equal(hit(x0, y0), 1000);
	assert.equal(hit(x1, y1), 1001);
});

test('draws spots at corrected-area radius for both scales, with a visible minimum', () => {
	const [w, h] = [950, 640];
	const g = geometry(w, h);
	const groups = [
		{ id: 'big', x: 0.2, y: -0.3, area: 1000 },
		{ id: 'tiny', x: -0.4, y: 0.1, area: 0 }
	];
	for (const scale of [1, 3]) {
		const { canvas, calls } = mock(w, h);
		wings71(canvas, options({ groups, scale }));
		assert.ok(hasArc(calls, ...g.disk(0.2, -0.3), Math.sqrt(2000 / 1e6) * g.R * scale));
		assert.ok(hasArc(calls, ...g.disk(-0.4, 0.1), 1.6));
	}
});

test('a small spot near a large one can still be picked', () => {
	const [w, h] = [950, 640];
	const groups = [
		{ id: 'large', x: 0, y: 0, area: 3000 },
		{ id: 'small', x: 0.18, y: 0, area: 10 }
	];
	const hit = wings71(mock(w, h).canvas, options({ groups, scale: 3 }));
	const g = geometry(w, h);
	assert.equal(hit(...g.disk(0, 0)), 0);
	assert.equal(hit(...g.disk(0.18, 0)), 1);
});

test('labels selected and hovered items once each', () => {
	const groups = [
		{ id: 'one', x: -0.3, y: 0, area: 120 },
		{ id: 'two', x: 0.3, y: 0, area: 240 }
	];
	const history = [{ dt: 2.5, lat: -14, area: 77 }];
	const run = (extra) => {
		const { canvas, calls } = mock(768, 520);
		wings71(canvas, options({ groups, history, ...extra }));
		return texts(calls).map(({ args }) => args[0]);
	};
	const pair = run({ selected: 0, hover: 1 });
	for (const label of ['one', '120 MSH', 'two', '240 MSH']) assert.ok(pair.includes(label));
	assert.equal(run({ selected: 1, hover: 1 }).filter((label) => label === 'two').length, 1);
	assert.ok(run({ selected: 'two' }).includes('two'));
	const wing = run({ hover: 1000 });
	assert.ok(wing.includes('2003.5 · −14.0°'));
	assert.ok(wing.includes('77 MSH'));
	assert.ok(run({ hover: 1999, selected: 50 }).length > 0);
});

test('labels the outer years', () => {
	const { canvas, calls } = mock(950, 640);
	wings71(canvas, options());
	const labels = texts(calls).map(({ args }) => args[0]);
	for (const label of ['1990', '2001', '2012']) assert.ok(labels.includes(label));
});

test('draws the dashed grid only when requested, in both themes', () => {
	for (const dark of [true, false]) {
		for (const grid of [true, false]) {
			const { canvas, calls } = mock(480, 330);
			wings71(canvas, options({ dark, grid }));
			const dashed = calls.some(({ name, args }) => name === 'setLineDash' && args[0].length > 0);
			assert.equal(dashed, grid);
		}
	}
});

test('handles empty, missing, invalid and zero-size input', () => {
	assert.equal(wings71(mock(320, 240).canvas, options())(160, 120), -1);
	assert.equal(wings71(mock(320, 240).canvas)(160, 120), -1);
	assert.equal(wings71(mock(320, 240).canvas, { groups: null, history: null })(1, 1), -1);
	assert.equal(wings71(mock(0, 0).canvas, options())(0, 0), -1);
	const hit = wings71(
		mock(320, 240).canvas,
		options({
			groups: [null, { id: 'bad', x: NaN, y: 0, area: 10 }, { id: 'off', x: 2, y: 0, area: 10 }],
			history: [null, { dt: 12, lat: 0, area: 1 }, { dt: 1, lat: NaN, area: 1 }, { dt: -3, lat: 10 }]
		})
	);
	assert.equal(hit(160, 120), -1);
	assert.equal(hit(...geometry(320, 240).wing(-3, 10)), 1003);
});

test('sizes the backing store for device pixels', () => {
	const before = globalThis.devicePixelRatio;
	globalThis.devicePixelRatio = 2;
	try {
		const { canvas, calls } = mock(320, 240);
		wings71(canvas, options());
		assert.deepEqual([canvas.width, canvas.height], [640, 480]);
		assert.deepEqual(calls.find(({ name }) => name === 'setTransform').args, [2, 0, 0, 2, 0, 0]);
	} finally {
		globalThis.devicePixelRatio = before;
	}
});

test('batches 50,000 points and reuses the static layer on hover', () => {
	const history = Array.from({ length: 50000 }, (_, i) => ({
		dt: -11 + (22 * i) / 49999,
		lat: ((i * 37) % 70) - 35,
		area: (i * 13) % 1000
	}));
	const { canvas, calls, layers } = mock(950, 640, true);
	wings71(canvas, options({ history }));
	assert.equal(layers.length, 1);
	const drawn = layers[0].calls;
	assert.ok(drawn.filter(({ name }) => name === 'fillRect').length >= 50000);
	assert.ok(drawn.filter(({ name }) => name === 'beginPath').length < 100);
	const before = drawn.length;
	calls.length = 0;
	const hit = wings71(canvas, options({ history, hover: 1000 }));
	assert.equal(layers.length, 1);
	assert.equal(drawn.length, before);
	assert.ok(calls.some(({ name }) => name === 'drawImage'));
	assert.ok(calls.length < 100);
	assert.ok(hit(...geometry(950, 640).wing(-11, -35)) >= 1000);
	wings71(canvas, options({ history, dark: false }));
	assert.equal(layers.length, 2);
});

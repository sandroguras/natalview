import test from 'node:test';
import assert from 'node:assert/strict';
import { sky16 } from './sky.mjs';
import { trace10 } from './vector.mjs';

// sky16 draws the dome for any kind other than the three it names.
const KINDS = ['Sky Dome', 'Sky Sphere', 'Horizon', 'Local Space'];
const SIZES = [
	[120, 100],
	[800, 500]
];
const ALTITUDES = [60, 35, 10, -15, -40, -70, 5, 25, -5, 80];
const POINTS = ALTITUDES.map((alt, i) => ({ i, alt, az: i * 36 + 5 })).reverse();
const colors = ALTITUDES.map((_, i) => `#${i}08040`);
const glyph = ALTITUDES.map((_, i) => `g${i}`);
const names = ALTITUDES.map((_, i) => `Body ${i}`);
const visible = (kind) => ALTITUDES.flatMap((alt, i) => (kind === 'Sky Dome' && alt < 0 ? [] : [i]));

function canvas() {
	const calls = [],
		stack = [];
	let dash = [];
	const state = {
		fillStyle: '#000000',
		strokeStyle: '#000000',
		lineWidth: 1,
		lineCap: 'butt',
		lineJoin: 'miter',
		globalAlpha: 1,
		font: '10px Arial',
		textAlign: 'start',
		textBaseline: 'alphabetic',
		shadowBlur: 0
	};
	const ctx = {
		...state,
		getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }),
		getLineDash: () => [...dash],
		measureText: (text) => ({ width: text.length * 6 })
	};
	const effects = {
		save: () => stack.push([Object.fromEntries(Object.keys(state).map((k) => [k, ctx[k]])), dash]),
		restore() {
			const [saved, oldDash] = stack.pop();
			Object.assign(ctx, saved);
			dash = oldDash;
		},
		setLineDash: (next) => {
			dash = [...next];
		},
		createLinearGradient: () => ({ addColorStop() {} }),
		arc: (x, y, r) => assert.ok(r >= 0, 'arc radius must not be negative')
	};
	for (const name of [
		'beginPath',
		'moveTo',
		'lineTo',
		'closePath',
		'fill',
		'stroke',
		'fillRect',
		'fillText',
		...Object.keys(effects)
	])
		ctx[name] = (...args) => {
			for (const n of args.flat()) if (typeof n === 'number') assert.ok(Number.isFinite(n), `${name} got ${n}`);
			calls.push([name, ...args]);
			return effects[name]?.(...args);
		};
	return { ctx, calls, stack, state };
}

function draw(kind, [w, h], { ctx, points = POINTS, pane = {}, ...options } = {}) {
	const p = { kind, ...pane };
	sky16(p, ctx ?? canvas().ctx, w, h, points, colors, {
		dark: true,
		glyph,
		names,
		selected: -1,
		hover7: -1,
		rad: Math.PI / 180,
		clamp: (v, lo, hi) => Math.max(lo, Math.min(hi, v)),
		...options
	});
	return p;
}

for (const kind of KINDS) {
	for (const size of SIZES) {
		const [w, h] = size;
		test(`${kind} draws and exports at ${w}x${h}`, () => {
			const plain = canvas(),
				traced = canvas();
			const p = draw(kind, size, { ctx: plain.ctx });
			assert.deepEqual(
				p.list.map((b) => b.i),
				names.map((_, i) => i)
			);
			assert.deepEqual([...new Set(p.hits.map((b) => b.i))].sort(), visible(kind));
			for (const { x, y, r } of p.hits) assert.ok(x >= 0 && x <= w && y >= 0 && y <= h && r > 0);
			const labels = plain.calls.filter(([name]) => name === 'fillText').map(([, text]) => text);
			assert.deepEqual(
				labels.filter((t) => glyph.includes(t)).sort(),
				visible(kind).map((i) => glyph[i])
			);
			assert.ok(labels.includes('N'));
			assert.equal(labels.includes('NE'), w > 210, 'small canvases omit intermediate directions');
			assert.equal(plain.stack.length, 0);
			for (const key of Object.keys(plain.state)) assert.equal(plain.ctx[key], plain.state[key], `${key} leaked`);

			const trace = trace10(traced.ctx, w, h);
			assert.deepEqual(draw(kind, size, { ctx: trace.ctx }), p);
			const svg = trace.svg();
			assert.deepEqual(traced.calls, plain.calls, 'tracing must not alter canvas drawing');
			assert.deepEqual(trace.skipped(), []);
			assert.ok(svg.startsWith('<svg ') && svg.endsWith('</svg>') && svg.includes(`viewBox="0 0 ${w} ${h}"`));
			assert.doesNotMatch(svg, /NaN|Infinity|undefined/);
			assert.deepEqual(
				[...svg.matchAll(/>([^<]+)<\/text>/g)].map((m) => m[1]),
				labels
			);
			assert.match(svg, /<path [^>]*stroke-dasharray="/);
		});
	}

	test(`${kind} keeps east and west on the correct sides`, () => {
		const points = [
			{ i: 0, alt: 0, az: 90 },
			{ i: 1, alt: 0, az: 270 }
		];
		const p = draw(kind, [800, 500], { points });
		const [east, west] = [0, 1].map((i) => p.hits.findLast((hit) => hit.i === i));
		assert.ok((east.x - west.x) * (kind === 'Horizon' ? -1 : 1) > 100);
		assert.ok(Math.abs(east.y - west.y) < 1e-6);
	});

	test(`${kind} handles focus, invalid points and unusable canvases`, () => {
		const p = draw(kind, [800, 500], { selected: 5, hover7: 2, points: [...POINTS, { i: 3, alt: NaN, az: 0 }] });
		assert.equal(p.list.length, 10);
		assert.ok(p.detail.startsWith('Body 2 · altitude 10.0° · azimuth 77.0° E'));
		const blank = canvas(),
			empty = draw(kind, [40, 40], { ctx: blank.ctx });
		assert.deepEqual([blank.calls.length, empty.hits.length, empty.list.length], [0, 0, 10]);
	});
}

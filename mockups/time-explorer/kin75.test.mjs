// kin75.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { kin75, layout75 } from './kin75.mjs';

const SIZES = [
	[220, 260],
	[220, 420],
	[320, 420],
	[600, 480],
	[950, 640]
];
const textWidth = (text, px) => String(text).length * px * 0.6;

function mockCanvas(clientWidth, clientHeight) {
	const calls = [];
	const record = (name, args) => {
		for (const arg of args) {
			if (typeof arg === 'number') assert.ok(Number.isFinite(arg), `${name} got ${arg}`);
		}
		calls.push([name, ...args]);
	};
	const state = { font: '10px sans-serif' };
	const ctx = new Proxy(state, {
		get(target, key) {
			if (key in target) return target[key];
			const name = String(key);
			if (name === 'measureText') {
				return (text) => ({ width: textWidth(text, Number(/([\d.]+)px/.exec(target.font)[1])) });
			}
			if (name.startsWith('create')) {
				return (...args) => {
					record(name, args);
					return { addColorStop: (stop, color) => record('addColorStop', [stop, color]) };
				};
			}
			return (...args) => record(name, args);
		},
		set(target, key, value) {
			target[key] = value;
			return true;
		}
	});
	return { clientWidth, clientHeight, width: 0, height: 0, calls, getContext: () => ctx };
}

function family() {
	return ['YOU', 'PARENT', 'PARTNER', 'CHILD'].map((role, p) => ({
		role,
		letter: 'ABCD'[p],
		year: [1990, 1962, 1988, 2018][p],
		lons: Array.from({ length: 10 }, (_, i) => (i * 36 + p * 7) % 360)
	}));
}

const settings = (extra = {}) => ({
	dark: true,
	people: family(),
	links: [
		{ a: 0, b: 1, i: 0, j: 1, color: '#ffcc66' },
		{ a: 0, b: 2, i: 3, j: 4, color: '#ff88aa' },
		{ a: 0, b: 3, i: 1, j: 0, color: '#88ccff' }
	],
	colors: Array(10).fill('#ffcc66'),
	glyphs: ['☉', '☽', '☿', '♀', '♂', '♃', '♄', '♅', '♆', '♇'],
	selected: -1,
	hover: -1,
	roll: 0,
	tilt: 40,
	zoom: 1,
	...extra
});

const texts = (canvas) => canvas.calls.filter(([name]) => name === 'fillText').map((c) => c[1]);
const curves = (canvas) => canvas.calls.filter(([name]) => name === 'quadraticCurveTo').length;

function assertSeparate(groups, note) {
	const inDisk = (x, y, g) => Math.hypot((x - g.x) / g.r, (y - g.y) / g.ry) < 1;
	const inBox = (x, y, b) => x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h;
	for (const p of groups) {
		const points = [];
		for (let k = 0; k < 72; k++) {
			const a = (k * Math.PI) / 36;
			points.push([p.x + Math.cos(a) * p.r, p.y + Math.sin(a) * p.ry]);
		}
		for (let k = 0; k <= 10; k++) {
			const x = p.label.x + (p.label.w * k) / 10;
			points.push([x, p.label.y], [x, p.label.y + p.label.h]);
		}
		for (const q of groups) {
			if (p === q) continue;
			for (const [x, y] of points) {
				assert.ok(!inDisk(x, y, q), `${note}: ${p.index} overlaps disk ${q.index}`);
				assert.ok(!inBox(x, y, q.label), `${note}: ${p.index} overlaps label ${q.index}`);
			}
		}
	}
}

test('hits every planet and every disk, and misses elsewhere', () => {
	for (const [w, h] of SIZES) {
		const options = settings();
		const hit = kin75(mockCanvas(w, h), options);
		const { groups } = layout75(w, h, options, textWidth);
		for (const g of groups) {
			assert.equal(hit(g.x, g.y), g.index);
			assert.equal(g.bodies.length, 10);
			for (const b of g.bodies) assert.equal(hit(b.x, b.y), 100 + 10 * g.index + b.index);
		}
		assert.equal(hit(1, 1), -1);
		assert.equal(hit(-50, -50), -1);
		assert.equal(hit(NaN, 10), -1);
	}
});

test('default arrangement places each role where expected', () => {
	const { groups } = layout75(800, 600, settings(), textWidth);
	const [you, parent, partner, child] = groups;
	assert.ok(groups.slice(1).every((g) => g.r < you.r));
	assert.ok(parent.x < you.x && parent.y > you.y);
	assert.ok(partner.x > you.x + you.r);
	assert.ok(child.y < you.y - you.ry && Math.abs(child.x - you.x) < 1);
});

test('wheels and labels fit and stay separate across sizes, tilts and orbits', () => {
	for (const [w, h] of SIZES) {
		for (const tilt of [20, 40, 80]) {
			for (const roll of [0, 45, 120, 270]) {
				const note = `${w}x${h} tilt ${tilt} roll ${roll}`;
				const { groups } = layout75(w, h, settings({ tilt, roll }), textWidth);
				assertSeparate(groups, note);
				for (const g of groups) {
					assert.ok(g.x - g.r >= 0 && g.x + g.r <= w, `${note}: disk width`);
					assert.ok(g.y - g.ry >= 0, `${note}: disk top`);
					assert.ok(g.label.x >= 0 && g.label.x + g.label.w <= w, `${note}: label width`);
					assert.ok(g.label.y + g.label.h <= h, `${note}: label bottom`);
				}
			}
		}
	}
});

test('unfilled roles are dotted, selectable and have no planets or links', () => {
	const people = family().map((p, i) => (i ? { ...p, letter: '', year: null, lons: null } : p));
	const options = settings({ people });
	const canvas = mockCanvas(600, 480);
	const hit = kin75(canvas, options);
	const { groups } = layout75(600, 480, options, textWidth);
	for (const g of groups.slice(1)) {
		assert.equal(g.filled, false);
		assert.equal(g.bodies.length, 0);
		assert.equal(hit(g.x, g.y), g.index);
	}
	const dotted = canvas.calls.filter(([name, dash]) => name === 'setLineDash' && dash.length);
	assert.equal(dotted.length, 3);
	assert.equal(curves(canvas), 0);
	assert.ok(texts(canvas).includes('PARTNER'));
	assert.ok(!texts(canvas).some((text) => /null|undefined/.test(text)));
});

test('labels show role, chart letter and year', () => {
	const canvas = mockCanvas(800, 600);
	kin75(canvas, settings());
	for (const text of ['YOU', 'A · 1990', 'PARENT', 'B · 1962', 'C · 1988', 'D · 2018']) {
		assert.ok(texts(canvas).includes(text), text);
	}
});

test('sets a device pixel backing store', () => {
	const previous = Object.getOwnPropertyDescriptor(globalThis, 'devicePixelRatio');
	Object.defineProperty(globalThis, 'devicePixelRatio', { value: 2, configurable: true });
	try {
		const canvas = mockCanvas(320, 420);
		kin75(canvas, settings());
		assert.equal(canvas.width, 640);
		assert.equal(canvas.height, 840);
		assert.deepEqual(
			canvas.calls.find(([name]) => name === 'setTransform'),
			['setTransform', 2, 0, 0, 2, 0, 0]
		);
	} finally {
		if (previous) Object.defineProperty(globalThis, 'devicePixelRatio', previous);
		else delete globalThis.devicePixelRatio;
	}
});

test('zoom scales the wheels and is clamped', () => {
	const radius = (zoom) => layout75(600, 480, settings({ zoom }), textWidth).groups[0].r;
	assert.ok(radius(0.65) < radius(1));
	assert.ok(radius(1) < radius(1.6));
	assert.equal(radius(9), radius(1.6));
});

test('orbiting moves the satellites without resizing the centre', () => {
	const at = (roll) => layout75(600, 480, settings({ roll }), textWidth).groups;
	assert.equal(at(0)[0].r, at(90)[0].r);
	assert.ok(Math.abs(at(0)[2].x - at(90)[2].x) > 50);
});

test('draws links, skips invalid ones, and supports both themes and all states', () => {
	for (const dark of [true, false]) {
		const linked = mockCanvas(600, 480);
		kin75(linked, settings({ dark }));
		assert.ok(curves(linked) >= 9);
		const invalid = mockCanvas(600, 480);
		kin75(
			invalid,
			settings({
				dark,
				links: [
					{ a: 0, b: 9, i: 0, j: 0 },
					{ a: 0, b: 1, i: 12, j: 0 }
				]
			})
		);
		assert.equal(curves(invalid), 0);
		for (const code of [0, 3, 100, 139, null]) {
			assert.doesNotThrow(() => kin75(mockCanvas(600, 480), settings({ dark, selected: code, hover: code })));
		}
	}
});

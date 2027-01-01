// shadow40.test.mjs: run with `node --test shadow40.test.mjs`
import test from 'node:test';
import assert from 'node:assert/strict';
import { shadow40 } from './shadow40.mjs';

function fake(W = 600, H = 400) {
	const ops = [],
		stops = [],
		state = {};
	const make =
		(name) =>
		(...args) => {
			ops.push({ name, args, fill: typeof state.fillStyle === 'string' ? state.fillStyle : 'gradient' });
			if (name === 'measureText') return { width: args[0].length * 6 };
			if (name.startsWith('create')) return { addColorStop: (at, color) => stops.push({ at, color }) };
		};
	const ctx = new Proxy(state, {
		get: (o, k) => (k in o ? o[k] : make(k)),
		set: (o, k, v) => {
			o[k] = v;
			return true;
		}
	});
	return { clientWidth: W, clientHeight: H, width: 0, height: 0, getContext: () => ctx, ops, stops };
}

// With 600 x 400 and penumbra 4: 30 px per Moon radius, shadow centre (414, 200), Earth (120, 200) radius 114.
const contacts = [
	[-4.9, 'P1'],
	[-3.6, 'U1'],
	[-1.6, 'U2'],
	[0, 'Max'],
	[1.6, 'U3'],
	[3.6, 'U4'],
	[4.9, 'P4']
].map(([x, label]) => ({ x, y: 0.5, label }));
const base = {
	dark: true,
	roll: 0,
	tilt: 30,
	lat: 0,
	lng: 0,
	land: [],
	umbra: 2.7,
	penumbra: 4,
	path: [
		{ x: -6, y: 0.5 },
		{ x: 6, y: 0.5 }
	],
	moon: { x: 0, y: 0.5 },
	contacts,
	hover: -1
};
const draw = (options = {}, W, H) => {
	const canvas = fake(W, H);
	return { canvas, ops: canvas.ops, stops: canvas.stops, ...shadow40(canvas, { ...base, ...options }) };
};
const named = (r, name) => r.ops.filter((o) => o.name === name);
const near = (a, b, e = 1e-6) => Math.abs(a - b) <= e;
const has = (r, name, x, y) => named(r, name).some((o) => near(o.args[0], x) && near(o.args[1], y));
const rgb = (text) =>
	text
		.match(/[\d.]+/g)
		.slice(0, 3)
		.map(Number);
const cells = (r) =>
	named(r, 'fillRect')
		.filter((o) => o.fill.startsWith('rgb('))
		.map((o) => ({ x: o.args[0] + o.args[2] / 2, y: o.args[1] + o.args[3] / 2, c: rgb(o.fill) }));
const mean = (list, f) => list.reduce((sum, v) => sum + f(v), 0) / list.length;
const glow = (list) => mean(list, ({ c }) => c[0] + c[1] + c[2]);
const one = (x, y) => [{ x, y, label: 'A' }];

// Sizes and themes: 10 tests
for (const W of [230, 320, 480, 600, 900])
	for (const dark of [true, false]) {
		test(`draws finite, balanced output at ${W}px ${dark ? 'dark' : 'light'}`, () => {
			const r = draw({ dark }, W, Math.round(W * 0.6) + 80);
			for (const o of r.ops)
				for (const a of o.args) if (typeof a === 'number') assert.ok(Number.isFinite(a), o.name);
			for (const o of named(r, 'arc')) assert.ok(o.args[2] >= 0);
			assert.equal(named(r, 'save').length, named(r, 'restore').length);
			assert.ok(r.ops.length > 500);
		});
	}

// Backing store
test('backing store follows the device pixel ratio', () => {
	const old = globalThis.devicePixelRatio;
	try {
		globalThis.devicePixelRatio = 2;
		const r = draw();
		assert.deepEqual([r.canvas.width, r.canvas.height], [1200, 800]);
		assert.deepEqual(named(r, 'setTransform')[0].args, [2, 0, 0, 2, 0, 0]);
		assert.equal(r.hit(414, 185), 3);
	} finally {
		globalThis.devicePixelRatio = old;
	}
});
test('a missing pixel ratio falls back to 1', () => {
	const old = globalThis.devicePixelRatio;
	try {
		globalThis.devicePixelRatio = undefined;
		assert.equal(draw().canvas.width, 600);
	} finally {
		globalThis.devicePixelRatio = old;
	}
});
test('a hidden canvas draws nothing and never hits', () => {
	const r = draw({}, 0, 0);
	assert.equal(r.ops.length, 0);
	assert.equal(r.hit(0, 0), -1);
});
test('a missing 2D context is safe', () => {
	assert.equal(shadow40({ clientWidth: 300, clientHeight: 200, getContext: () => null }, base).hit(1, 1), -1);
});

// Hit testing
test('every contact hits at its projected point', () => {
	const r = draw();
	contacts.forEach((p, i) => assert.equal(r.hit(414 + 15 * p.x, 200 - 30 * p.y), i));
});
test('hits just inside 14 px', () => assert.equal(draw({ contacts: one(0, 0) }).hit(427.9, 200), 0));
test('misses just outside 14 px', () => assert.equal(draw({ contacts: one(0, 0) }).hit(428.1, 200), -1));
test('distance is radial, not a square', () => assert.equal(draw({ contacts: one(0, 0) }).hit(425, 211), -1));
test('the nearest of two close contacts wins', () => {
	const r = draw({ contacts: [...one(0, 0), ...one(0.8, 0)] });
	assert.equal(r.hit(418, 200), 0);
	assert.equal(r.hit(422, 200), 1);
});
test('coincident contacts return the first', () => {
	assert.equal(draw({ contacts: [...one(0, 0), ...one(0, 0)] }).hit(414, 200), 0);
});
test('no contacts means no hit', () => assert.equal(draw({ contacts: [] }).hit(414, 200), -1));
test('NaN pointer coordinates miss', () => assert.equal(draw().hit(NaN, 185), -1));
test('an invalid contact is skipped and indexes are kept', () => {
	assert.equal(draw({ contacts: [{ x: NaN, y: 0, label: 'P1' }, ...one(0, 0)] }).hit(414, 200), 1);
});
test('hover does not change hits', () => assert.equal(draw({ hover: 3 }).hit(414, 185), 3));

// Roll and tilt
test('y points up', () => assert.equal(draw({ contacts: one(0, 2) }).hit(414, 140), 0));
test('tilt 30 halves horizontal distances', () => assert.equal(draw({ contacts: one(4, 0) }).hit(474, 200), 0));
test('tilt 90 is front-on', () => assert.equal(draw({ tilt: 90, contacts: one(4, 0) }).hit(534, 200), 0));
test('roll 90 turns the path counterclockwise', () => {
	assert.equal(draw({ roll: 90, contacts: one(3, 0) }).hit(414, 110), 0);
});
test('roll 360 matches roll 0', () => assert.equal(draw({ roll: 360 }).hit(414 - 73.5, 185), 0));
test('omitted angles default to roll 0 and tilt 30', () => {
	assert.equal(draw({ roll: undefined, tilt: undefined, contacts: one(4, 0) }).hit(474, 200), 0);
});
test('tilt is limited to front-on', () => {
	assert.equal(draw({ tilt: 500, contacts: one(4, 0) }).hit(534, 200), 0);
});
test('tilt 0 keeps a thin visible plane', () => {
	assert.ok(named(draw({ tilt: 0 }), 'ellipse').every((o) => o.args[2] > 0));
});

// Shadow, rays and path
test('umbra and penumbra ellipses use Moon radii', () => {
	const list = named(draw(), 'ellipse').map((o) => o.args);
	for (const r of [2.7, 4]) assert.ok(list.some((a) => near(a[0], 414) && near(a[2], r * 15) && near(a[3], r * 30)));
});
test('many rays end on the umbra edge', () => {
	const ends = named(draw(), 'lineTo').filter(({ args: [x, y] }) =>
		near(Math.hypot((x - 414) / 40.5, (y - 200) / 81), 1)
	);
	assert.ok(ends.length >= 90);
});
test('rays narrow from the Earth to the umbra', () => {
	const r = draw(),
		pairs = r.ops.flatMap((o, i) => {
			const n = r.ops[i + 1];
			return o.name === 'moveTo' &&
				n?.name === 'lineTo' &&
				near(Math.hypot((n.args[0] - 414) / 40.5, (n.args[1] - 200) / 81), 1)
				? [[o.args, n.args]]
				: [];
		});
	assert.ok(pairs.length >= 90);
	for (const [a, b] of pairs) assert.ok(Math.abs(a[1] - 200) > Math.abs(b[1] - 200) && a[0] < b[0]);
});
test('the path is projected in the shadow plane', () => {
	const r = draw();
	assert.ok(has(r, 'moveTo', 324, 185) && has(r, 'lineTo', 504, 185));
});

// Earth
test('front-on view centres the point opposite the sublunar point', () => {
	const view = { tilt: 90, lat: -7, lng: -7 };
	assert.ok(
		has(
			draw({
				...view,
				land: [
					[
						[173, 7],
						[173, 12]
					]
				]
			}),
			'moveTo',
			120,
			200
		)
	);
	assert.ok(!has(draw(view), 'moveTo', 120, 200));
});
test('north is up and east is right on the day side', () => {
	const r = draw({
		tilt: 90,
		land: [
			[
				[-170, 0],
				[-170, 10]
			]
		]
	});
	const x = 120 + 114 * Math.sin(Math.PI / 18);
	const i = r.ops.findIndex((o) => o.name === 'moveTo' && near(o.args[0], x) && near(o.args[1], 200));
	assert.ok(i >= 0);
	assert.ok(r.ops[i + 1].args[1] < 200);
});
test('land on the far side is not drawn', () => {
	const hidden = draw({
		tilt: 90,
		land: [
			[
				[0, 0],
				[0, 5]
			]
		]
	});
	assert.equal(named(hidden, 'moveTo').length, named(draw({ tilt: 90 }), 'moveTo').length);
});

// Moon
test('the Moon is drawn at its projected position', () => {
	const list = cells(draw({ moon: { x: 2, y: 1 } }));
	assert.ok(
		near(
			mean(list, (v) => v.x),
			444,
			1.5
		) &&
			near(
				mean(list, (v) => v.y),
				170,
				1.5
			)
	);
});
test('no Moon position draws no Moon', () => assert.equal(cells(draw({ moon: null })).length, 0));
test('the Moon darkens from clear to penumbra to umbra', () => {
	const [clear, partial, total] = [8, 3.9, 0].map((x) => glow(cells(draw({ tilt: 90, moon: { x, y: 0 } }))));
	assert.ok(clear > partial && partial > total);
});
test('the Moon turns copper in totality', () => {
	const list = cells(draw({ tilt: 90, moon: { x: 0, y: 0 } }));
	assert.ok(mean(list, ({ c }) => c[0]) > 1.8 * mean(list, ({ c }) => c[2]));
});
test('in a partial phase the side nearer the axis is darker, also after roll', () => {
	const sides = (roll, x) => {
		const list = cells(draw({ tilt: 90, roll, moon: { x: 2.7, y: 0 } }));
		return [glow(list.filter((v) => v.x < x)), glow(list.filter((v) => v.x > x))];
	};
	const [left, right] = sides(0, 495),
		[left2, right2] = sides(180, 333);
	assert.ok(left < right && left2 > right2);
});

// Labels, hover, themes and purity
test('all contact labels appear when there is room', () => {
	assert.deepEqual(
		named(draw(), 'fillText')
			.map((o) => o.args[0])
			.sort(),
		contacts.map((p) => p.label).sort()
	);
});
test('labels do not overlap on a 230px canvas', () => {
	const list = named(draw({}, 230, 260), 'fillText').map((o) => o.args);
	assert.ok(list.length > 1);
	// The fake context measures six pixels per character. Include label padding.
	list.forEach(([labelA, ax, ay], i) => {
		for (const [labelB, bx, by] of list.slice(i + 1)) {
			const gap = 3 * (labelA.length + labelB.length) + 4;
			assert.ok(Math.abs(ay - by) >= 13 || Math.abs(ax - bx) >= gap, labelA + ' overlaps ' + labelB);
		}
	});
});
test('the hovered mark is larger and its label comes first', () => {
	const r = draw({ hover: 3 });
	assert.ok(named(r, 'arc').some(({ args }) => near(args[0], 414) && near(args[1], 185) && args[2] === 5.5));
	assert.equal(named(r, 'fillText')[0].args[0], 'Max');
});
test('dark sky is navy and light sky is ivory', () => {
	const [d, l] = [true, false].map((dark) => rgb(draw({ dark }).stops[0].color));
	assert.ok(d[2] > d[0] && d[0] < 60);
	assert.ok(l[0] >= l[2] && l[2] > 200);
});
test('output is repeatable and frozen input is accepted', () => {
	const frozen = Object.freeze({ ...base, contacts: Object.freeze(contacts.map((p) => Object.freeze({ ...p }))) });
	const [a, b] = [fake(), fake()];
	shadow40(a, frozen);
	shadow40(b, frozen);
	assert.deepEqual(a.ops, b.ops);
});

// nest63.test.mjs: run with node --test nest63.test.mjs
// Written without a runtime at hand: not yet executed, and not yet viewed in a browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { SOLIDS63, layout63, nest63, view63 } from './nest63.mjs';

const close = (a, b, message, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${message}: ${a} vs ${b}`);
const dot = (a, b) => a.reduce((sum, v, i) => sum + v * b[i], 0);

// Ideal nest: each solid's insphere is the next smaller planet's sphere.
const radii = [0, 0, 0, 0, 0, 9.54];
for (let i = 4; i >= 0; i--) radii[i] = radii[i + 1] * SOLIDS63[i].inradius;
const actual = [0.387, 0.723, 1, 1.524, 5.203, 9.537];
const base = {
	roll: 24,
	tilt: 28,
	dark: true,
	focus: -1,
	radii,
	angles: [15, 80, 145, 210, 275, 340],
	actual: null,
	hover: -1
};

function fakeCanvas(width, height = width) {
	const log = [];
	const gradient = {
		addColorStop(offset, color) {
			assert.ok(offset >= 0 && offset <= 1, 'gradient offset in range');
			assert.doesNotMatch(color, /NaN|undefined/);
			log.push(['stop', offset, color]);
		}
	};
	const radiusSlots = { arc: [2], ellipse: [2, 3], createRadialGradient: [2, 5] };
	const ctx = new Proxy(
		{},
		{
			get:
				(_, name) =>
				(...args) => {
					for (const arg of args)
						if (typeof arg === 'number') assert.ok(Number.isFinite(arg), `${String(name)} got ${arg}`);
					for (const slot of radiusSlots[name] ?? []) assert.ok(args[slot] >= 0, `${name} radius`);
					log.push([name, ...args]);
					return String(name).startsWith('create') ? gradient : undefined;
				},
			set: (_, name, value) => {
				if (typeof value === 'number') assert.ok(Number.isFinite(value), `${String(name)} is finite`);
				if (typeof value === 'string') assert.doesNotMatch(value, /NaN|undefined/);
				log.push(['set', name, typeof value === 'object' ? 'gradient' : value]);
				return true;
			}
		}
	);
	return { clientWidth: width, clientHeight: height, width: 0, height: 0, log, getContext: () => ctx };
}

test('solids have the right order, counts and face shapes', () => {
	const expected = [
		['octahedron', 6, 12, 8, 3],
		['icosahedron', 12, 30, 20, 3],
		['dodecahedron', 20, 30, 12, 5],
		['tetrahedron', 4, 6, 4, 3],
		['cube', 8, 12, 6, 4]
	];
	expected.forEach(([name, v, e, f, sides], i) => {
		const s = SOLIDS63[i];
		assert.equal(s.name, name);
		assert.deepEqual([s.vertices.length, s.edges.length, s.faces.length], [v, e, f]);
		assert.equal(v - e + f, 2);
		assert.ok(s.faces.every((face) => face.ids.length === sides));
	});
});

test('solids are regular, convex and scaled to circumradius 1', () => {
	for (const s of SOLIDS63) {
		for (const v of s.vertices) close(Math.hypot(...v), 1, `${s.name} circumradius`);
		for (const e of s.edges) {
			close(e.length, s.edges[0].length, `${s.name} edge`);
			assert.equal(e.faces.length, 2);
		}
		for (const face of s.faces) {
			close(face.height, s.inradius, `${s.name} inradius`);
			close(Math.hypot(...face.normal), 1, `${s.name} normal`);
			for (const v of s.vertices) assert.ok(dot(face.normal, v) <= face.height + 1e-6);
		}
	}
});

test('faces list their vertices in order around the boundary', () => {
	for (const s of SOLIDS63) {
		const edges = new Set(s.edges.map((e) => `${e.a},${e.b}`));
		for (const { ids } of s.faces)
			ids.forEach((id, i) => {
				const next = ids[(i + 1) % ids.length];
				assert.ok(edges.has(`${Math.min(id, next)},${Math.max(id, next)}`), s.name);
			});
	}
});

test('inradius ratios match the known values and dual pairs', () => {
	const golden = Math.sqrt((5 + 2 * Math.sqrt(5)) / 15);
	[1 / Math.sqrt(3), golden, golden, 1 / 3, 1 / Math.sqrt(3)].forEach((value, i) =>
		close(SOLIDS63[i].inradius, value, SOLIDS63[i].name)
	);
});

test('view follows the documented axes and preserves length', () => {
	const same = (got, want) => got.forEach((v, i) => close(v, want[i], `axis ${i}`));
	same(view63(0, 90)([1, 0, 0]), [1, 0, 0]);
	same(view63(0, 90)([0, 1, 0]), [0, -1, 0]);
	same(view63(0, 0)([0, 0, 1]), [0, -1, 0]);
	same(view63(90, 90)([1, 0, 0]), [0, -1, 0]);
	close(Math.hypot(...view63(37, -52)([1, 2, 3])), Math.sqrt(14), 'length');
});

test('every visible planet is hit at its center from 220 to 950px', () => {
	for (const size of [220, 320, 390, 640, 950])
		for (let focus = -1; focus <= 4; focus++)
			for (const dark of [true, false]) {
				const options = { ...base, focus, dark, actual, hover: 1 };
				const hit = nest63(fakeCanvas(size), options);
				const { planets } = layout63(size, size, options);
				assert.equal(planets.length, focus < 0 ? 6 : focus + 2);
				for (const p of planets) assert.equal(hit(p.x, p.y), p.index, `${size}px focus ${focus}`);
				assert.equal(hit(1, 1), -1);
				assert.equal(hit(-500, -500), -1);
				assert.equal(hit(NaN, NaN), -1);
			}
});

test('glyphs stay on the canvas and select their planet', () => {
	for (const size of [220, 390, 950]) {
		const s = layout63(size, size, base);
		const hit = nest63(fakeCanvas(size), base);
		for (const p of s.planets) {
			assert.ok(p.lx > 0 && p.lx < size && p.ly > 0 && p.ly < size);
			assert.equal(hit(p.lx, p.ly), p.index);
		}
	}
});

test('focus zooms to the chosen solid and keeps it inside the canvas', () => {
	for (const [w, h] of [
		[220, 220],
		[950, 420],
		[320, 700]
	])
		for (let focus = 0; focus <= 4; focus++) {
			const s = layout63(w, h, { ...base, focus });
			close(s.k * radii[focus + 1], s.reach, 'solid fills the available radius');
			for (const v of SOLIDS63[focus].vertices) {
				const [x, y] = s.at(v.map((c) => c * radii[focus + 1]));
				assert.ok(x > 0 && x < w && y > 0 && y < h);
			}
		}
});

test('observed orbits fit even when larger than the model', () => {
	const wide = actual.map((v) => v * 1.4);
	for (let focus = -1; focus <= 4; focus++) {
		const s = layout63(390, 390, { ...base, focus, actual: wide });
		assert.ok(wide[s.last] * s.k <= s.reach + 1e-9);
	}
});

test('the nearer planet wins when two centers coincide', () => {
	const options = { ...base, roll: 0, tilt: 0, angles: [0, 0, 0, 0, 90, 270] };
	const hit = nest63(fakeCanvas(600), options);
	const { planets } = layout63(600, 600, options);
	close(planets[4].x, planets[5].x, 'shared center', 1e-6);
	assert.ok(planets[5].z > planets[4].z);
	assert.equal(hit(planets[5].x, planets[5].y), 5);
});

test('dashed rings appear only with observed radii', () => {
	const dashes = (options) => {
		const canvas = fakeCanvas(390);
		nest63(canvas, options);
		return canvas.log.filter(([name, value]) => name === 'setLineDash' && value.length).length;
	};
	assert.equal(dashes(base), 0);
	assert.equal(dashes({ ...base, actual }), 12);
	assert.equal(dashes({ ...base, actual, focus: 0 }), 4);
});

test('drawing is deterministic and themes differ', () => {
	const draw = (options) => {
		const canvas = fakeCanvas(390);
		nest63(canvas, options);
		return canvas.log;
	};
	assert.deepEqual(draw(base), draw(base));
	assert.notDeepEqual(draw(base), draw({ ...base, dark: false }));
	assert.notDeepEqual(draw(base), draw({ ...base, hover: 3 }));
});

test('extreme angles draw with finite coordinates', () => {
	for (const tilt of [-90, 0, 90, 180])
		for (const roll of [-720, 0, 45, 360]) nest63(fakeCanvas(220, 300), { ...base, roll, tilt, actual });
});

test('backing store follows device pixel ratio and empty canvases are safe', () => {
	const before = Object.getOwnPropertyDescriptor(globalThis, 'devicePixelRatio');
	try {
		Object.defineProperty(globalThis, 'devicePixelRatio', { value: 2, configurable: true });
		const canvas = fakeCanvas(320, 240);
		nest63(canvas, base);
		assert.deepEqual([canvas.width, canvas.height], [640, 480]);
		assert.ok(canvas.log.some((call) => call[0] === 'setTransform' && call[1] === 2 && call[4] === 2));
	} finally {
		if (before) Object.defineProperty(globalThis, 'devicePixelRatio', before);
		else delete globalThis.devicePixelRatio;
	}
	assert.equal(nest63(fakeCanvas(0), base)(0, 0), -1);
});

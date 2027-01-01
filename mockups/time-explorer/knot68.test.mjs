// knot68.test.mjs
// Not executed by its author. Run: node --test knot68.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { knot68, view68 } from './knot68.mjs';

const TAU = Math.PI * 2;
const SIZES = [
	[220, 220],
	[320, 360],
	[600, 600],
	[950, 700]
];
const VIEWS = [
	[0, 15],
	[37, 40],
	[205, 62],
	[311, 85]
];
const COLORS = ['#e76f51', '#7fa65a', '#e9c46a', '#4d9de0'];
const torus = (u, v) => [
	(1 + 0.48 * Math.cos(v)) * Math.cos(u),
	(1 + 0.48 * Math.cos(v)) * Math.sin(u),
	0.48 * Math.sin(v)
];
const knot = (turn) => torus(3 * turn * TAU, 4 * turn * TAU);
const circle = (at) => Array.from({ length: 97 }, (_, k) => at((k / 96) * TAU));

function scene(overrides = {}) {
	return {
		dark: true,
		roll: 20,
		tilt: 42,
		selected: -1,
		hover: -1,
		guides: false,
		bands: Array.from({ length: 12 }, (_, i) => ({
			name: `Sign ${i}`,
			glyph: String.fromCodePoint(0x2648 + i),
			color: COLORS[i % 4],
			points: Array.from({ length: 49 }, (_, k) => knot((i + k / 48) / 12))
		})),
		hoops: Array.from({ length: 7 }, (_, i) => ({
			name: `Hoop ${i}`,
			color: COLORS[i % 4],
			points: circle((a) => (i < 4 ? torus((i * TAU) / 4, a) : torus(a, ((i - 4) * TAU) / 3)))
		})),
		planets: Array.from({ length: 10 }, (_, i) => {
			const turn = (i * 0.137 + 0.03) % 1;
			return { glyph: `P${i}`, color: COLORS[i % 4], point: knot(turn), sign: Math.floor(turn * 12) };
		}),
		...overrides
	};
}

function fakeCanvas(w, h) {
	const log = [];
	const gradient = () => ({
		addColorStop(at, color) {
			assert.ok(at >= 0 && at <= 1);
			assert.doesNotMatch(color, /NaN|undefined/);
			log.push(['stop', at, color]);
		}
	});
	const ctx = new Proxy(
		{},
		{
			get: (target, key) => {
				if (key in target) return target[key];
				return (...args) => {
					for (const a of args)
						if (typeof a === 'number') assert.ok(Number.isFinite(a), `${String(key)} got ${a}`);
					if (key === 'arc') assert.ok(args[2] >= 0);
					if (key === 'measureText') return { width: String(args[0]).length * 6 };
					log.push([key, ...args]);
					return String(key).startsWith('create') ? gradient() : undefined;
				};
			},
			set: (target, key, value) => {
				if (typeof value === 'string') assert.doesNotMatch(value, /NaN|undefined/);
				target[key] = value;
				log.push(['set', key, typeof value === 'object' ? 'gradient' : value]);
				return true;
			}
		}
	);
	return { clientWidth: w, clientHeight: h, width: 0, height: 0, getContext: () => ctx, log };
}

function badgePositions(canvas) {
	return Array.from({ length: 10 }, (_, i) => {
		const call = canvas.log
			.filter(([name, text]) => name === 'fillText' && String(text).startsWith(`P${i}`))
			.at(-1);
		assert.ok(call, `planet ${i} is drawn`);
		return { x: call[2], y: call[3] };
	});
}

test('fixture is one closed knot lying on the torus', () => {
	const { bands } = scene();
	bands.forEach((band, i) => {
		const next = bands[(i + 1) % 12].points[0];
		band.points.at(-1).forEach((v, c) => assert.ok(Math.abs(v - next[c]) < 1e-9));
		for (const [x, y, z] of band.points) {
			assert.ok(Math.abs(Math.hypot(Math.hypot(x, y) - 1, z) - 0.48) < 1e-9);
		}
	});
});

test('camera keeps Z up, rolls around it and has perspective', () => {
	const { project } = view68(600, 400, 0, 40);
	const centre = project([0, 0, 0]);
	assert.deepEqual([centre.x, centre.y, centre.d], [300, 200, 0]);
	assert.ok(project([0, 0, 1]).y < 200);
	assert.ok(project([0, -1, 0]).d > project([0, 1, 0]).d);
	assert.ok(project([0, -1, 0]).s > project([0, 1, 0]).s);
	const a = project([0.7, 0.2, 0.3]);
	const b = view68(600, 400, 360, 40).project([0.7, 0.2, 0.3]);
	assert.ok(Math.hypot(a.x - b.x, a.y - b.y) < 1e-6);
	const quarter = view68(600, 400, 90, 40).project([0, -1, 0]);
	const right = project([1, 0, 0]);
	assert.ok(Math.hypot(quarter.x - right.x, quarter.y - right.y) < 1e-6);
});

test('the knot fits every size and view', () => {
	for (const [w, h] of SIZES) {
		for (const [roll, tilt] of VIEWS) {
			const { project } = view68(w, h, roll, tilt);
			for (const point of scene().bands.flatMap((b) => b.points)) {
				const p = project(point);
				assert.ok(p.x > 0 && p.x < w && p.y > 0 && p.y < h);
			}
		}
	}
});

test('backing store follows the device pixel ratio', () => {
	const before = Object.getOwnPropertyDescriptor(globalThis, 'devicePixelRatio');
	Object.defineProperty(globalThis, 'devicePixelRatio', { value: 2, configurable: true, writable: true });
	try {
		const canvas = fakeCanvas(320, 360);
		knot68(canvas, scene());
		assert.deepEqual([canvas.width, canvas.height], [640, 720]);
	} finally {
		if (before) Object.defineProperty(globalThis, 'devicePixelRatio', before);
		else delete globalThis.devicePixelRatio;
	}
});

test('all planetary badges are separate, visible and hittable', () => {
	for (const [w, h] of SIZES) {
		for (const [roll, tilt] of VIEWS) {
			const canvas = fakeCanvas(w, h);
			const hit = knot68(canvas, scene({ roll, tilt }));
			const spots = badgePositions(canvas);
			spots.forEach((a, i) => {
				assert.ok(a.x >= 10 && a.y >= 10 && a.x <= w - 10 && a.y <= h - 10);
				assert.equal(hit(a.x, a.y), 12 + i);
				for (const b of spots.slice(i + 1)) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= 20);
			});
		}
	}
});

test('a tight conjunction still gets ten separate badges', () => {
	for (const [w, h] of SIZES) {
		const canvas = fakeCanvas(w, h);
		const planets = scene().planets.map((p, i) => ({ ...p, point: knot(0.1 + i * 0.0002), sign: 1 }));
		const hit = knot68(canvas, scene({ planets }));
		badgePositions(canvas).forEach((p, i) => assert.equal(hit(p.x, p.y), 12 + i));
	}
});

test('every sign can be hit on its own arc', () => {
	for (const [w, h] of SIZES) {
		const options = scene();
		const hit = knot68(fakeCanvas(w, h), options);
		const { project } = view68(w, h, options.roll, options.tilt);
		options.bands.forEach((band, i) => {
			const found = band.points.map(project).some((p) => hit(p.x, p.y) === i);
			assert.ok(found, `sign ${i} at ${w}x${h}`);
		});
	}
});

test('visible hoops can be hit and hidden hoops cannot', () => {
	for (const [w, h] of SIZES) {
		const options = scene();
		const { project } = view68(w, h, options.roll, options.tilt);
		const hits = (hit, i) => options.hoops[i].points.map(project).map((p) => hit(p.x, p.y));
		const shown = knot68(fakeCanvas(w, h), { ...options, guides: true });
		const hidden = knot68(fakeCanvas(w, h), options);
		const chosen = knot68(fakeCanvas(w, h), { ...options, selected: 24 });
		for (let i = 0; i < 7; i++) {
			assert.ok(hits(shown, i).includes(22 + i), `hoop ${i} at ${w}x${h}`);
			assert.ok(hits(hidden, i).every((id) => id < 22));
		}
		assert.ok(hits(chosen, 2).includes(24));
		assert.ok(hits(chosen, 5).every((id) => id < 22 || id === 24));
	}
});

test('empty space and invalid coordinates miss', () => {
	const hit = knot68(fakeCanvas(600, 600), scene());
	for (const [x, y] of [
		[1, 1],
		[-5, 20],
		[601, 20],
		[NaN, 3],
		[undefined, undefined]
	])
		assert.equal(hit(x, y), -1);
	assert.equal(knot68(fakeCanvas(0, 0), scene())(0, 0), -1);
});

test('selected, hovered and idle states differ without moving badges', () => {
	for (const id of [4, 15, 25]) {
		const runs = [{}, { selected: id }, { hover: id }].map((state) => {
			const canvas = fakeCanvas(600, 600);
			knot68(canvas, scene({ guides: true, ...state }));
			return canvas;
		});
		assert.equal(new Set(runs.map((c) => JSON.stringify(c.log))).size, 3);
		const idle = badgePositions(runs[0]);
		for (const run of runs.slice(1)) assert.deepEqual(badgePositions(run), idle);
	}
});

test('light and dark themes render joined scripts and long names', () => {
	const names = ['Sagittarius', 'القوس', 'धनु', 'Козерог', '射手座'];
	const bands = scene().bands.map((b, i) => ({ ...b, name: names[i % names.length] }));
	for (const [w, h] of SIZES) {
		const logs = [true, false].map((dark) => {
			const canvas = fakeCanvas(w, h);
			assert.equal(typeof knot68(canvas, scene({ bands, dark, selected: 1, hover: 2 })), 'function');
			return JSON.stringify(canvas.log);
		});
		assert.notEqual(logs[0], logs[1]);
	}
});

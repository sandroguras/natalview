// ice56.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { ice56, iceView56 } from './ice56.mjs';

globalThis.devicePixelRatio = 2;

const strings = Array.from({ length: 86 }, (_, i) => {
	const r = 640 * Math.sqrt(i / 85);
	const a = i * 2.399963;
	return {
		x: r * Math.cos(a),
		y: r * Math.sin(a),
		depths: Array.from({ length: 60 }, (_, k) => 1450 + (k * 1000) / 59)
	};
});
const hits = Array.from({ length: 10 }, (_, i) => {
	const { x, y, depths } = strings[i * 9];
	return Object.freeze({ x, y, depth: depths[(i * 17 + 5) % 60], t: i / 9 });
});
Object.freeze(hits);
const source = [0.6, 0.48, 0.64];
const base = {
	roll: 25,
	tilt: 18,
	dark: true,
	strings,
	hits,
	source,
	phase: 1,
	selected: -1,
	hover: -1,
	overview: false
};

function mock(w = 600, h = 520, extra = {}) {
	const calls = [];
	const state = {};
	const check = (name, args) => {
		for (const a of args) if (typeof a === 'number') assert.ok(Number.isFinite(a), `${name} got ${a}`);
		if (name === 'arc') assert.ok(args[2] >= 0, 'arc radius');
		if (name === 'ellipse') assert.ok(args[2] >= 0 && args[3] >= 0, 'ellipse radii');
		if (name === 'createRadialGradient') assert.ok(args[2] >= 0 && args[5] >= 0, 'gradient radii');
	};
	const ctx = new Proxy(state, {
		get(target, name) {
			if (name in target) return target[name];
			return (...args) => {
				check(name, args);
				calls.push([name, ...args]);
				if (String(name).startsWith('create')) {
					return {
						addColorStop(at, color) {
							assert.ok(at >= 0 && at <= 1);
							assert.doesNotMatch(color, /NaN|undefined/);
						}
					};
				}
				return undefined;
			};
		},
		set(target, name, value) {
			if (typeof value === 'number') assert.ok(Number.isFinite(value), String(name));
			if (typeof value === 'string') assert.doesNotMatch(value, /NaN|undefined/);
			target[name] = value;
			return true;
		}
	});
	return { clientWidth: w, clientHeight: h, width: 0, height: 0, getContext: () => ctx, calls, ...extra };
}

const count = (canvas, name) => canvas.calls.filter((c) => c[0] === name).length;
const close = (a, b) => Math.abs(a - b) < 1e-6;
const trackPoint = (view, m) => view.project(source[0] * m, source[1] * m, 1950 - source[2] * m);
const hasArc = (canvas, p) => canvas.calls.some((c) => c[0] === 'arc' && close(c[1], p[0]) && close(c[2], p[1]));
const hasLine = (canvas, a, b) =>
	canvas.calls.some((c, i) => {
		const next = canvas.calls[i + 1];
		return (
			c[0] === 'moveTo' &&
			next?.[0] === 'lineTo' &&
			close(c[1], a[0]) &&
			close(c[2], a[1]) &&
			close(next[1], b[0]) &&
			close(next[2], b[1])
		);
	});

test('draws finite geometry at every size, theme and view', () => {
	for (const [w, h] of [
		[220, 260],
		[320, 400],
		[600, 520],
		[950, 620]
	]) {
		for (const dark of [true, false]) {
			for (const overview of [true, false]) {
				for (const tilt of [15, 18, 80]) {
					for (const phase of [0, 0.4, 1]) {
						const canvas = mock(w, h);
						const pick = ice56(canvas, { ...base, dark, overview, tilt, phase, selected: 2, hover: 8 });
						assert.equal(typeof pick, 'function');
						assert.equal(canvas.width, w * 2);
						assert.equal(canvas.height, h * 2);
					}
				}
			}
		}
	}
});

test('handles vertical, end-on and missing sources', () => {
	const t = (18 * Math.PI) / 180;
	for (const direction of [[0, 0, 1], [0, 0, -1], [0, -Math.cos(t), Math.sin(t)], [0, 0, 0], undefined]) {
		ice56(mock(), { ...base, roll: 0, source: direction, phase: 0.5 });
	}
});

test('empty data and hidden canvases are safe', () => {
	assert.equal(ice56(mock(), { ...base, strings: [], hits: [] })(300, 200), -1);
	assert.equal(ice56(mock(0, 0), base)(0, 0), -1);
});

test('projection keeps east right, north away and depth down', () => {
	const view = iceView56(600, 520, { roll: 0, tilt: 18 });
	const o = view.project(0, 0, 1950);
	const east = view.project(100, 0, 1950);
	const north = view.project(0, 100, 1950);
	const deep = view.project(0, 0, 2050);
	assert.ok(east[0] > o[0] && close(east[1], o[1]));
	assert.ok(north[1] < o[1] && north[2] < o[2]);
	assert.ok(deep[1] > o[1] && close(deep[0], o[0]));
});

test('projection is orthographic and periodic in roll', () => {
	const view = iceView56(600, 520, { roll: 37, tilt: 40 });
	const a = view.project(-300, 200, 1500);
	const b = view.project(500, -100, 2300);
	const middle = view.project(100, 50, 1900);
	for (let i = 0; i < 3; i++) assert.ok(close(middle[i], (a[i] + b[i]) / 2));
	const turned = iceView56(600, 520, { roll: 397, tilt: 40 }).project(-300, 200, 1500);
	for (let i = 0; i < 3; i++) assert.ok(close(turned[i], a[i]));
});

test('detector and track stay inside the canvas', () => {
	for (const [w, h] of [
		[220, 260],
		[950, 620]
	]) {
		for (const overview of [true, false]) {
			for (const tilt of [15, 45, 80]) {
				const view = iceView56(w, h, { roll: 70, tilt, overview });
				const points = [trackPoint(view, 740), trackPoint(view, -740)];
				for (const s of strings) points.push(view.project(s.x, s.y, 1450), view.project(s.x, s.y, 2450));
				if (overview) points.push(view.project(0, 0, 0));
				for (const [x, y] of points) assert.ok(x >= 0 && x <= w && y >= 0 && y <= h);
			}
		}
	}
});

test('overview zooms out', () => {
	const near = iceView56(600, 520, { tilt: 18 });
	const far = iceView56(600, 520, { tilt: 18, overview: true });
	assert.ok(far.s < near.s);
});

test('finds lit hits in CSS coordinates', () => {
	const pick = ice56(mock(), base);
	const view = iceView56(600, 520, base);
	for (const h of hits) {
		const [x, y] = view.project(h.x, h.y, h.depth);
		const found = pick(x, y);
		assert.notEqual(found, -1);
		const p = view.project(hits[found].x, hits[found].y, hits[found].depth);
		assert.ok(Math.hypot(p[0] - x, p[1] - y) < 1e-6);
	}
	assert.equal(pick(-500, -500), -1);
});

test('returns the original index and ignores future hits', () => {
	const pair = [
		{ x: -400, y: 0, depth: 1600, t: 0.2 },
		{ x: 400, y: 0, depth: 2300, t: 0.8 }
	];
	const view = iceView56(600, 520, base);
	const [first, second] = pair.map((p) => view.project(p.x, p.y, p.depth));
	const early = ice56(mock(), { ...base, hits: pair, phase: 0.5 });
	assert.equal(early(first[0] + 3, first[1]), 0);
	assert.equal(early(second[0], second[1]), -1);
	const late = ice56(mock(), { ...base, hits: pair, phase: 0.8 });
	assert.equal(late(second[0], second[1]), 1);
});

test('particle follows phase and the full line remains at the end', () => {
	const view = iceView56(600, 520, base);
	for (const phase of [0, 0.25, 0.5, 1]) {
		const canvas = mock();
		ice56(canvas, { ...base, hits: [], phase });
		assert.ok(hasArc(canvas, trackPoint(view, 740 * (1 - 2 * phase))), `head at ${phase}`);
		assert.ok(hasLine(canvas, trackPoint(view, 740), trackPoint(view, -740)), `line at ${phase}`);
	}
});

test('more beads glow as time passes, and focus adds emphasis', () => {
	const arcs = [0, 0.5, 1].map((phase) => {
		const canvas = mock();
		ice56(canvas, { ...base, phase });
		return count(canvas, 'arc');
	});
	assert.ok(arcs[0] < arcs[1] && arcs[1] < arcs[2]);
	const focused = mock();
	ice56(focused, { ...base, selected: 1, hover: 4 });
	assert.ok(count(focused, 'arc') > arcs[2]);
});

test('frames are deterministic', () => {
	const a = mock();
	const b = mock();
	ice56(a, { ...base, phase: 0.37 });
	ice56(b, { ...base, phase: 0.37 });
	assert.deepEqual(a.calls, b.calls);
});

test('playback reuses the lattice layer and a new view redraws it', () => {
	const made = [];
	const ownerDocument = {
		createElement() {
			const layer = mock();
			made.push(layer);
			return layer;
		}
	};
	const canvas = mock(600, 520, { ownerDocument });
	ice56(canvas, { ...base, phase: 0.1 });
	const beads = count(made[0], 'rect');
	assert.ok(beads >= 86 * 60);
	ice56(canvas, { ...base, phase: 0.2 });
	assert.equal(count(made[0], 'rect'), beads);
	assert.equal(count(canvas, 'rect'), 0);
	ice56(canvas, { ...base, roll: 26, phase: 0.2 });
	assert.equal(count(made[0], 'rect'), beads * 2);
	assert.equal(made.length, 1);
	assert.equal(count(canvas, 'drawImage'), 3);
});

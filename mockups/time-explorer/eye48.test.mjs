// eye48.test.mjs
// Run: node --test eye48.test.mjs
// Written without a runtime: neither file had been executed when handed over.
import test from 'node:test';
import assert from 'node:assert/strict';
import { eye48, geometry48, spread48 } from './eye48.mjs';

const LONS = [12, 14, 15, 101, 103, 188, 190, 271, 330, 359];
const GLYPHS = ['☉', '☽', '☿', '♀', '♂', '♃', '♄', '♅', '♆', '♇'];
const SIGNS = ['♈', '♉', '♊', '♋', '♌', '♍', '♎', '♏', '♐', '♑', '♒', '♓'];
const COLORS = GLYPHS.map((_, i) => `hsl(${i * 36},70%,60%)`);
const ASPECTS = [
	{ a: 0, b: 3, angle: 90, orb: 1 },
	{ a: 5, b: 7, angle: 90, orb: 7 },
	{ a: 1, b: 2, angle: 0, orb: 1 },
	{ a: 4, b: 8, angle: 120, orb: 3 },
	{ a: 0, b: 6, angle: 180, orb: 2 }
];
const norm = (d) => ((d % 360) + 360) % 360;
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e, `${a} is not within ${e} of ${b}`);
const layout = (extra = {}) => geometry48({ width: 600, height: 560, asc: 47, lons: LONS, ...extra });
const options = (extra = {}) => ({
	dark: true,
	asc: 47,
	lons: LONS,
	aspects: ASPECTS,
	glyphs: GLYPHS,
	colors: COLORS,
	signs: SIGNS,
	selected: -1,
	hover: -1,
	roll: 0,
	tilt: 70,
	...extra
});

function fakeCanvas(width = 600, height = 560) {
	const log = [],
		strokes = [],
		state = {};
	let path = [],
		depth = 0;
	const methods = {
		save: () => {
			depth++;
		},
		restore: () => {
			depth--;
		},
		beginPath: () => {
			path = [];
		},
		moveTo: (x, y) => {
			path.push([x, y]);
		},
		lineTo: (x, y) => {
			path.push([x, y]);
		},
		quadraticCurveTo: (_a, _b, x, y) => {
			path.push([x, y]);
		},
		stroke: () => {
			strokes.push({ path, alpha: state.globalAlpha, width: state.lineWidth });
		},
		createRadialGradient: () => ({ addColorStop: (at, color) => log.push(['stop', at, color]) })
	};
	const ctx = new Proxy(state, {
		get: (target, key) => {
			if (key in target) return target[key];
			return (...args) => {
				log.push([String(key), ...args]);
				return methods[key]?.(...args);
			};
		},
		set: (target, key, value) => {
			target[key] = value;
			if (typeof value !== 'object') log.push(['set', String(key), value]);
			return true;
		}
	});
	return {
		clientWidth: width,
		clientHeight: height,
		width: 0,
		height: 0,
		getContext: () => ctx,
		log,
		strokes,
		depth: () => depth
	};
}

function chord(canvas, g, a, b) {
	const p = g.planets[a],
		q = g.planets[b];
	const same = (m, x, y) => Math.hypot(m[0] - x, m[1] - y) < 1e-6;
	return canvas.strokes.find(
		(s) => s.path.length === 2 && same(s.path[0], p.tx, p.ty) && same(s.path[1], q.tx, q.ty)
	);
}

test('spacing leaves already separate longitudes alone', () => {
	const lons = [350, 20, 80, 200];
	spread48(lons, 24).forEach((x, i) => near(x, lons[i]));
});

test('spacing centres a cluster, including across zero degrees', () => {
	const [a, b] = spread48([359, 1], 20);
	near(a, 350);
	near(b, 10);
});

test('spacing holds the minimum gap and zodiac order for many charts', () => {
	let seed = 48;
	const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
	for (let run = 0; run < 400; run++) {
		const cluster = run % 3 === 0 ? 25 : 360;
		const lons = Array.from({ length: 10 }, () => norm(random() * cluster - 10));
		const out = spread48(lons, 33);
		const order = lons.map((_, i) => i).sort((a, b) => lons[a] - lons[b] || a - b);
		let total = 0;
		order.forEach((i, k) => {
			const gap = norm(out[order[(k + 1) % 10]] - out[i]);
			assert.ok(gap >= 33 - 1e-5, `run ${run}: gap ${gap}`);
			total += gap;
		});
		near(total, 360, 1e-5);
	}
});

test('spacing handles empty, single, identical and three-cluster charts', () => {
	assert.deepEqual(spread48([], 20), []);
	assert.deepEqual(spread48([-10], 20), [350]);
	for (const lons of [Array(10).fill(0), [0, 0, 0, 0, 0, 121, 121, 121, 121, 240]]) {
		const out = spread48(lons, 33).sort((a, b) => a - b);
		out.forEach((x, i) => assert.ok(norm(out[(i + 1) % 10] - x) >= 33 - 1e-5));
	}
});

test('the ascendant is on the left and the zodiac runs anticlockwise', () => {
	for (const asc of [0, 47, 215, 359.5]) {
		const g = layout({ asc });
		const left = g.polar(asc, 1),
			below = g.polar(asc + 90, 1);
		const right = g.polar(asc + 180, 1),
			above = g.polar(asc + 270, 1);
		assert.ok(left[0] < below[0] && below[0] < right[0]);
		assert.ok(below[1] > left[1] && above[1] < left[1]);
		near(left[1], right[1]);
		assert.ok(g.lid(-1, 0)[0] < left[0], 'the corner is beyond the zodiac');
	}
});

test('positive roll turns the complete eye anticlockwise', () => {
	const g = layout({ roll: 90 });
	const centre = g.project(0, 0),
		asc = g.polar(47, 1),
		corner = g.lid(-1, 0);
	near(asc[0], centre[0]);
	near(corner[0], centre[0]);
	assert.ok(asc[1] > centre[1] && corner[1] > asc[1]);
	const a = layout({ roll: 0 }),
		b = layout({ roll: 360 });
	a.planets.forEach((p, i) => near(p.x, b.planets[i].x, 1e-5));
});

test('higher tilt is more face on, and tilt is limited to 15..80', () => {
	const ratio = (tilt) => {
		const g = layout({ tilt });
		return (g.polar(137, 1)[1] - g.polar(317, 1)[1]) / (g.polar(227, 1)[0] - g.polar(47, 1)[0]);
	};
	const values = [15, 35, 55, 70, 80].map(ratio);
	values.slice(1).forEach((v, i) => assert.ok(v > values[i]));
	assert.ok(values[4] > 0.95);
	near(ratio(2), ratio(15));
	near(ratio(120), ratio(80));
});

test('the eye fits at every supported width, roll and tilt', () => {
	for (const [width, height] of [
		[225, 225],
		[320, 300],
		[390, 480],
		[600, 420],
		[950, 600]
	]) {
		for (const roll of [0, 37, 90, 180, 301]) {
			for (const tilt of [15, 45, 70, 80]) {
				const g = layout({ width, height, roll, tilt });
				const points = [];
				for (let i = 0; i <= 40; i++) {
					points.push(g.lid(i / 20 - 1, 1.2), g.lid(i / 20 - 1, -1.2), g.polar(i * 9, 1));
				}
				g.planets.forEach((p) => points.push([p.x, p.y]));
				for (const [x, y] of points) {
					assert.ok(
						x >= 7 && x <= width - 7 && y >= 7 && y <= height - 7,
						`${width}/${roll}/${tilt}: ${x},${y}`
					);
				}
			}
		}
	}
});

test('planet glyphs do not overlap at the default view or face on', () => {
	for (const width of [225, 320, 600, 950]) {
		for (const tilt of [70, 80]) {
			for (const lons of [LONS, Array(10).fill(90), LONS.map((_, i) => 200 + i)]) {
				const g = layout({ width, height: Math.min(width, 640), tilt, lons });
				g.planets.forEach((p, i) =>
					g.planets.slice(i + 1).forEach((q) => {
						const distance = Math.hypot(p.x - q.x, p.y - q.y);
						assert.ok(distance >= 2 * g.radius - 0.5, `${width}/${tilt}: ${distance}`);
					})
				);
			}
		}
	}
});

test('chord anchors keep true longitudes when glyphs are spaced', () => {
	const g = layout({ lons: Array(10).fill(90) });
	assert.ok(new Set(g.planets.map((p) => p.shown.toFixed(3))).size === 10);
	g.planets.forEach((p) => {
		near(p.tx, g.planets[0].tx);
		near(p.ty, g.planets[0].ty);
	});
});

test('hit returns the planet under the pointer or -1', () => {
	for (const [width, height] of [
		[225, 225],
		[950, 600]
	]) {
		for (const roll of [0, 73]) {
			const hit = eye48(fakeCanvas(width, height), options({ roll }));
			const g = layout({ width, height, roll });
			g.planets.forEach((p) => {
				assert.equal(hit(p.x, p.y), p.i);
				assert.equal(hit(p.x + 3, p.y - 3), p.i);
			});
			assert.equal(hit(-100, -100), -1);
			assert.equal(hit(...g.polar(0, 0)), -1);
			assert.equal(hit(NaN, 10), -1);
		}
	}
});

test('invalid longitudes are skipped without shifting planet indices', () => {
	const g = layout({ lons: [10, NaN, 200] });
	assert.deepEqual(
		g.planets.map((p) => p.i),
		[0, 2]
	);
	assert.equal(g.hit(g.planets[1].x, g.planets[1].y), 2);
});

test('the backing store follows device pixel ratio', () => {
	const before = Object.getOwnPropertyDescriptor(globalThis, 'devicePixelRatio');
	try {
		Object.defineProperty(globalThis, 'devicePixelRatio', { value: 2, configurable: true, writable: true });
		const canvas = fakeCanvas(321, 280);
		eye48(canvas, options());
		assert.deepEqual([canvas.width, canvas.height], [642, 560]);
		assert.deepEqual(
			canvas.log.find((x) => x[0] === 'setTransform'),
			['setTransform', 2, 0, 0, 2, 0, 0]
		);
	} finally {
		if (before) Object.defineProperty(globalThis, 'devicePixelRatio', before);
		else delete globalThis.devicePixelRatio;
	}
});

test('both themes draw every glyph and AC with finite coordinates', () => {
	for (const dark of [true, false]) {
		for (const width of [225, 950]) {
			const canvas = fakeCanvas(width, Math.min(width, 640));
			eye48(canvas, options({ dark, selected: 2, hover: 5, roll: 20 }));
			const words = canvas.log.filter((x) => x[0] === 'fillText').map((x) => x[1].replace(/\uFE0E/g, ''));
			for (const glyph of [...SIGNS, ...GLYPHS, 'AC']) {
				assert.equal(words.filter((w) => w === glyph).length, 1, glyph);
			}
			for (const entry of canvas.log) {
				for (const value of entry)
					if (typeof value === 'number') assert.ok(Number.isFinite(value), entry.join(' '));
			}
			assert.equal(canvas.depth(), 0);
		}
	}
});

test('drawing is deterministic and does not change its inputs', () => {
	const input = options({ hover: 4 }),
		copy = structuredClone(input);
	const a = fakeCanvas(),
		b = fakeCanvas();
	eye48(a, input);
	eye48(b, input);
	assert.deepEqual(a.log, b.log);
	assert.deepEqual(input, copy);
});

test('selection and hover emphasise only that planet’s contacts', () => {
	const g = layout(),
		plain = fakeCanvas();
	eye48(plain, options());
	const base = chord(plain, g, 0, 3);
	assert.ok(base, 'the chord joins the true positions');
	for (const state of [{ selected: 0 }, { hover: 0 }, { selected: 5, hover: 0 }]) {
		const canvas = fakeCanvas();
		eye48(canvas, options(state));
		const on = chord(canvas, g, 0, 3),
			off = chord(canvas, g, 5, 7);
		assert.ok(on.alpha > base.alpha && on.width > base.width);
		assert.ok(off.alpha < 0.2 && on.width > off.width);
	}
});

test('tighter aspects are stronger when nothing is focused', () => {
	const canvas = fakeCanvas(),
		g = layout();
	eye48(canvas, options());
	const tight = chord(canvas, g, 0, 3),
		wide = chord(canvas, g, 5, 7);
	assert.ok(tight.alpha > wide.alpha && tight.width > wide.width);
});

test('empty data, unknown contacts and hidden canvases are safe', () => {
	const empty = eye48(fakeCanvas(), { dark: false });
	assert.equal(empty(300, 280), -1);
	assert.doesNotThrow(() =>
		eye48(
			fakeCanvas(),
			options({
				selected: 99,
				aspects: [
					{ a: 0, b: 99, angle: 60, orb: 1 },
					{ a: 3, b: 3, angle: 0, orb: 0 }
				]
			})
		)
	);
	const hidden = fakeCanvas(0, 0);
	assert.equal(eye48(hidden, options())(0, 0), -1);
	assert.equal(hidden.log.length, 0);
});

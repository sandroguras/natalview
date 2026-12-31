// ribbon67.test.mjs
// Run: node --test mockups/time-explorer/ribbon67.test.mjs
// Written without a runtime at hand: neither these tests nor the visual result has been run yet.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mobius67, project67, ribbon67, thread67 } from './ribbon67.mjs';

const GLYPHS = ['☉', '☽', '☿', '♀', '♂', '♃', '♄', '♅', '♆', '♇'];
const LONGITUDES = [3, 41, 67, 102, 139, 171, 208, 246, 281, 329];

function fixture(active = () => true) {
	const planets = LONGITUDES.map((longitude, i) => ({
		u: (longitude * 2) % 360,
		v: longitude < 180 ? 1 : -1,
		glyph: GLYPHS[i],
		color: '#ffcc66'
	}));
	const points = [];
	for (let a = 0; a < 10; a += 1) {
		for (let b = a + 1; b < 10; b += 1) {
			const sum = LONGITUDES[a] + LONGITUDES[b];
			const v = 1 - (LONGITUDES[b] - LONGITUDES[a]) / 180;
			const wrapped = sum >= 360;
			points.push({
				u: wrapped ? sum - 360 : sum,
				v: wrapped ? -v : v,
				active: active(points.length),
				a,
				b
			});
		}
	}
	return { points, planets };
}

function fakeCanvas(width, height = width) {
	const calls = [];
	const context = new Proxy(Object.create(null), {
		get(target, key) {
			if (key in target) return target[key];
			return (...args) => {
				calls.push({ name: String(key), args });
				if (key === 'createRadialGradient') return { addColorStop() {} };
				if (key === 'measureText') return { width: String(args[0]).length * 6 };
				return undefined;
			};
		}
	});
	return {
		clientWidth: width,
		clientHeight: height,
		width: 0,
		height: 0,
		getContext: () => context,
		calls
	};
}

function options(extra = {}) {
	return {
		dark: true,
		roll: 20,
		tilt: 35,
		...fixture(),
		selected: -1,
		hover: -1,
		showAll: false,
		...extra
	};
}

function near(a, b, tolerance = 1e-8) {
	assert.ok(Math.abs(a - b) <= tolerance, `${a} is not close to ${b}`);
}

const texts = (canvas) => canvas.calls.filter((call) => call.name === 'fillText').map((call) => call.args);

test('the projection seam joins with exactly one half twist', () => {
	const view = { width: 640, height: 520, roll: 37, tilt: 35 };
	for (const v of [-1, -2 / 3, -0.2, 0, 1 / 3, 1]) {
		const end = project67(360, v, view);
		const start = project67(0, -v, view);
		for (const key of ['x', 'y', 'z']) near(end[key], start[key]);
		const twice = project67(815, v, view);
		const once = project67(95, v, view);
		for (const key of ['x', 'y', 'z']) near(twice[key], once[key]);
	}
	const top = mobius67(360, 1);
	const other = mobius67(0, 1);
	assert.ok(Math.hypot(top.x - other.x, top.y - other.y, top.z - other.z) > 0.8);
});

test('the front view keeps its center open and tilt flattens the ring', () => {
	const height = (tilt) => {
		const ys = [];
		for (let u = 0; u <= 360; u += 3) {
			for (const v of [-1, 1]) ys.push(project67(u, v, { width: 600, height: 600, tilt }).y);
		}
		return Math.max(...ys) - Math.min(...ys);
	};
	for (let u = 0; u <= 360; u += 5) {
		for (const v of [-1, -0.5, 0, 0.5, 1]) {
			const at = project67(u, v, { width: 600, height: 600 });
			assert.ok(Math.hypot(at.x - 300, at.y - 300) > 80);
		}
	}
	assert.ok(height(35) < height(0) * 0.95);
});

test('the rim fits in the canvas at every supported size and angle', () => {
	for (const [width, height] of [
		[220, 220],
		[320, 480],
		[950, 600],
		[950, 950]
	]) {
		for (const tilt of [-80, -35, 0, 35, 80]) {
			for (const roll of [0, 77, 180, 291]) {
				for (let u = 0; u <= 360; u += 10) {
					for (const v of [-1, 1]) {
						const at = project67(u, v, { width, height, roll, tilt });
						assert.ok(at.x > 0 && at.x < width && at.y > 0 && at.y < height);
					}
				}
			}
		}
	}
});

test('threads start on the planet and take the short way over the seam', () => {
	const { points, planets } = fixture();
	const view = { width: 600, height: 600, roll: 12, tilt: 35 };
	for (const point of points) {
		for (const planet of [planets[point.a], planets[point.b]]) {
			const start = thread67(planet, point);
			const du = Math.abs(start.u - point.u);
			assert.ok(du <= 180 + 1e-8);
			near(Math.abs(start.v - point.v), du / 180);
			const from = project67(start.u, start.v, view);
			const rim = project67(planet.u, planet.v, view);
			near(from.x, rim.x);
			near(from.y, rim.y);
		}
	}
});

test('every visible point and planet returns its own index', () => {
	const settings = options({ showAll: true, ...fixture((i) => i % 3 === 0) });
	for (const [width, height] of [
		[320, 420],
		[900, 700]
	]) {
		const canvas = fakeCanvas(width, height);
		const hit = ribbon67(canvas, settings);
		const view = { width, height, roll: settings.roll, tilt: settings.tilt };
		settings.points.forEach((point, i) => {
			const at = project67(point.u, point.v, view);
			assert.equal(hit(at.x, at.y), i);
		});
		settings.planets.forEach((planet, i) => {
			const at = project67(planet.u, planet.v, view);
			assert.equal(hit(at.x, at.y), 45 + i);
			const glyph = texts(canvas).find(([text]) => text.startsWith(planet.glyph));
			assert.ok(glyph);
			assert.equal(hit(glyph[1], glyph[2]), 45 + i);
		});
	}
});

test('empty space and invalid coordinates return -1', () => {
	const hit = ribbon67(fakeCanvas(600), options({ roll: 0, tilt: 0 }));
	assert.equal(hit(300, 300), -1);
	assert.equal(hit(-500, -500), -1);
	assert.equal(hit(NaN, 20), -1);
});

test('inactive points can be hit only when shown, selected or hovered', () => {
	const data = fixture(() => false);
	const index = 17;
	const point = data.points[index];
	const at = project67(point.u, point.v, { width: 600, height: 600, roll: 20, tilt: 35 });
	const probe = (extra) => ribbon67(fakeCanvas(600), options({ ...data, ...extra }))(at.x, at.y);
	assert.notEqual(probe({}), index);
	assert.equal(probe({ showAll: true }), index);
	assert.equal(probe({ selected: index }), index);
	assert.equal(probe({ hover: index }), index);
});

test('badges of conjunct planets do not cover each other', () => {
	const planets = GLYPHS.map((glyph, i) => ({ u: i * 0.5, v: 1, glyph, color: '#abcdef' }));
	const canvas = fakeCanvas(360);
	ribbon67(canvas, options({ roll: 0, points: [], planets }));
	const places = texts(canvas).filter(([text]) => GLYPHS.includes(text[0]));
	assert.equal(places.length, 10);
	places.forEach((a, i) => {
		for (const b of places.slice(i + 1)) {
			assert.ok(Math.hypot(a[1] - b[1], a[2] - b[2]) >= 14);
		}
	});
});

test('all zodiac names appear and shorten on a small canvas', () => {
	const large = fakeCanvas(900);
	ribbon67(large, options({ roll: 0, tilt: 0 }));
	const names = texts(large).map(([text]) => text);
	for (const name of ['Aries', 'Virgo', 'Libra', 'Pisces']) assert.ok(names.includes(name));
	const small = fakeCanvas(220);
	ribbon67(small, options({ roll: 0, tilt: 0 }));
	assert.ok(texts(small).some(([text]) => text === 'Sag'));
});

test('selecting a pair draws additional threads', () => {
	const strokes = (selected) => {
		const canvas = fakeCanvas(600);
		ribbon67(canvas, options({ selected }));
		return canvas.calls.filter((call) => call.name === 'stroke').length;
	};
	// Two threads with three passes each, plus the selection ring.
	assert.equal(strokes(8) - strokes(-1), 7);
});

test('drawing calls stay finite in both themes and all selection states', () => {
	for (const dark of [true, false]) {
		for (const size of [220, 950]) {
			for (const tilt of [0, 35, 90]) {
				for (const selected of [-1, 0, 44, 45, 54]) {
					const canvas = fakeCanvas(size);
					ribbon67(canvas, options({ dark, tilt, selected, hover: 48, showAll: true }));
					for (const { name, args } of canvas.calls) {
						for (const arg of args) {
							if (typeof arg === 'number') assert.ok(Number.isFinite(arg), name);
						}
						if (name === 'arc') assert.ok(args[2] >= 0);
					}
				}
			}
		}
	}
});

test('the backing store follows device pixels while hits stay in CSS pixels', () => {
	const previous = Object.getOwnPropertyDescriptor(globalThis, 'devicePixelRatio');
	Object.defineProperty(globalThis, 'devicePixelRatio', { value: 2, configurable: true });
	try {
		const canvas = fakeCanvas(500, 400);
		const settings = options();
		const hit = ribbon67(canvas, settings);
		assert.equal(canvas.width, 1000);
		assert.equal(canvas.height, 800);
		const transform = canvas.calls.find((call) => call.name === 'setTransform');
		assert.deepEqual(transform.args, [2, 0, 0, 2, 0, 0]);
		const at = project67(settings.points[5].u, settings.points[5].v, {
			width: 500,
			height: 400,
			roll: 20,
			tilt: 35
		});
		assert.equal(hit(at.x, at.y), 5);
	} finally {
		if (previous) Object.defineProperty(globalThis, 'devicePixelRatio', previous);
		else delete globalThis.devicePixelRatio;
	}
});

test('a hidden canvas draws nothing and has no targets', () => {
	const canvas = fakeCanvas(0);
	const hit = ribbon67(canvas, options());
	assert.equal(hit(0, 0), -1);
	assert.equal(canvas.calls.length, 0);
});

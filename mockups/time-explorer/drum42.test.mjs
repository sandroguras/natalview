// drum42.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { drum42, drumGeometry, readable } from './drum42.mjs';

const signs = [
	'Aries',
	'Taurus',
	'Gemini',
	'Cancer',
	'Leo',
	'Virgo',
	'Libra',
	'Scorpio',
	'Sagittarius',
	'Capricorn',
	'Aquarius',
	'Pisces'
];
const bodies = [
	['Sun', '☉', '#ffd166'],
	['Moon', '☽', '#dfe7ff'],
	['Mercury', '☿', '#8ecae6'],
	['Venus', '♀', '#ff9ebb'],
	['Mars', '♂', '#ff5d5d'],
	['Jupiter', '♃', '#f4a261'],
	['Saturn', '♄', '#c2a878'],
	['Uranus', '♅', '#62e0d9'],
	['Neptune', '♆', '#5b8cff'],
	['Pluto', '♇', '#b388eb']
];
const spread = [280, 14, 262, 317, 101, 129, 2, 58, 359.5, 303];
const makePlanets = (lons) => bodies.map(([name, glyph, color], i) => ({ name, glyph, color, lon: lons[i] }));
const planets = makePlanets(spread);
const near = (actual, expected, tolerance = 1e-6) =>
	assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} is not close to ${expected}`);

function fakeCanvas(width, height) {
	const calls = [];
	const state = {};
	const ctx = new Proxy(state, {
		get(target, key) {
			if (key in target) return target[key];
			return (...args) => {
				calls.push({ name: key, args });
				if (key === 'measureText') return { width: String(args[0]).length * 6 };
				if (String(key).startsWith('create')) return { addColorStop() {} };
				return undefined;
			};
		},
		set(target, key, value) {
			target[key] = value;
			return true;
		}
	});
	return { clientWidth: width, clientHeight: height, width: 0, height: 0, calls, getContext: () => ctx };
}

test('the Sun is at the front by default, and a selected planet replaces it', () => {
	const sun = drumGeometry(640, 360, { planets, signs });
	near(sun.front, 280);
	near(sun.markers[0].dot.y, 180);
	assert.equal(sun.markers[0].front, true);
	const mars = drumGeometry(640, 360, { planets, signs, selected: 4 });
	near(mars.front, 101);
	near(mars.markers[4].dot.y, 180);
	assert.equal(mars.markers[4].front, true);
});

test('roll turns the drum around its long axis', () => {
	const quarter = drumGeometry(640, 360, { planets, signs, roll: 90 });
	near(quarter.front, 10);
	assert.ok(quarter.markers[0].dot.y > 180);
	const back = drumGeometry(640, 360, { planets, signs, roll: 180 });
	near(back.markers[0].dot.y, 180);
	assert.equal(back.markers[0].front, false);
	const full = drumGeometry(640, 360, { planets, signs, roll: 360 });
	const start = drumGeometry(640, 360, { planets, signs });
	full.markers.forEach((m, i) => {
		near(m.dot.x, start.markers[i].dot.x);
		near(m.dot.y, start.markers[i].dot.y);
	});
});

test('longitude rises upwards and is continuous across Aries', () => {
	const geo = drumGeometry(640, 360, { planets: makePlanets(Array(10).fill(0)), signs });
	assert.ok(geo.project(0, 20).y < geo.project(0, 0).y);
	assert.ok(geo.project(0, 340).y > geo.project(0, 0).y);
	const before = geo.project(0, 359.9999),
		after = geo.project(0, 0.0001);
	assert.ok(Math.hypot(before.x - after.x, before.y - after.y) < 0.01);
});

test('every sign is a flat face of the prism', () => {
	const geo = drumGeometry(700, 400, { planets, signs, roll: 23 });
	for (let k = 0; k < 12; k++) {
		const a = geo.project(0, k * 30 + 0.001);
		const b = geo.project(0, k * 30 + 11);
		const c = geo.project(0, k * 30 + 29.999);
		near((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x), 0, 0.01);
	}
});

test('tilt opens the cross-section and stays within 15 to 80', () => {
	const openness = (tilt) => {
		const g = drumGeometry(640, 360, { planets, signs, tilt });
		const wide = g.project(0, g.front + 180).x - g.project(0, g.front).x;
		const tall = g.project(0, g.front - 90).y - g.project(0, g.front + 90).y;
		return wide / tall;
	};
	assert.ok(openness(15) < openness(35));
	assert.ok(openness(35) < openness(80));
	near(openness(-20), openness(15));
	near(openness(120), openness(80));
	near(openness(undefined), openness(35));
});

test('planets keep their order in evenly spaced lanes', () => {
	for (const width of [230, 420, 900]) {
		const { markers, half } = drumGeometry(width, 300, { planets, signs, tilt: 80 });
		const step = markers[1].lane - markers[0].lane;
		assert.ok(step > 0);
		markers.slice(1).forEach((m, i) => near(m.lane - markers[i].lane, step));
		assert.ok(markers[0].lane > -half && markers[9].lane < half);
	}
});

test('the drum and its badges fit at every size, tilt and roll', () => {
	for (const [width, height] of [
		[230, 240],
		[320, 280],
		[640, 360],
		[900, 420]
	]) {
		for (const tilt of [15, 35, 80]) {
			for (let roll = 0; roll < 360; roll += 47) {
				const geo = drumGeometry(width, height, { planets, signs, tilt, roll });
				const points = [...geo.markers];
				for (let k = 0; k < 12; k++) {
					points.push(geo.project(-geo.half, k * 30), geo.project(geo.half, k * 30));
				}
				for (const p of points) {
					assert.ok(p.x >= 0 && p.x <= width, `x ${p.x} at ${width}, tilt ${tilt}, roll ${roll}`);
					assert.ok(p.y >= 0 && p.y <= height, `y ${p.y} at ${height}, tilt ${tilt}, roll ${roll}`);
				}
			}
		}
	}
});

test('each glyph can be selected, near side, far side and in conjunction', () => {
	const tight = makePlanets([100, 101, 102, 100, 103, 101, 100, 104, 102, 100]);
	for (const set of [planets, tight, makePlanets(Array(10).fill(200))]) {
		for (const width of [230, 480, 900]) {
			for (let roll = 0; roll < 360; roll += 30) {
				const geo = drumGeometry(width, 320, { planets: set, signs, roll });
				for (const m of geo.markers) {
					assert.equal(geo.hit(m.x, m.y), m.index);
					for (const other of geo.markers.slice(m.index + 1)) {
						const d = Math.hypot(m.x - other.x, m.y - other.y);
						assert.ok(d > geo.size * 0.7, `${m.index} and ${other.index} overlap: ${d}`);
					}
				}
			}
		}
	}
});

test('empty space selects nothing', () => {
	const geo = drumGeometry(640, 360, { planets, signs });
	assert.equal(geo.hit(-100, -100), -1);
	assert.equal(drumGeometry(640, 360, { planets: [], signs }).hit(320, 180), -1);
});

test('rendering sets the DPR backing, draws all labels and returns the hit test', () => {
	const previous = globalThis.devicePixelRatio;
	globalThis.devicePixelRatio = 2;
	try {
		for (const dark of [true, false]) {
			for (const width of [230, 640, 900]) {
				const canvas = fakeCanvas(width, 360);
				const options = { roll: 0, tilt: 35, dark, selected: 4, hover: 1, planets, signs };
				const hit = drum42(canvas, options);
				assert.equal(canvas.width, width * 2);
				assert.equal(canvas.height, 720);
				const texts = canvas.calls.filter((c) => c.name === 'fillText').map((c) => String(c.args[0]));
				for (const planet of planets) assert.ok(texts.some((t) => t.startsWith(planet.glyph)));
				assert.ok(texts.includes(width < 420 ? 'Can' : 'Cancer'));
				assert.ok(texts.some((t) => t.startsWith('♋')));
				assert.ok(texts.includes('Moon 14° Aries'));
				for (const call of canvas.calls) {
					for (const arg of call.args) {
						if (typeof arg === 'number') assert.ok(Number.isFinite(arg), `${String(call.name)} got ${arg}`);
					}
				}
				for (const m of drumGeometry(width, 360, options).markers) {
					assert.equal(hit(m.x, m.y), m.index);
				}
			}
		}
	} finally {
		if (previous === undefined) delete globalThis.devicePixelRatio;
		else globalThis.devicePixelRatio = previous;
	}
});

test('a hidden canvas is safe', () => {
	const hit = drum42(fakeCanvas(0, 0), { planets, signs });
	assert.equal(hit(0, 0), -1);
});

test('planet colors are adjusted only when the theme needs it', () => {
	assert.equal(readable('#ffd166', true), 'rgb(255,209,102)');
	assert.notEqual(readable('#ffd166', false), 'rgb(255,209,102)');
	assert.notEqual(readable('#101030', true), 'rgb(16,16,48)');
	assert.equal(readable('hsl(40 80% 50%)', true), 'hsl(40 80% 50%)');
});

// galaxy51.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { galaxy51, project51 } from './galaxy51.mjs';

const RAD = Math.PI / 180;

function fakeCanvas(width, height) {
	const calls = [];
	const state = { depth: 0 };
	const gradient = () => ({
		addColorStop(offset, color) {
			assert.ok(offset >= 0 && offset <= 1, 'gradient offset in range');
			assert.doesNotMatch(String(color), /NaN|undefined/);
		}
	});
	const target = {
		measureText: (value) => ({ width: String(value).length * 6 }),
		createLinearGradient: gradient,
		createRadialGradient(...args) {
			assert.ok(args.every(Number.isFinite), 'finite gradient geometry');
			assert.ok(args[2] >= 0 && args[5] >= 0, 'gradient radii are not negative');
			return gradient();
		}
	};
	const ctx = new Proxy(target, {
		get(object, key) {
			if (key in object) return object[key];
			return (...args) => {
				for (const arg of args) {
					if (typeof arg === 'number') assert.ok(Number.isFinite(arg), `${String(key)} got ${arg}`);
				}
				if (key === 'arc') assert.ok(args[2] >= 0, 'arc radius is not negative');
				if (key === 'save') state.depth++;
				if (key === 'restore') state.depth--;
				assert.ok(state.depth >= 0, 'restore has a matching save');
				calls.push([key, ...args]);
			};
		},
		set(object, key, value) {
			if (typeof value === 'number') assert.ok(Number.isFinite(value), `${String(key)} is finite`);
			if (typeof value === 'string') assert.doesNotMatch(value, /NaN|undefined/);
			object[key] = value;
			return true;
		}
	});
	return { clientWidth: width, clientHeight: height, width: 0, height: 0, getContext: () => ctx, calls, state };
}

// A synthetic great circle whose center is due south at 30 degrees.
function makeBand(az = 180, alt = 30, slope = 55) {
	const a = az * RAD;
	const e = alt * RAD;
	const s = slope * RAD;
	const u = [Math.cos(e) * Math.sin(a), Math.cos(e) * Math.cos(a), Math.sin(e)];
	const east = [Math.cos(a), -Math.sin(a), 0];
	const north = [-Math.sin(e) * Math.sin(a), -Math.sin(e) * Math.cos(a), Math.cos(e)];
	const t = east.map((n, i) => n * Math.cos(s) + north[i] * Math.sin(s));
	return Array.from({ length: 360 }, (_, l) => {
		const v = u.map((n, i) => n * Math.cos(l * RAD) + t[i] * Math.sin(l * RAD));
		return {
			az: (Math.atan2(v[0], v[1]) / RAD + 360) % 360,
			alt: Math.asin(Math.max(-1, Math.min(1, v[2]))) / RAD
		};
	});
}

const band = makeBand();
const planets = [...'☉☽☿♀♂♃♄♅♆♇'].map((glyph, i) => ({
	az: i * 36,
	alt: i % 2 ? -8 : 12,
	color: '#d7a34a',
	glyph
}));
const stars = [
	{ az: 70, alt: 48, name: 'Test Alpha', mag: -1.4 },
	{ az: 285, alt: 52, name: 'Test Beta', mag: 0.6 },
	{ az: 110, alt: -50, name: 'Test Gamma', mag: 2.4 }
];
const base = { dark: true, band, stars, planets, roll: 0, tilt: 40, selected: -1, hover: -1 };
const draw = (extra = {}, w = 800, h = 700) => {
	const canvas = fakeCanvas(w, h);
	const options = { ...base, ...extra };
	return { canvas, hit: galaxy51(canvas, options), view: project51(w, h, options) };
};
const texts = (canvas) => canvas.calls.filter(([name]) => name === 'fillText');

test('renders finite, balanced output across sizes, themes and tilts', () => {
	for (const [w, h] of [
		[225, 225],
		[320, 360],
		[620, 480],
		[950, 700]
	]) {
		for (const dark of [true, false]) {
			for (const tilt of [15, 18, 80]) {
				const { canvas } = draw({ dark, tilt, selected: 10, hover: 370 }, w, h);
				assert.equal(canvas.state.depth, 0);
				assert.ok(canvas.calls.length > 1500);
			}
		}
	}
});

test('sets the backing store from the device pixel ratio', () => {
	const previous = Object.getOwnPropertyDescriptor(globalThis, 'devicePixelRatio');
	Object.defineProperty(globalThis, 'devicePixelRatio', { value: 2, configurable: true, writable: true });
	try {
		const { canvas } = draw({}, 333, 251);
		assert.deepEqual([canvas.width, canvas.height], [666, 502]);
		const transform = canvas.calls.find(([name]) => name === 'setTransform');
		assert.deepEqual(transform.slice(1), [2, 0, 0, 2, 0, 0]);
	} finally {
		if (previous) Object.defineProperty(globalThis, 'devicePixelRatio', previous);
		else delete globalThis.devicePixelRatio;
	}
});

test('is deterministic', () => {
	assert.deepEqual(draw().canvas.calls, draw().canvas.calls);
});

test('projects north away from the viewer, east to the right and zenith up', () => {
	const view = project51(600, 600);
	assert.ok(view.point(0, 0).y < view.cy);
	assert.ok(view.point(180, 0).y > view.cy);
	assert.ok(view.point(90, 0).x > view.cx);
	assert.ok(view.point(0, 90).y < view.point(0, 0).y);
	assert.deepEqual(project51(600, 600, { tilt: 2 }).point(20, 10), project51(600, 600, { tilt: 15 }).point(20, 10));
	assert.deepEqual(project51(600, 600, { tilt: 89 }).point(20, 10), project51(600, 600, { tilt: 80 }).point(20, 10));
});

test('hits all ten planets, at the place their glyphs are drawn', () => {
	for (const [w, h] of [
		[320, 320],
		[900, 700]
	]) {
		const { canvas, hit, view } = draw({}, w, h);
		planets.forEach((planet, i) => {
			const p = view.point(planet.az, planet.alt);
			assert.equal(hit(p.x, p.y), i);
			const drawn = texts(canvas).find(([, value]) => value.startsWith(planet.glyph));
			assert.ok(drawn, `glyph ${i} is drawn`);
			assert.ok(Math.hypot(drawn[2] - p.x, drawn[3] - p.y) < 2);
		});
	}
});

test('hits catalog stars above and below the horizon', () => {
	const { hit, view } = draw({ planets: [] });
	stars.forEach((star, i) => {
		const p = view.point(star.az, star.alt);
		assert.equal(hit(p.x, p.y), 370 + i);
	});
});

test('hits every degree of the band to within two pixels', () => {
	for (const tilt of [18, 40, 75]) {
		const { hit, view } = draw({ planets: [], stars: [], tilt });
		band.forEach((place) => {
			const p = view.point(place.az, place.alt);
			const code = hit(p.x, p.y);
			assert.ok(code >= 10 && code <= 369);
			const found = band[code - 10];
			const q = view.point(found.az, found.alt);
			assert.ok(Math.hypot(p.x - q.x, p.y - q.y) <= 2);
		});
	}
});

test('gives planets priority over stars and the band', () => {
	const planet = { ...band[40], color: '#fff', glyph: '♃' };
	const star = { ...band[40], name: 'Covered', mag: 1 };
	const p = project51(800, 700, base).point(band[40].az, band[40].alt);
	assert.equal(draw({ planets: [planet], stars: [star] }).hit(p.x, p.y), 0);
	assert.equal(draw({ planets: [], stars: [star] }).hit(p.x, p.y), 370);
});

test('returns -1 for empty, outside and invalid points', () => {
	const { hit } = draw();
	for (const [x, y] of [
		[1, 1],
		[799, 699],
		[-5, 20],
		[900, 20],
		[20, 900],
		[NaN, 20],
		[undefined, undefined]
	]) {
		assert.equal(hit(x, y), -1);
	}
});

test('hover and selection change the drawing but not the hits', () => {
	const plain = draw();
	for (const code of [0, 9, 10, 215, 369, 370, 372]) {
		const hovered = draw({ hover: code });
		const chosen = draw({ selected: code });
		assert.notDeepEqual(hovered.canvas.calls, plain.canvas.calls);
		assert.notDeepEqual(chosen.canvas.calls, hovered.canvas.calls);
		for (let x = 20; x < 800; x += 65) {
			for (let y = 20; y < 700; y += 65) assert.equal(chosen.hit(x, y), plain.hit(x, y));
		}
	}
	assert.ok(texts(draw({ hover: 372 }, 225, 225).canvas).some(([, value]) => value === 'Test Gamma'));
	assert.ok(texts(draw({ selected: 133 }).canvas).some(([, value]) => value.includes('123°')));
});

test('ignores hover and selection codes that have no item', () => {
	const plain = draw().canvas.calls;
	for (const code of [-1, 9999, NaN, 3.5]) {
		assert.deepEqual(draw({ selected: code, hover: code }).canvas.calls, plain);
	}
});

test('keeps cardinal labels inside the canvas', () => {
	for (const w of [225, 390, 950]) {
		for (const tilt of [15, 45, 80]) {
			for (const roll of [0, 45, 200]) {
				const { canvas } = draw({ tilt, roll }, w, w);
				for (const name of ['N', 'E', 'S', 'W']) {
					const found = texts(canvas).find(([, value]) => value === name);
					assert.ok(found, `${name} is drawn`);
					assert.ok(found[2] > 6 && found[2] < w - 6 && found[3] > 6 && found[3] < w - 6);
				}
			}
		}
	}
});

test('draws thousands of grains, concentrated at the Galactic center', () => {
	const { canvas, view } = draw({ tilt: 60, planets: [], stars: [] });
	const grains = canvas.calls.filter(([name, , , width]) => name === 'fillRect' && width < 5);
	assert.ok(grains.length > 3000);
	const near = (place) => {
		const p = view.point(place.az, place.alt);
		return grains.filter(([, x, y]) => Math.hypot(x - p.x, y - p.y) < view.R * 0.35).length;
	};
	assert.ok(near(band[0]) > near(band[180]) * 2);
});

test('a full turn returns to the same picture and a part turn moves it', () => {
	const start = project51(500, 500, { roll: 0 }).point(30, 20);
	const full = project51(500, 500, { roll: 360 }).point(30, 20);
	const part = project51(500, 500, { roll: 25 }).point(30, 20);
	assert.ok(Math.hypot(start.x - full.x, start.y - full.y) < 1e-6);
	assert.ok(Math.hypot(start.x - part.x, start.y - part.y) > 10);
});

test('copes with missing data and a hidden canvas', () => {
	const canvas = fakeCanvas(400, 400);
	const hit = galaxy51(canvas, { dark: false, stars: [{ az: NaN, alt: 2, name: 'Bad', mag: 1 }] });
	assert.equal(hit(200, 200), -1);
	assert.equal(canvas.state.depth, 0);
	assert.equal(galaxy51(fakeCanvas(0, 0), base)(0, 0), -1);
});

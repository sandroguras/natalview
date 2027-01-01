// clock43.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { clock43, layout43, point43, spread43, train43 } from './clock43.mjs';

const SIGNS = [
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
const GLYPHS = [...'☉☽☿♀♂♃♄♅♆♇'];
const NAMES = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto'];
const EVEN = NAMES.map((_, i) => i * 36 + 4);
const TIGHT = [359, 0, 1, 359.5, 0.5, 2, 358, 1.5, 0, 3];
const WIDTHS = [230, 320, 480, 900];

const makePlanets = (lons) =>
	lons.map((lon, i) => ({
		lon,
		glyph: GLYPHS[i],
		color: `hsl(${i * 36} 75% 60%)`,
		name: NAMES[i],
		speed: i === 2 ? -1.1 : i === 1 ? 13.2 : 0.5
	}));
const options = (extra = {}) => ({
	dark: true,
	planets: makePlanets(EVEN),
	signs: SIGNS,
	asc: 12,
	mc: 281,
	turn: 0,
	selected: -1,
	hover: -1,
	...extra
});
const close = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} is not close to ${b}`);
const apart = (a, b) => Math.abs(((a - b + 540) % 360) - 180);

function fakeCanvas(width, height = width) {
	const calls = [];
	const state = {};
	const ctx = new Proxy(state, {
		get(target, key) {
			if (key in target) return target[key];
			return (...args) => {
				for (const n of args)
					if (typeof n === 'number') assert.ok(Number.isFinite(n), `${String(key)} got ${n}`);
				if (key === 'arc') assert.ok(args[2] >= 0, 'negative arc radius');
				calls.push([key, ...args]);
				if (key === 'measureText') return { width: args[0].length * 7 };
				if (key === 'createLinearGradient') return { addColorStop() {} };
				return undefined;
			};
		}
	});
	return { clientWidth: width, clientHeight: height, width: 0, height: 0, getContext: () => ctx, calls };
}

test('Aries starts at the left and Taurus lies below it', () => {
	const aries = point43(100, 100, 50, 0);
	close(aries.x, 50);
	close(aries.y, 100);
	const taurus = point43(100, 100, 50, 45);
	assert.ok(taurus.x < 100 && taurus.y > 100);
	close(point43(100, 100, 50, 90).y, 150);
	close(point43(100, 100, 50, 180).x, 150);
	close(point43(100, 100, 50, 270).y, 50);
});

test('badges that have room keep their exact longitude', () => {
	spread43(EVEN, 13).forEach((lon, i) => close(lon, EVEN[i]));
	assert.deepEqual(spread43([], 13), []);
});

test('crowded badges separate, including across 0° Aries', () => {
	for (const lons of [TIGHT, Array(10).fill(0), Array(10).fill(217)]) {
		const out = spread43(lons, 13);
		for (let i = 0; i < 10; i++) {
			for (let j = i + 1; j < 10; j++) assert.ok(apart(out[i], out[j]) >= 13 - 1e-6);
		}
	}
	const pair = spread43([359, 1], 10);
	close(pair[0], 355);
	close(pair[1], 5);
});

test('badges never overlap and tips stay exact at every width', () => {
	for (const width of WIDTHS) {
		const g = layout43(width, width, makePlanets(TIGHT));
		g.badges.forEach((a, i) => {
			assert.ok(a.x - g.br >= 0 && a.x + g.br <= width && a.y - g.br >= 0 && a.y + g.br <= width);
			g.badges.slice(i + 1).forEach((b) => assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= 2 * g.br));
			const exact = point43(g.cx, g.cy, g.tracks[i], TIGHT[i]);
			close(g.tips[i].x, exact.x);
			close(g.tips[i].y, exact.y);
		});
	}
});

test('every badge and well-separated hand tip can be selected', () => {
	for (const width of WIDTHS) {
		for (const lons of [EVEN, TIGHT]) {
			const planets = makePlanets(lons);
			const hit = clock43(fakeCanvas(width), options({ planets }));
			const g = layout43(width, width, planets);
			g.badges.forEach((p, i) => assert.equal(hit(p.x, p.y), i));
			if (lons === EVEN) g.tips.forEach((p, i) => assert.equal(hit(p.x, p.y), i));
			assert.equal(hit(1, 1), -1);
			assert.equal(hit(width / 2, width / 2), -1);
			assert.equal(hit(NaN, NaN), -1);
		}
	}
});

test('hits follow the centred clock in a rectangular canvas', () => {
	const hit = clock43(fakeCanvas(500, 320), options());
	layout43(500, 320, makePlanets(EVEN)).badges.forEach((p, i) => assert.equal(hit(p.x, p.y), i));
});

test('gear teeth meet gaps throughout a turn', () => {
	for (const [ns, np, nr, count] of [
		[120, 24, 168, 6],
		[60, 12, 84, 6],
		[48, 18, 84, 3],
		[24, 9, 42, 3]
	]) {
		for (const sun of [0, 0.37, -2.1, 12]) {
			const t = train43(ns, np, nr, count, sun);
			for (const { phi, rot } of t.pinions) {
				close(Math.cos((phi - sun) * ns + (phi + Math.PI - rot) * np), -1);
				close(Math.cos((phi - t.ring) * nr - (phi - rot) * np), -1);
			}
		}
	}
});

test('renders both themes and optional states with balanced canvas state', () => {
	for (const width of WIDTHS) {
		for (const dark of [true, false]) {
			for (const extra of [{}, { asc: null, mc: null }, { selected: 3, hover: 2 }, { turn: -1234.5 }]) {
				const canvas = fakeCanvas(width);
				clock43(canvas, options({ dark, ...extra }));
				const count = (name) => canvas.calls.filter(([key]) => key === name).length;
				assert.equal(count('save'), count('restore'));
				const labels = canvas.calls.filter(([key]) => key === 'fillText').map((call) => call[1]);
				GLYPHS.forEach((g) => assert.ok(labels.includes(g + '\uFE0E')));
				assert.equal(labels.includes('AC'), extra.asc !== null);
				assert.equal(labels.includes('MC'), extra.mc !== null);
			}
		}
	}
});

test('draws a hand to each exact longitude', () => {
	const canvas = fakeCanvas(600);
	clock43(canvas, options());
	for (const tip of layout43(600, 600, makePlanets(EVEN)).tips) {
		assert.ok(canvas.calls.some(([key, x, y]) => key === 'lineTo' && Math.hypot(x - tip.x, y - tip.y) < 1e-6));
	}
});

test('sizes the backing store for the display and ignores an unmounted canvas', () => {
	const before = Object.getOwnPropertyDescriptor(globalThis, 'devicePixelRatio');
	Object.defineProperty(globalThis, 'devicePixelRatio', { value: 2, configurable: true });
	try {
		const canvas = fakeCanvas(321);
		clock43(canvas, options());
		assert.equal(canvas.width, 642);
		assert.equal(canvas.height, 642);
	} finally {
		if (before) Object.defineProperty(globalThis, 'devicePixelRatio', before);
		else delete globalThis.devicePixelRatio;
	}
	const empty = fakeCanvas(0);
	assert.equal(clock43(empty, options())(0, 0), -1);
	assert.equal(empty.calls.length, 0);
});

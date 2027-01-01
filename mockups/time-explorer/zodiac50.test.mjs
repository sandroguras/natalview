// zodiac50.test.mjs: run with `node --test zodiac50.test.mjs`.
// Written without a shell in this session, so these tests have not been executed yet.
import test from 'node:test';
import assert from 'node:assert/strict';
import { RING, latHeight, view50, zodiac50 } from './zodiac50.mjs';

const starts = [29, 53.7, 90.4, 118.3, 138.2, 174.2, 218, 241.1, 247.7, 266.6, 299.7, 327.9, 351.6];
const names = [
	['Aries', 'Ari'],
	['Taurus', 'Tau'],
	['Gemini', 'Gem'],
	['Cancer', 'Cnc'],
	['Leo', 'Leo'],
	['Virgo', 'Vir'],
	['Libra', 'Lib'],
	['Scorpius', 'Sco'],
	['Ophiuchus', 'Oph'],
	['Sagittarius', 'Sgr'],
	['Capricornus', 'Cap'],
	['Aquarius', 'Aqr'],
	['Pisces', 'Psc']
];
const arcs = starts.map((start, i) => ({
	start,
	end: starts[i + 1] ?? starts[0] + 360,
	name: names[i][0],
	symbol: names[i][1]
}));
const signs = [...'♈♉♊♋♌♍♎♏♐♑♒♓'];
const glyphs = [...'☉☽☿♀♂♃♄♅♆♇'];
const PISCES = 12;
const inArc = (lon) => arcs.find((a) => (lon - a.start + 360) % 360 < a.end - a.start);
const makePlanets = (lonOf) =>
	glyphs.map((glyph, i) => ({
		lon: lonOf(i),
		lat: (i % 5) - 2,
		glyph,
		color: `#${(0x808080 + i * 0x0a0502).toString(16)}`,
		region: inArc(lonOf(i)).symbol
	}));
const spread = makePlanets((i) => i * 36 + 10);
const stars = Array.from({ length: 40 }, (_, i) => ({
	lon: i * 9,
	lat: ((i * 17) % 120) - 60,
	mag: (i % 7) - 1
}));

function fakeCanvas(width = 600, height = 420) {
	const log = [];
	const state = { font: '10px serif' };
	const gradient = { addColorStop: (...args) => log.push(['addColorStop', ...args]) };
	const ctx = new Proxy(state, {
		get(target, key) {
			if (key in target) return target[key];
			return (...args) => {
				log.push([key, ...args]);
				if (key === 'measureText') {
					return { width: args[0].length * parseFloat(target.font.match(/([\d.]+)px/)[1]) * 0.55 };
				}
				return String(key).endsWith('Gradient') ? gradient : undefined;
			};
		},
		set(target, key, value) {
			target[key] = value;
			log.push(['set', key, typeof value === 'object' ? 'gradient' : value]);
			return true;
		}
	});
	return { clientWidth: width, clientHeight: height, width: 0, height: 0, getContext: () => ctx, log };
}

function render(options = {}, width = 600, height = 420) {
	const canvas = fakeCanvas(width, height);
	const hit = zodiac50(canvas, {
		dark: true,
		arcs,
		planets: spread,
		signs,
		stars,
		roll: 0,
		tilt: 37,
		selected: 0,
		hover: -1,
		...options
	});
	return { canvas, hit, log: canvas.log };
}
const plain = (s) => s.replace(/\uFE0E/g, '');
const texts = (log) => log.filter(([key]) => key === 'fillText');
const ringText = (log) =>
	texts(log)
		.filter(([, , x, y]) => x === 0 && y === 0)
		.map(([, ch]) => ch)
		.join('');
const label = (log, glyph) => texts(log).find(([, t]) => plain(t) === glyph);
const styles = (log) => log.filter(([key]) => key === 'set').map(([, , value]) => String(value));
const ROSE = '240,127,159';

test('projection and its inverse agree across roll and tilt', () => {
	for (const tilt of [15, 37, 60, 80]) {
		for (const roll of [-400, 0, 77]) {
			const view = view50(600, 420, roll, tilt);
			for (let lon = 0; lon < 360; lon += 23) {
				const p = view.at(lon, 0.9);
				const q = view.inverse(p.x, p.y);
				assert.ok(Math.abs(q.r - 0.9) < 1e-8);
				const turn = Math.abs(q.lon - lon) % 360;
				assert.ok(Math.min(turn, 360 - turn) < 1e-6);
			}
		}
	}
});

test('the disk and its gates stay inside every supported canvas', () => {
	for (const [w, h] of [
		[230, 230],
		[320, 260],
		[600, 420],
		[950, 650]
	]) {
		for (const tilt of [15, 37, 80]) {
			const view = view50(w, h, 20, tilt);
			for (let lon = 0; lon < 360; lon += 7) {
				for (const z of [0, 0.15]) {
					const p = view.at(lon, 1, z);
					assert.ok(p.x >= 0 && p.x <= w && p.y >= 0 && p.y <= h, `${w}x${h} tilt ${tilt} lon ${lon}`);
				}
			}
		}
	}
});

test('zero is on the left, longitude runs counterclockwise and the near side is larger', () => {
	const view = view50(600, 420);
	assert.ok(view.at(0, 1).x < 300);
	assert.ok(view.at(90, 1).y > view.at(270, 1).y);
	const width = (lon) => Math.abs(view.at(lon + 5, 1).x - view.at(lon - 5, 1).x);
	assert.ok(width(90) > width(270));
});

test('every constellation is hit at its middle and just inside both boundaries', () => {
	for (const [w, h, roll, tilt] of [
		[230, 230, 0, 37],
		[600, 420, 133, 15],
		[950, 650, -48, 80]
	]) {
		const { hit } = render({ planets: [], roll, tilt }, w, h);
		const view = view50(w, h, roll, tilt);
		arcs.forEach((arc, i) => {
			for (const lon of [arc.start + 0.2, (arc.start + arc.end) / 2, arc.end - 0.2]) {
				const p = view.at(lon, RING.text);
				assert.equal(hit(p.x, p.y), 10 + i, `${arc.name} at ${lon}`);
			}
		});
	}
});

test('the last constellation continues across zero', () => {
	const { hit } = render({ planets: [] });
	const view = view50(600, 420);
	for (const lon of [355, 0, 5, 28]) {
		const p = view.at(lon, RING.text);
		assert.equal(hit(p.x, p.y), 10 + PISCES);
	}
});

test('planet beads and their glyphs return the same planet', () => {
	for (const [w, h] of [
		[230, 230],
		[600, 420],
		[950, 650]
	]) {
		const { hit, log } = render({}, w, h);
		const view = view50(w, h);
		spread.forEach((planet, i) => {
			const p = view.at(planet.lon, RING.planet, latHeight(planet.lat));
			assert.equal(hit(p.x, p.y), i);
			const [, , x, y] = label(log, planet.glyph);
			assert.equal(hit(x, y), i);
		});
	}
});

test('north latitude lifts a bead and extreme values stay bounded', () => {
	const view = view50(600, 420);
	assert.ok(view.at(40, RING.planet, latHeight(5)).y < view.at(40, RING.planet, latHeight(-5)).y);
	assert.equal(latHeight(90), latHeight(18));
	assert.equal(latHeight(undefined), 0);
});

test('glyphs of a ten-planet conjunction stay apart, on canvas and selectable', () => {
	const planets = makePlanets(() => 100).map((p) => ({ ...p, lat: 0 }));
	const { hit, log } = render({ planets }, 360, 300);
	const spots = glyphs.map((g) => label(log, g).slice(2));
	spots.forEach(([x, y], i) => {
		assert.ok(x > 0 && x < 360 && y > 0 && y < 300);
		assert.equal(hit(x, y), i);
		for (const [ox, oy] of spots.slice(i + 1)) assert.ok(Math.hypot(x - ox, y - oy) >= 13);
	});
});

test('blank and invalid points return -1', () => {
	const { hit } = render({ planets: [] });
	const view = view50(600, 420);
	for (const r of [0, 0.45, RING.planet]) {
		const p = view.at(100, r);
		assert.equal(hit(p.x, p.y), -1);
	}
	for (const [x, y] of [
		[1, 1],
		[-5, 50],
		[601, 50],
		[50, 421],
		[NaN, 10]
	]) {
		assert.equal(hit(x, y), -1);
	}
});

test('the backing store follows device pixel ratio while hits stay in CSS pixels', () => {
	const previous = Object.getOwnPropertyDescriptor(globalThis, 'devicePixelRatio');
	Object.defineProperty(globalThis, 'devicePixelRatio', { value: 2, configurable: true });
	try {
		const { canvas, hit } = render({ planets: [] });
		assert.deepEqual([canvas.width, canvas.height], [1200, 840]);
		const p = view50(600, 420).at(150, RING.text);
		assert.equal(hit(p.x, p.y), 14);
	} finally {
		if (previous) Object.defineProperty(globalThis, 'devicePixelRatio', previous);
		else delete globalThis.devicePixelRatio;
	}
});

test('all signs are drawn, and names shorten only when space runs out', () => {
	const large = render({}, 950, 650).log;
	for (const sign of signs) {
		assert.equal(texts(large).filter(([, t]) => plain(t) === sign).length, 1);
	}
	for (const name of ['Taurus', 'Leo', 'Virgo', 'Sagittarius', 'Pisces', 'Sco']) {
		assert.ok(ringText(large).includes(name), name);
	}
	const small = ringText(render({}, 230, 230).log);
	assert.ok(small.includes('Sgr') && small.includes('Sco'));
	assert.ok(!small.includes('Sagittarius'));
});

test('the selected region is rose, and a region outside the thirteen is not', () => {
	assert.ok(styles(render({ selected: 3 }).log).some((s) => s.includes(ROSE)));
	const planets = spread.map((p, i) => (i === 3 ? { ...p, region: 'Cet' } : p));
	const { log } = render({ planets, selected: 3 });
	assert.ok(!styles(log).some((s) => s.includes(ROSE)));
	assert.ok(log.some(([key, dash]) => key === 'setLineDash' && dash.length > 0));
});

test('Saturn has a back and a front ring', () => {
	const count = (planets) => render({ planets }).log.filter(([key]) => key === 'ellipse').length;
	assert.equal(count(spread) - count(spread.filter((p) => p.glyph !== '♄')), 2);
});

test('theme, hover, roll and selection each change the drawing', () => {
	const base = JSON.stringify(render().log);
	for (const change of [{ dark: false }, { hover: 4 }, { hover: 15 }, { roll: 12 }, { selected: 7 }]) {
		assert.notEqual(JSON.stringify(render(change).log), base, JSON.stringify(change));
	}
});

test('rendering is deterministic, finite and leaves its input alone', () => {
	const input = structuredClone({ arcs, planets: spread, signs, stars });
	const before = JSON.stringify(input);
	const first = render(input).log;
	assert.deepEqual(render(input).log, first);
	assert.equal(JSON.stringify(input), before);
	for (const [key, ...args] of first) {
		for (const value of args.flat()) {
			if (typeof value === 'number') assert.ok(Number.isFinite(value), String(key));
		}
	}
});

test('an unsized canvas and empty data are safe', () => {
	assert.equal(zodiac50(fakeCanvas(0, 0), {})(0, 0), -1);
	assert.equal(zodiac50(fakeCanvas(), {})(300, 210), -1);
});

// prism44.test.mjs
// Written without running: this session had no shell. Run with: node --test prism44.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { prism44, layout44, separate44, spectrumX44 } from './prism44.mjs';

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
const NAMES = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto'];
const MAGS = [-26.7, -12, 0.2, -4.1, 1, -2.2, 0.7, 5.7, 7.8, 14.4];
const SPREAD = [280, 15, 268, 301, 77, 131, 12, 59, 2, 304];
const CASES = {
	spread: SPREAD,
	conjunct: Array(10).fill(123),
	wrap: [359, 1, 0, 358, 2, 357, 3, 356, 4, 0],
	clumps: [0, 0, 0, 0, 60, 120, 180, 240, 240, 240]
};
const SIZES = [
	[230, 230],
	[900, 600]
];
const TILTS = [15, 55, 80];

const bodies = (lons = SPREAD) =>
	lons.map((lon, i) => ({
		lon,
		name: NAMES[i],
		glyph: String.fromCodePoint(0x2609 + i),
		color: '#d9a94e',
		mag: MAGS[i],
		lit: i / 9
	}));

const options = (extra = {}) => ({
	roll: 0,
	tilt: 55,
	dark: true,
	selected: 3,
	hover: -1,
	planets: bodies(),
	signs: SIGNS,
	expanded: false,
	...extra
});

// Strict fake: unknown methods, non-finite numbers and invalid radii all throw.
function fakeCanvas(W, H) {
	const log = [];
	const ctx = {};
	let depth = 0;
	let alpha = 1;
	const arity = {
		setTransform: 6,
		clearRect: 4,
		fillRect: 4,
		strokeRect: 4,
		beginPath: 0,
		closePath: 0,
		moveTo: 2,
		lineTo: 2,
		quadraticCurveTo: 4,
		arc: 5,
		ellipse: 7,
		fill: 0,
		stroke: 0,
		translate: 2,
		rotate: 1
	};
	const finite = (name, args) => {
		for (const v of args) assert.ok(Number.isFinite(v), `${name} received ${v}`);
	};
	for (const [name, count] of Object.entries(arity)) {
		ctx[name] = (...args) => {
			assert.equal(args.length, count, `${name} argument count`);
			finite(name, args);
			if (name === 'arc') assert.ok(args[2] >= 0, 'negative arc radius');
			if (name === 'ellipse') assert.ok(args[2] >= 0 && args[3] >= 0, 'negative ellipse radius');
			log.push([name, ...args]);
		};
	}
	for (const name of ['fillText', 'strokeText']) {
		ctx[name] = (text, x, y) => {
			assert.equal(typeof text, 'string');
			finite(name, [x, y]);
			log.push([name, text, x, y]);
		};
	}
	const gradient =
		(name, count) =>
		(...args) => {
			assert.equal(args.length, count);
			finite(name, args);
			if (count === 6) assert.ok(args[2] >= 0 && args[5] >= 0, 'negative gradient radius');
			log.push([name, ...args]);
			return {
				addColorStop(offset, color) {
					assert.ok(offset >= 0 && offset <= 1, `gradient offset ${offset}`);
					assert.doesNotMatch(color, /NaN|undefined/);
					log.push(['stop', offset, color]);
				}
			};
		};
	ctx.createLinearGradient = gradient('linear', 4);
	ctx.createRadialGradient = gradient('radial', 6);
	ctx.measureText = (text) => ({ width: text.length * 6 });
	ctx.save = () => {
		depth++;
	};
	ctx.restore = () => {
		depth--;
		assert.ok(depth >= 0, 'unbalanced restore');
	};
	Object.defineProperty(ctx, 'globalAlpha', {
		get: () => alpha,
		set(v) {
			assert.ok(v >= 0 && v <= 1, `alpha ${v}`);
			alpha = v;
			log.push(['alpha', v]);
		}
	});
	return { clientWidth: W, clientHeight: H, width: 0, height: 0, log, depth: () => depth, getContext: () => ctx };
}

function render(W, H, extra) {
	const canvas = fakeCanvas(W, H);
	const hit = prism44(canvas, options(extra));
	assert.equal(canvas.depth(), 0, 'save and restore are balanced');
	return { canvas, hit, log: canvas.log, texts: canvas.log.filter(([n]) => n === 'fillText').map(([, t]) => t) };
}

test('separation keeps the minimum gap around the whole circle', () => {
	for (const [name, lons] of Object.entries(CASES)) {
		for (const gap of [12, 34]) {
			const sorted = separate44(lons, gap).sort((a, b) => a - b);
			sorted.forEach((a, i) => {
				const next = i === 9 ? sorted[0] + 360 : sorted[i + 1];
				assert.ok(next - a >= gap - 0.01, `${name}: ${next - a} < ${gap}`);
			});
		}
	}
});

test('separation leaves well spaced planets at their true longitude', () => {
	const lons = Array.from({ length: 10 }, (_, i) => i * 36 + 3);
	assert.deepEqual(separate44(lons, 20), lons);
});

test('badges do not overlap and every planet is reachable', () => {
	for (const [W, H] of SIZES)
		for (const tilt of TILTS)
			for (const [name, lons] of Object.entries(CASES)) {
				const where = `${name} ${W}px tilt ${tilt}`;
				const planets = bodies(lons);
				const { badges } = layout44(W, H, { roll: 37, tilt, planets });
				for (const a of badges) {
					assert.ok(
						a.x - a.r >= 0 && a.x + a.r <= W && a.y - a.r >= 0 && a.y + a.r <= H,
						`${where}: inside canvas`
					);
					for (const b of badges.slice(a.i + 1)) {
						assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= 2 * a.r, `${where}: ${a.i} overlaps ${b.i}`);
					}
				}
				const { hit } = render(W, H, { roll: 37, tilt, planets });
				for (const b of badges) assert.equal(hit(b.x, b.y), b.i, where);
				const seen = new Set();
				for (let y = 0; y <= H; y += 4) for (let x = 0; x <= W; x += 4) seen.add(hit(x, y));
				for (let i = 0; i < 10; i++) assert.ok(seen.has(i), `${where}: planet ${i}`);
				for (const [x, y] of [
					[0, 0],
					[W, 0],
					[0, H],
					[W, H]
				])
					assert.equal(hit(x, y), -1, where);
			}
});

test('leaders end at the true longitude on the ring', () => {
	const planets = bodies(CASES.conjunct.map((_, i) => (i < 5 ? 0 : 90)));
	const L = layout44(600, 600, { roll: 0, tilt: 55, planets });
	const k = L.R * 0.87;
	assert.ok(Math.abs(L.badges[0].pin.x - (L.cx - k)) < 1e-6, 'Aries 0° is at the left');
	assert.ok(Math.abs(L.badges[0].pin.y - L.cy) < 1e-6);
	assert.ok(Math.abs(L.badges[5].pin.x - L.cx) < 1e-6, 'Cancer 0° is at the bottom');
	assert.ok(Math.abs(L.badges[5].pin.y - (L.cy + k * L.s)) < 1e-6);
});

test('roll wraps, and tilt has a default and limits', () => {
	const log = (extra) => render(400, 400, extra).log;
	assert.deepEqual(log({ roll: 10 }), log({ roll: 370 }));
	assert.deepEqual(log({ tilt: undefined }), log({ tilt: 55 }));
	assert.deepEqual(log({ tilt: 5 }), log({ tilt: 15 }));
	assert.deepEqual(log({ tilt: 90 }), log({ tilt: 80 }));
	assert.notDeepEqual(log({ roll: 10 }), log({ roll: 40 }));
});

test('rendering is deterministic and never uses Math.random', () => {
	const random = Math.random;
	Math.random = () => {
		throw new Error('random used');
	};
	try {
		for (const expanded of [false, true]) {
			assert.deepEqual(render(500, 400, { expanded }).log, render(500, 400, { expanded }).log);
		}
	} finally {
		Math.random = random;
	}
});

test('both themes and views render across the supported widths', () => {
	for (const W of [230, 320, 600, 900])
		for (const dark of [true, false])
			for (const expanded of [true, false]) {
				assert.ok(render(W, Math.round(W * 0.8), { dark, expanded, hover: 7 }).log.length > 100);
			}
});

test('missing magnitude and phase still give a visible, hittable planet', () => {
	const planets = bodies();
	planets[9] = { ...planets[9], mag: undefined, lit: NaN };
	const { hit } = render(320, 320, { planets, selected: 9 });
	const b = layout44(320, 320, { roll: 0, tilt: 55, planets }).badges[9];
	assert.equal(hit(b.x, b.y), 9);
});

test('the backing store follows the device pixel ratio', () => {
	const before = Object.getOwnPropertyDescriptor(globalThis, 'devicePixelRatio');
	Object.defineProperty(globalThis, 'devicePixelRatio', { value: 2, configurable: true, writable: true });
	try {
		const { canvas, log } = render(300, 240);
		assert.deepEqual([canvas.width, canvas.height], [600, 480]);
		assert.deepEqual(
			log.find(([n]) => n === 'setTransform'),
			['setTransform', 2, 0, 0, 2, 0, 0]
		);
	} finally {
		if (before) Object.defineProperty(globalThis, 'devicePixelRatio', before);
		else delete globalThis.devicePixelRatio;
	}
});

test('the caption follows hover, then selection', () => {
	assert.ok(render(600, 500).texts.some((t) => t.startsWith('Venus  1°00′ Aquarius')));
	assert.ok(render(600, 500, { hover: 0 }).texts.some((t) => t.startsWith('Sun  10°00′ Capricorn')));
});

test('the wavelength scale is linear from 380 to 750 nm', () => {
	assert.equal(spectrumX44(380, 20, 390), 20);
	assert.equal(spectrumX44(565, 20, 390), 205);
	assert.equal(spectrumX44(750, 20, 390), 390);
});

test('expanded view shows the selected planet and only the supplied lines in range', () => {
	const lines = [
		{ nm: 656.3, label: 'H-alpha' },
		{ nm: 486.1, label: 'H-beta' },
		{ nm: 900, label: 'outside' }
	];
	const { texts, log, hit } = render(700, 500, { expanded: true, lines });
	for (const text of ['Venus', 'H-alpha', 'H-beta', '380', '750 nm']) assert.ok(texts.includes(text), text);
	assert.ok(!texts.includes('outside'));
	const cores = log.filter(([n, , , w]) => n === 'fillRect' && w === 1.4);
	assert.equal(cores.length, 2);
	assert.ok(Math.abs(cores[1][1] + 0.7 - spectrumX44(656.3, 35, 665)) < 1e-6);
	assert.equal(hit(350, 250), -1);
});

test('expanded view invents no lines, and keeps gaps when labels collide', () => {
	const cores = (lines) =>
		render(230, 230, { expanded: true, lines }).log.filter(([n, , , w]) => n === 'fillRect' && w === 1.4).length;
	assert.equal(cores(undefined), 0);
	assert.equal(cores([589, 589.3, 589.6].map((nm) => ({ nm, label: 'Sodium D' }))), 3);
});

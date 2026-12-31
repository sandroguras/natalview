// helix47.test.mjs
// Run with: node --test helix47.test.mjs
// Written without a runtime: neither these tests nor the visual result has been checked yet.
import test from 'node:test';
import assert from 'node:assert/strict';
import { geometry47, helix47 } from './helix47.mjs';

const AT = 2461400.5;
const SUN = 279.4;
const YEAR = 365.2422;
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
const mod = (v, n) => ((v % n) + n) % n;

// Synthetic lunations with an uneven solar speed.
function lunations(years) {
	const list = [],
		half = (years * YEAR) / 2;
	for (let n = -70; n <= 70; n++) {
		const days = 4.2 + n * 14.765294;
		if (Math.abs(days) > half) continue;
		const lon = mod(SUN + (days * 360) / YEAR + 1.9 * Math.sin((days / YEAR) * Math.PI * 2), 360);
		list.push({ jd: AT + days, lon, full: mod(n, 2) === 1 });
	}
	return list;
}

const setup = (extra = {}) => {
	const years = extra.years ?? 3;
	return {
		dark: true,
		events: lunations(years),
		at: AT,
		sun: SUN,
		roll: 0,
		tilt: 40,
		selected: -1,
		hover: -1,
		signs: SIGNS,
		years,
		...extra
	};
};
const geometry = (options, width = 900, height = 420) => geometry47({ ...options, width, height });

function fakeCanvas(width = 900, height = 420) {
	const log = [],
		state = {};
	const ctx = new Proxy(state, {
		get(target, key) {
			if (key in target) return target[key];
			return (...args) => {
				log.push([String(key), ...args]);
				if (key === 'measureText') return { width: String(args[0]).length * 6 };
				if (String(key).startsWith('create')) {
					return { addColorStop: (...stop) => log.push(['addColorStop', ...stop]) };
				}
				return undefined;
			};
		},
		set(target, key, value) {
			target[key] = value;
			log.push(['set', String(key), typeof value === 'object' ? 'gradient' : value]);
			return true;
		}
	});
	return { clientWidth: width, clientHeight: height, width: 300, height: 150, log, getContext: () => ctx };
}

test('the longitude curve meets every event and the current Sun', () => {
	const o = setup(),
		g = geometry(o);
	assert.ok(Math.abs(g.lonAt(AT) - SUN) < 1e-9);
	for (const e of o.events) {
		assert.ok(Math.abs(mod(g.lonAt(e.jd) - e.lon + 180, 360) - 180) < 1e-7);
	}
});

test('the strands make one forward turn per year', () => {
	const g = geometry(setup());
	assert.ok(Math.abs(g.lonAt(AT + YEAR) - g.lonAt(AT) - 360) < 1);
	for (let d = -540; d < 540; d += 5) assert.ok(g.lonAt(AT + d + 5) > g.lonAt(AT + d));
});

test('each rung crosses the time axis between opposite strands', () => {
	const g = geometry(setup({ roll: 37 }));
	for (const { a, b, x } of g.rungs) {
		const c = g.place(x, 0, 0),
			dx = b.x - a.x,
			dy = b.y - a.y;
		const cross = (dx * (c.y - a.y) - dy * (c.x - a.x)) / Math.hypot(dx, dy);
		assert.ok(Math.abs(cross) < 1e-6);
		assert.ok(Math.abs((a.z + b.z) / 2 - c.z) < 1e-9);
	}
});

test('new Moons sit on the Sun strand and full Moons opposite', () => {
	const events = [
		{ jd: AT - 20, lon: 10, full: false },
		{ jd: AT - 5, lon: 25, full: true }
	];
	const { rungs } = geometry(setup({ events, sun: 30 }));
	assert.equal(rungs[0].moon, rungs[0].a);
	assert.equal(rungs[1].moon, rungs[1].b);
	assert.deepEqual(
		rungs.map((r) => r.sign),
		[0, 6]
	);
});

test('the future recedes to the right and upward', () => {
	for (const tilt of [15, 40, 80]) {
		const g = geometry(setup({ tilt }));
		const past = g.place(-g.length, 0, 0),
			future = g.place(g.length, 0, 0);
		assert.ok(future.x > past.x && future.y < past.y);
		assert.ok(future.z > past.z && future.p < past.p);
	}
});

test('the helix and hoop fit every supported size', () => {
	for (const [w, h] of [
		[230, 260],
		[320, 300],
		[600, 360],
		[900, 420]
	]) {
		for (const years of [1, 3, 5]) {
			for (const tilt of [15, 40, 80]) {
				const g = geometry(setup({ years, tilt, roll: 73 }), w, h);
				const points = g.rungs.flatMap((r) => [r.a, r.b]);
				for (let deg = 0; deg < 360; deg += 10) points.push(g.place(0, deg, 1.54));
				for (const q of points) {
					assert.ok(q.x >= 0 && q.x <= w && q.y >= 0 && q.y <= h, `${w}x${h} ${years}y tilt ${tilt}`);
				}
			}
		}
	}
});

test('roll turns the zodiac by the same angle as longitude', () => {
	const a = geometry(setup({ roll: 30 })).place(0, 10);
	const b = geometry(setup({ roll: 0 })).place(0, 40);
	assert.ok(Math.hypot(a.x - b.x, a.y - b.y) < 1e-6);
});

test('every Moon endpoint returns its own event', () => {
	for (const [w, h, years] of [
		[900, 420, 1],
		[900, 420, 5],
		[230, 260, 3]
	]) {
		const o = setup({ years }),
			hit = helix47(fakeCanvas(w, h), o);
		geometry(o, w, h).rungs.forEach((r, i) => assert.equal(hit(r.moon.x, r.moon.y), i));
	}
});

test('a filament is clickable and empty space is not', () => {
	const o = setup({ events: [{ jd: AT - 60, lon: 220, full: true }] });
	const hit = helix47(fakeCanvas(), o),
		{ a, b } = geometry(o).rungs[0];
	assert.equal(hit((a.x + b.x) / 2, (a.y + b.y) / 2), 0);
	assert.equal(hit(-80, -80), -1);
	assert.equal(hit(NaN, 10), -1);
});

test('the backing store follows the device pixel ratio', () => {
	const before = Object.getOwnPropertyDescriptor(globalThis, 'devicePixelRatio');
	Object.defineProperty(globalThis, 'devicePixelRatio', { value: 2, configurable: true });
	try {
		const canvas = fakeCanvas(320, 300);
		helix47(canvas, setup());
		assert.deepEqual([canvas.width, canvas.height], [640, 600]);
		assert.deepEqual(
			canvas.log.find(([name]) => name === 'setTransform'),
			['setTransform', 2, 0, 0, 2, 0, 0]
		);
	} finally {
		if (before) Object.defineProperty(globalThis, 'devicePixelRatio', before);
		else delete globalThis.devicePixelRatio;
	}
});

test('drawing uses finite numbers, valid radii and balanced state', () => {
	for (const dark of [true, false]) {
		const canvas = fakeCanvas(230, 260);
		helix47(canvas, setup({ dark, years: 5, tilt: 80, selected: 4, hover: 9 }));
		for (const [name, ...args] of canvas.log) {
			for (const v of args) if (typeof v === 'number') assert.ok(Number.isFinite(v), name);
			if (name === 'arc') assert.ok(args[2] >= 0);
			assert.ok(!args.some((v) => typeof v === 'string' && v.includes('NaN')), name);
		}
		const total = (name) => canvas.log.filter((c) => c[0] === name).length;
		assert.equal(total('save'), total('restore'));
	}
});

test('rendering is deterministic and responds to theme and selection', () => {
	const render = (extra) => {
		const canvas = fakeCanvas();
		helix47(canvas, setup(extra));
		return JSON.stringify(canvas.log);
	};
	const plain = render();
	assert.equal(render(), plain);
	assert.notEqual(render({ dark: false }), plain);
	assert.notEqual(render({ selected: 3 }), plain);
	assert.notEqual(render({ hover: 3 }), render({ selected: 3 }));
});

test('the current sign is labelled', () => {
	const canvas = fakeCanvas();
	helix47(canvas, setup());
	const labels = canvas.log.filter(([name]) => name === 'fillText').map((c) => c[1]);
	assert.ok(labels[0].startsWith('Cap'));
});

test('empty events and hidden canvases are safe', () => {
	assert.equal(helix47(fakeCanvas(), setup({ events: [] }))(450, 210), -1);
	const hidden = fakeCanvas(0, 0);
	assert.equal(helix47(hidden, setup())(0, 0), -1);
	assert.equal(hidden.log.length, 0);
});

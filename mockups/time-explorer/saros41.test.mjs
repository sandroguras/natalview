// saros41.test.mjs: 45 tests, run with `node --test saros41.test.mjs`.
// Written without running: neither the tests nor the look in a real browser has been checked yet.
import test from 'node:test';
import assert from 'node:assert/strict';
import { saros41 } from './saros41.mjs';

const SOLAR = { slot: 100, lunar: false, kind: 'Total' };
const LUNAR = { slot: 100, lunar: true, kind: 'Total' };

function stage(w = 400, h = 400) {
	const calls = [];
	const ctx = new Proxy(
		{},
		{
			get(state, key) {
				if (key in state) return state[key];
				return (...args) => {
					calls.push([key, ...args]);
					if (!String(key).startsWith('create')) return undefined;
					return { addColorStop: (at, color) => calls.push(['stop', at, color]) };
				};
			},
			set(state, key, value) {
				calls.push([`set:${String(key)}`, value]);
				state[key] = value;
				return true;
			}
		}
	);
	return { canvas: { clientWidth: w, clientHeight: h, width: 0, height: 0, getContext: () => ctx }, calls };
}
function render(options, w, h) {
	const { canvas, calls } = stage(w, h);
	return { hit: saros41(canvas, options), canvas, calls, drawing: JSON.stringify(calls) };
}
// Finds a dot through the public hit function: the centre of the area that answers with its index.
function locate(options, index = 0, w = 400, h = 400) {
	const { hit } = render(options, w, h);
	let n = 0,
		sx = 0,
		sy = 0;
	for (let y = 0; y < h; y++) {
		for (let x = 0; x < w; x++)
			if (hit(x, y) === index) {
				n++;
				sx += x;
				sy += y;
			}
	}
	assert.ok(n > 0, `event ${index} can be hit`);
	return [sx / n, sy / n];
}
const apart = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const middle = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
const near = (a, b, tolerance = 1) => assert.ok(apart(a, b) <= tolerance, `${a} is near ${b}`);
function assertDrawable(calls) {
	for (const [name, ...args] of calls) {
		for (const arg of args)
			if (typeof arg === 'number') assert.ok(Number.isFinite(arg), `${String(name)} is finite`);
		if (name === 'arc') assert.ok(args[2] >= 0);
		if (name === 'ellipse') assert.ok(args[2] >= 0 && args[3] >= 0);
	}
}

// 1-6
for (const [w, h] of [
	[230, 230],
	[320, 480],
	[390, 390],
	[600, 420],
	[900, 900],
	[900, 230]
]) {
	test(`fits ${w}x${h}: finite drawing and every event reachable`, () => {
		const events = [5, 35, 65, 95, 125, 155, 185, 215].map((slot, i) => ({
			slot,
			lunar: i % 2 === 0,
			kind: 'Total'
		}));
		const { hit, calls } = render({ events, phase: 80.5, selected: 1, hover: 2 }, w, h);
		assertDrawable(calls);
		const found = new Set();
		for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) found.add(hit(x, y));
		found.delete(-1);
		assert.deepEqual([...found].sort(), [0, 1, 2, 3, 4, 5, 6, 7]);
	});
}

// 7-10
for (const dpr of [1, 2, 3, undefined]) {
	test(`backing store follows devicePixelRatio ${dpr}`, () => {
		const before = Object.getOwnPropertyDescriptor(globalThis, 'devicePixelRatio');
		Object.defineProperty(globalThis, 'devicePixelRatio', { value: dpr, configurable: true, writable: true });
		try {
			const { canvas, calls } = render({}, 320, 240);
			const scale = dpr ?? 1;
			assert.deepEqual([canvas.width, canvas.height], [320 * scale, 240 * scale]);
			assert.deepEqual(
				calls.find(([name]) => name === 'setTransform'),
				['setTransform', scale, 0, 0, scale, 0, 0]
			);
		} finally {
			if (before) Object.defineProperty(globalThis, 'devicePixelRatio', before);
			else delete globalThis.devicePixelRatio;
		}
	});
}
test('an unchanged backing store is not reallocated', () => {
	const { canvas } = stage();
	let value = 0,
		writes = 0;
	Object.defineProperty(canvas, 'width', {
		get: () => value,
		set: (next) => {
			value = next;
			writes++;
		}
	});
	saros41(canvas, {});
	saros41(canvas, { phase: 9 });
	assert.equal(writes, 1);
});

// 12-14
for (const kind of ['Partial', 'Annular', 'Penumbral']) {
	test(`${kind} looks different from Total`, () => {
		assert.notEqual(render({ events: [{ ...SOLAR, kind }] }).drawing, render({ events: [SOLAR] }).drawing);
	});
}
// 15-16
for (const [dark, gold, pink] of [
	[true, '#ffc94d', '#ff7fa8'],
	[false, '#c98207', '#cf3f72']
]) {
	test(`solar is gold and lunar is pink in the ${dark ? 'dark' : 'light'} theme`, () => {
		const solar = render({ dark, events: [SOLAR] }).drawing;
		const lunar = render({ dark, events: [LUNAR] }).drawing;
		assert.ok(solar.includes(gold) && !solar.includes(pink));
		assert.ok(lunar.includes(pink) && !lunar.includes(gold));
	});
}
test('dark uses navy and light uses ivory', () => {
	assert.ok(render({ dark: true }).drawing.includes('#070b18'));
	assert.ok(render({ dark: false }).drawing.includes('#fffaf0'));
});

// 18-22
test('no events means no hit', () => assert.equal(render({ events: [] }).hit(200, 160), -1));
test('all options are optional', () => {
	const { canvas, calls } = stage();
	assert.equal(saros41(canvas)(200, 200), -1);
	assertDrawable(calls);
});
test('a point far from every dot misses', () => assert.equal(render({ events: [SOLAR] }).hit(2, 2), -1));
test('non-finite coordinates miss', () => {
	const { hit } = render({ events: [SOLAR] });
	assert.equal(hit(NaN, 10), -1);
	assert.equal(hit(10, Infinity), -1);
});
test('the nearest of two events in one cell wins', () => {
	const a = locate({ events: [SOLAR] });
	const b = locate({ events: [LUNAR] });
	const { hit } = render({ events: [SOLAR, LUNAR] });
	const between = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
	assert.equal(hit(...between(0.3)), 0);
	assert.equal(hit(...between(0.7)), 1);
});

// 23-27
for (const slot of [-1, 223, 1.5, '3']) {
	test(`slot ${JSON.stringify(slot)} is ignored`, () => {
		const { hit, calls } = render({ events: [{ ...SOLAR, slot }], selected: 0 });
		assertDrawable(calls);
		for (let y = 0; y < 400; y += 4) for (let x = 0; x < 400; x += 4) assert.equal(hit(x, y), -1);
	});
}
test('skipped events keep the original indices', () => {
	const at = locate({ events: [SOLAR] });
	assert.equal(render({ events: [null, { ...SOLAR, slot: 999 }, SOLAR] }).hit(...at), 2);
});

// 28-33
const centre = (options) => middle(locate(options), locate({ ...options, roll: 180 }));
test('a half turn of roll mirrors a dot through the horizontal centre', () => {
	assert.ok(Math.abs(centre({ events: [SOLAR] })[0] - 200) < 1);
});
test('a full turn of roll changes nothing', () => {
	near(locate({ events: [SOLAR] }), locate({ events: [SOLAR], roll: 360 }), 0.5);
});
test('month 0 starts just clockwise of the top', () => {
	const options = { events: [{ ...SOLAR, slot: 0 }] };
	const at = locate(options);
	const mid = centre(options);
	assert.ok(at[1] < mid[1] - 10);
	assert.ok(at[0] > mid[0] && at[0] - mid[0] < 10);
});
test('solar lies outside lunar in the same cell', () => {
	const mid = centre({ events: [SOLAR] });
	assert.ok(apart(locate({ events: [SOLAR] }), mid) > apart(locate({ events: [LUNAR] }), mid) + 3);
});
test('the spiral moves outward by an even step on each of its four turns', () => {
	const mid = centre({ events: [SOLAR] });
	const r = [0, 56, 112, 168].map((slot) => apart(locate({ events: [{ ...SOLAR, slot }] }), mid));
	const steps = [r[1] - r[0], r[2] - r[1], r[3] - r[2]];
	assert.ok(steps.every((step) => step > 10));
	assert.ok(Math.max(...steps) - Math.min(...steps) < 2);
});
test('vertical size follows the sine of the elevation', () => {
	const span = (tilt) => {
		const options = { events: [{ ...SOLAR, slot: 222 }], tilt };
		return Math.abs(locate(options)[1] - locate({ ...options, roll: 180 })[1]);
	};
	const expected = Math.sin(Math.PI / 6) / Math.sin((80 * Math.PI) / 180);
	assert.ok(Math.abs(span(30) / span(80) - expected) < 0.02);
});

// 34-36
for (const [name, given, same] of [
	['below 15 is clamped', 0, 15],
	['above 80 is clamped', 90, 80],
	['defaults to 65', undefined, 65]
]) {
	test(`tilt ${name}`, () => {
		assert.equal(render({ events: [SOLAR], tilt: given }).drawing, render({ events: [SOLAR], tilt: same }).drawing);
	});
}

// 37-39
test('phase moves the mechanism but not the dots', () => {
	assert.notEqual(render({ phase: 10 }).drawing, render({ phase: 10.25 }).drawing);
	near(locate({ events: [SOLAR], phase: 10 }), locate({ events: [SOLAR], phase: 150 }), 0.01);
});
test('phase wraps at 223 in both directions', () => {
	assert.equal(render({ phase: 223 }).drawing, render({ phase: 0 }).drawing);
	assert.equal(render({ phase: -1 }).drawing, render({ phase: 222 }).drawing);
});
test('the hub shows the current month counted from 1', () => {
	assert.ok(render({ phase: 12.4 }).calls.some(([name, label]) => name === 'fillText' && label === '13'));
});

// 40-42
test('selection adds a highlight', () => {
	assert.ok(render({ events: [SOLAR], selected: 0 }).calls.length > render({ events: [SOLAR] }).calls.length);
});
test('hover adds a lighter highlight than selection', () => {
	const count = (options) => render({ events: [SOLAR], ...options }).calls.length;
	assert.ok(count({ hover: 0 }) > count({}));
	assert.ok(count({ hover: 0 }) < count({ selected: 0 }));
});
test('selection does not move the hit area', () => {
	near(locate({ events: [SOLAR] }), locate({ events: [SOLAR], selected: 0, hover: 0 }), 0.01);
});

// 43-45
test('gears are drawn with 223, 53, 38 and 27 teeth', () => {
	const lengths = new Set();
	let points = 0;
	for (const [name] of render({}).calls) {
		if (name === 'beginPath') points = 0;
		if (name === 'moveTo' || name === 'lineTo') points++;
		if (name === 'closePath') lengths.add(points);
	}
	for (const teeth of [223, 53, 38, 27]) assert.ok(lengths.has(teeth * 4), `${teeth} teeth`);
});
test('canvas state is saved and restored in pairs', () => {
	const { calls } = render({ events: [SOLAR, LUNAR], selected: 0, hover: 1 }, 900, 900);
	const count = (wanted) => calls.filter(([name]) => name === wanted).length;
	assert.ok(count('save') > 0);
	assert.equal(count('save'), count('restore'));
});
test('a canvas without a 2D context returns a safe hit function', () => {
	const hit = saros41({ clientWidth: 300, clientHeight: 300, getContext: () => null }, { events: [SOLAR] });
	assert.equal(hit(150, 150), -1);
});

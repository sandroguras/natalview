// rain61.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { rain61, scene61 } from './rain61.mjs';

const events = [
	{ name: 'Synthetic A', age: 25, hour: 4, lookback: 1.3 },
	{ name: 'Synthetic B', age: 27.5, hour: 12, lookback: 4 },
	{ name: 'Synthetic C', age: 31, hour: 20, lookback: 8 }
];
const defaults = {
	roll: 8,
	tilt: 33,
	dark: true,
	events,
	selected: -1,
	hover: -1,
	age: 34,
	phase: null,
	focus: false,
	birthHour: 9.5
};

function fakeCanvas(w = 640, h = 420) {
	const calls = [];
	const texts = [];
	const gradient = () => ({
		addColorStop(at, color) {
			assert.ok(at >= 0 && at <= 1, `gradient stop ${at}`);
			assert.doesNotMatch(color, /NaN|undefined|Infinity/);
		}
	});
	const state = {
		measureText: (text) => ({ width: String(text).length * 6 }),
		fillText: (text, x, y) => {
			assert.ok(Number.isFinite(x) && Number.isFinite(y));
			texts.push(text);
			calls.push(['fillText', text, x, y]);
		}
	};
	const ctx = new Proxy(state, {
		get(target, key) {
			if (key in target) return target[key];
			return (...args) => {
				for (const arg of args) {
					if (typeof arg === 'number') assert.ok(Number.isFinite(arg), `${String(key)}(${args})`);
				}
				if (key === 'arc') assert.ok(args[2] >= 0);
				if (key === 'createRadialGradient') assert.ok(args[2] >= 0 && args[5] >= 0);
				calls.push([key, ...args]);
				return key === 'createLinearGradient' || key === 'createRadialGradient' ? gradient() : undefined;
			};
		},
		set(target, key, value) {
			if (typeof value === 'number') assert.ok(Number.isFinite(value), String(key));
			if (typeof value === 'string') assert.doesNotMatch(value, /NaN|undefined|Infinity/);
			target[key] = value;
			return true;
		}
	});
	return { clientWidth: w, clientHeight: h, width: 0, height: 0, getContext: () => ctx, calls, texts };
}

test('projection stays finite and inside the canvas at every view', () => {
	for (const [w, h] of [
		[220, 320],
		[390, 420],
		[950, 560]
	]) {
		for (const tilt of [12, 33, 74]) {
			for (let roll = -180; roll <= 180; roll += 30) {
				const scene = scene61(w, h, { ...defaults, roll, tilt });
				for (const { top, foot } of scene.stars) {
					for (const p of [top, foot]) {
						assert.ok([p.x, p.y, p.s, p.d].every(Number.isFinite));
						assert.ok(p.d > 0);
						assert.ok(p.x >= 0 && p.x <= w && p.y >= 0 && p.y <= h, `${w}x${h} ${roll}/${tilt}`);
					}
				}
			}
		}
	}
});

test('depth, hours and lookback point the right way', () => {
	const { project, W } = scene61(640, 420, { ...defaults, roll: 0 });
	const front = project(0, 0, 0);
	const back = project(0, 0, 2.8);
	assert.ok(back.y < front.y);
	assert.ok(back.d > front.d);
	assert.ok(project(-W, 0, 0).x < project(W, 0, 0).x);
	assert.ok(project(0, 1, 0).y < front.y);
});

test('star height is proportional to lookback', () => {
	const { stars } = scene61(640, 420, defaults);
	const ratio = stars[0].y / events[0].lookback;
	for (const star of stars) assert.ok(Math.abs(star.y / star.event.lookback - ratio) < 1e-12);
});

test('hits work on stars, floor marks and trails', () => {
	for (const [w, h] of [
		[220, 320],
		[640, 420],
		[950, 560]
	]) {
		const hit = rain61(fakeCanvas(w, h), defaults);
		for (const { top, foot, index } of scene61(w, h, defaults).stars) {
			assert.equal(hit(top.x, top.y), index);
			assert.equal(hit(foot.x, foot.y), index);
			assert.equal(hit((top.x + foot.x) / 2, (top.y + foot.y) / 2), index);
		}
		assert.equal(hit(-100, -100), -1);
		assert.equal(hit(NaN, 10), -1);
	}
});

test('hits keep original indices when invalid events are skipped', () => {
	const mixed = [{ name: 'broken', age: NaN, hour: 2, lookback: 1 }, null, ...events];
	const options = { ...defaults, events: mixed };
	const { stars } = scene61(640, 420, options);
	const hit = rain61(fakeCanvas(), options);
	assert.deepEqual(
		stars.map((s) => s.index),
		[2, 3, 4]
	);
	for (const { top, index } of stars) assert.equal(hit(top.x, top.y), index);
});

test('phase reveals events by age and marks the newest', () => {
	const at = (phase) => scene61(640, 420, { ...defaults, phase });
	assert.equal(at(null).stars.length, 3);
	assert.equal(at(null).newest, -1);
	assert.equal(at(0).stars.length, 0);
	assert.deepEqual(
		at(28 / 34).stars.map((s) => s.index),
		[0, 1]
	);
	assert.equal(at(28 / 34).newest, 1);
	assert.equal(at(1).stars.length, 3);

	const hidden = at(null).stars[2];
	const hit = rain61(fakeCanvas(), { ...defaults, phase: 28 / 34 });
	assert.equal(hit(hidden.top.x, hidden.top.y), -1);
});

test('focus spreads events across the floor', () => {
	const full = scene61(640, 420, defaults);
	const focused = scene61(640, 420, { ...defaults, focus: true });
	const spread = ({ stars }) => stars[2].z - stars[0].z;
	assert.ok(spread(focused) > spread(full) * 2);
	assert.ok(focused.a0 > 0 && focused.a0 < 25);
	assert.ok(focused.a1 > 31 && focused.a1 <= 34);
});

test('selected and hovered names are drawn, unselected names are not', () => {
	const canvas = fakeCanvas();
	rain61(canvas, { ...defaults, selected: 0, hover: 2 });
	assert.ok(canvas.texts.includes('Synthetic A'));
	assert.ok(canvas.texts.includes('Synthetic C'));
	assert.ok(!canvas.texts.includes('Synthetic B'));
});

test('drawing is finite in both themes, all modes and edge cases', () => {
	const variants = [
		{},
		{ dark: false },
		{ phase: 0 },
		{ phase: 0.8 },
		{ phase: 1, focus: true },
		{ events: [] },
		{ events: [], focus: true, phase: 0.5 },
		{ events: [events[0]], focus: true },
		{ birthHour: null },
		{ age: 0 },
		{ roll: 135, tilt: 74, selected: 1 },
		{ roll: NaN, tilt: NaN }
	];
	for (const w of [220, 640, 950]) {
		for (const variant of variants) {
			const hit = rain61(fakeCanvas(w, 400), { ...defaults, ...variant });
			assert.equal(typeof hit, 'function');
			assert.equal(hit(-500, -500), -1);
		}
	}
});

test('rendering is deterministic', () => {
	const first = fakeCanvas();
	const second = fakeCanvas();
	rain61(first, { ...defaults, selected: 1 });
	rain61(second, { ...defaults, selected: 1 });
	assert.deepEqual(first.calls, second.calls);
});

test('backing store follows the device pixel ratio', () => {
	const previous = Object.getOwnPropertyDescriptor(globalThis, 'devicePixelRatio');
	Object.defineProperty(globalThis, 'devicePixelRatio', { value: 2, configurable: true, writable: true });
	try {
		const canvas = fakeCanvas(320, 240);
		rain61(canvas, defaults);
		assert.equal(canvas.width, 640);
		assert.equal(canvas.height, 480);
	} finally {
		if (previous) Object.defineProperty(globalThis, 'devicePixelRatio', previous);
		else delete globalThis.devicePixelRatio;
	}
});

test('an unlaid-out canvas is safe', () => {
	assert.equal(rain61(fakeCanvas(0, 0), defaults)(0, 0), -1);
});
test('missing redshift keeps a selectable floor mark without an invented travel time', () => {
	const options = { ...defaults, events: [{ ...events[0], lookback: null }], selected: 0 };
	const canvas = fakeCanvas(),
		hit = rain61(canvas, options);
	const [star] = scene61(640, 420, options).stars;
	assert.equal(star.y, 0);
	assert.equal(hit(star.foot.x, star.foot.y), 0);
	assert.ok(canvas.texts.some((t) => String(t).includes('No redshift')));
});

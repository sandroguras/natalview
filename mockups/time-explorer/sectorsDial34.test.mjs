// sectorsDial34.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { sectorsDial34 } from './sectorsDial34.mjs';

const GOLD = '#ffd36a';
const RED = 'rgba(214,58,66,0.5)';
const makePlanets = (phases) => phases.map((phase, i) => ({ glyph: `P${i}`, color: '#88aaff', phase }));
const spread = [null, 0.2, 1.4, 2.9, 3.1, 5.5, 6.8, 8.2, 9.9, 11.7];

function draw(options = {}, width = 400, height = width) {
	const calls = [];
	const ctx = new Proxy(
		{},
		{
			get: (state, key) =>
				key in state
					? state[key]
					: (...args) => {
							calls.push({ name: key, args, fill: state.fillStyle, stroke: state.strokeStyle });
						}
		}
	);
	const canvas = { clientWidth: width, clientHeight: height, width: 0, height: 0, getContext: () => ctx };
	const hit = sectorsDial34(canvas, {
		roll: 0,
		tilt: 30,
		dark: true,
		selected: -1,
		hover: -1,
		planets: makePlanets(spread),
		...options
	});
	const texts = calls
		.filter((call) => call.name === 'fillText')
		.map(({ args: [value, x, y] }) => ({ value: value.replace('\uFE0E', ''), x, y }));
	return {
		calls,
		canvas,
		hit,
		texts,
		at: (value) => texts.find((item) => item.value === value),
		badges: texts.filter((item) => item.value.startsWith('P')),
		badgeR: Math.max(0, ...calls.filter((call) => call.name === 'arc').map((call) => call.args[2]))
	};
}

test('roll 0 puts rise left, set right and sectors 1-6 above the horizon', () => {
	const { at } = draw();
	assert.ok(at('rise').x < 200 && at('set').x > 200);
	assert.ok(at('highest').y < 200);
	for (let n = 1; n <= 12; n++) {
		const number = at(String(n));
		assert.ok(number, `sector ${n} is drawn`);
		assert.equal(number.y < 200, n <= 6, `sector ${n} is on the correct side`);
	}
	assert.ok(at('1').x < at('3').x && at('3').x < at('4').x && at('4').x < at('6').x);
	assert.ok(at('7').x > at('12').x);
});

test('half a turn mirrors the dial', () => {
	const { at } = draw({ roll: 180 });
	assert.ok(at('rise').x > 200 && at('set').x < 200);
});

test('only two sectors use the red highlight', () => {
	const { calls } = draw();
	assert.equal(calls.filter((call) => call.name === 'fill' && call.fill === RED).length, 2);
});

test('hits return original indices and planets without a phase are skipped', () => {
	const { at, badges, hit } = draw();
	assert.equal(badges.length, 9);
	assert.equal(at('P0'), undefined);
	for (let i = 1; i < 10; i++) assert.equal(hit(at(`P${i}`).x, at(`P${i}`).y), i);
	assert.equal(hit(0, 0), -1);
	assert.equal(hit(200, 200), -1);
});

test('crowded badges stay apart and inside the canvas', () => {
	const crowds = [Array(10).fill(0), Array(10).fill(3), [0, 0, 0, 0, 0, 6, 6, 6, 6, 6], spread];
	for (const size of [240, 900])
		for (const tilt of [15, 80])
			for (const roll of [0, 90, 215]) {
				for (const phases of crowds) {
					const { badges, badgeR, hit } = draw({ roll, tilt, planets: makePlanets(phases) }, size);
					badges.forEach((a, i) => {
						assert.ok(Math.min(a.x, a.y) >= badgeR && Math.max(a.x, a.y) <= size - badgeR);
						assert.equal(hit(a.x, a.y), Number(a.value.slice(1)));
						for (const b of badges.slice(i + 1)) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= 2 * badgeR);
					});
				}
			}
});

test('the backing store follows DPR while hits stay in CSS pixels', () => {
	const before = Object.getOwnPropertyDescriptor(globalThis, 'devicePixelRatio');
	try {
		Object.defineProperty(globalThis, 'devicePixelRatio', { value: 2, configurable: true, writable: true });
		const { at, calls, canvas, hit } = draw({}, 500, 320);
		assert.deepEqual([canvas.width, canvas.height], [1000, 640]);
		assert.deepEqual(calls.find((call) => call.name === 'setTransform').args, [2, 0, 0, 2, 0, 0]);
		assert.equal(hit(at('P4').x, at('P4').y), 4);
	} finally {
		if (before) Object.defineProperty(globalThis, 'devicePixelRatio', before);
		else delete globalThis.devicePixelRatio;
	}
});

test('the gold ray needs a selected planet with a phase', () => {
	const usesGold = (selected) =>
		draw({ selected }).calls.some((call) => call.name === 'stroke' && call.stroke === GOLD);
	assert.equal(usesGold(4), true);
	assert.equal(usesGold(0), false);
	assert.equal(usesGold(-1), false);
});

test('themes use different colors and captions can be localized', () => {
	const colors = (dark) =>
		new Set(
			draw({ dark })
				.calls.filter((call) => call.name === 'fill')
				.map((call) => call.fill)
		);
	assert.notDeepEqual(colors(true), colors(false));
	const { at } = draw({ labels: { rise: 'lever', highest: 'sommet', set: 'coucher' } });
	assert.ok(at('lever') && at('sommet') && at('coucher'));
});

test('extreme views, empty data and hidden canvases are safe', () => {
	for (const roll of [-720, 90, 270])
		for (const tilt of [0, 15, 80, 120]) {
			for (const { args } of draw({ roll, tilt, selected: 3, hover: 5 }).calls) {
				for (const value of args) if (typeof value === 'number') assert.ok(Number.isFinite(value));
			}
		}
	const empty = draw({ planets: [] });
	assert.equal(empty.badges.length, 0);
	assert.equal(empty.hit(200, 20), -1);
	assert.equal(draw({}, 0).hit(0, 0), -1);
});

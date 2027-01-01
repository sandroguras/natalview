// election80.test.mjs
// Written without a runtime at hand, so not yet executed: run `node --test election80.test.mjs`.
import test from 'node:test';
import assert from 'node:assert/strict';
import { election80, matches80 } from './election80.mjs';

const J = 2460000;
const SECOND = 1 / 86400;
const mod = (x) => ((x % 360) + 360) % 360;

/** Bodies as id: [longitude(d), speed(d)], with d in days from J. */
const sky = (bodies) => (t, id) => {
	const [lon, speed] = bodies[id];
	return { lon: mod(lon(t - J)), speed: speed(t - J) };
};
const linear = (from, speed) => [(d) => from + speed * d, () => speed];
const wave = (speed, size, w) => [(d) => speed * d + size * Math.sin(w * d), (d) => speed + size * w * Math.cos(w * d)];
const search = (from, to, conditions, position, extra = {}) =>
	election80({ start: J + from, end: J + to, conditions, position, ...extra });

function near(found, expected, tolerance = SECOND) {
	assert.equal(found.length, expected.length, JSON.stringify(found));
	expected.forEach(([a, b], i) => {
		assert.ok(Math.abs(found[i].start - J - a) <= tolerance, `start ${i}: ${found[i].start - J}`);
		assert.ok(Math.abs(found[i].end - J - b) <= tolerance, `end ${i}: ${found[i].end - J}`);
	});
}

test('finds a sign across the 360 degree wrap', async () => {
	const position = sky({ 1: linear(350, 13) });
	near(await search(0, 10, [{ kind: 'sign', body: 1, sign: 0 }], position), [[10 / 13, 40 / 13]]);
});

test('clips to the range and returns nothing when nothing matches', async () => {
	const position = sky({ 0: linear(10, 1) });
	near(await search(0, 5, [{ kind: 'sign', body: 0, sign: 0 }], position), [[0, 5]]);
	near(await search(0, 5, [{ kind: 'sign', body: 0, sign: 7 }], position), []);
});

test('finds both sides of an aspect', async () => {
	const position = sky({ 0: linear(10, 1), 1: linear(340, 13) });
	const conditions = [{ kind: 'aspect', body: 1, other: 0, angle: 60, orb: 1 }];
	near(await search(0, 29, conditions, position), [
		[89 / 12, 91 / 12],
		[329 / 12, 331 / 12]
	]);
});

test('finds conjunctions and oppositions once per pass', async () => {
	const position = sky({ 0: linear(355, 1), 1: linear(325, 13) });
	const aspect = (angle) => [{ kind: 'aspect', body: 0, other: 1, angle, orb: 0.1 }];
	near(await search(0, 20, aspect(0), position), [[29.9 / 12, 30.1 / 12]]);
	near(await search(0, 20, aspect(180), position), [[209.9 / 12, 210.1 / 12]]);
});

test('separates waxing from waning', async () => {
	const position = sky({ 0: linear(200, 1), 1: linear(140, 13) });
	near(await search(0, 30, [{ kind: 'phase', waxing: true }], position), [[5, 20]]);
	near(await search(0, 30, [{ kind: 'phase', waxing: false }], position), [
		[0, 5],
		[20, 30]
	]);
});

test('finds retrograde periods', async () => {
	const position = sky({ 2: wave(0, 10, 0.2) });
	const edge = (k) => ((k + 0.5) * Math.PI) / 0.2;
	near(await search(0, 60, [{ kind: 'motion', body: 2, retro: true }], position), [
		[edge(0), edge(1)],
		[edge(2), edge(3)]
	]);
});

test('finds a brief retrograde between samples', async () => {
	// Speed 0.02 * x^2 - 2e-7 stays negative for |x| < sqrt(1e-5).
	const centre = 7.123;
	const position = sky({
		2: [(d) => 50 + (0.02 * (d - centre) ** 3) / 3 - 2e-7 * (d - centre), (d) => 0.02 * (d - centre) ** 2 - 2e-7]
	});
	const half = Math.sqrt(1e-5);
	near(
		await search(3, 11, [{ kind: 'motion', body: 2, retro: true }], position),
		[[centre - half, centre + half]],
		2 * SECOND
	);
});

test('finds a two second overlap', async () => {
	const gap = 2 * SECOND;
	const position = sky({ 0: linear(60 - gap, 1), 1: linear(60, 13) });
	const conditions = [
		{ kind: 'sign', body: 1, sign: 2 },
		{ kind: 'sign', body: 0, sign: 1 }
	];
	near(await search(-5, 5, conditions, position), [[0, gap]], 0.2 * SECOND);
});

test('resolves near tangencies at a station', async () => {
	const centre = 11.37;
	const at = (depth) =>
		sky({
			4: [(d) => 30 + depth - 0.005 * (d - centre) ** 2, (d) => -0.01 * (d - centre)]
		});
	const conditions = [{ kind: 'sign', body: 4, sign: 1 }];
	const half = Math.sqrt(1e-8 / 0.005);
	near(await search(0, 30, conditions, at(1e-8)), [[centre - half, centre + half]], 2 * SECOND);
	near(await search(0, 30, conditions, at(-1e-8)), []);
});

test('handles a year on an exact constant boundary', async () => {
	let calls = 0;
	const fixed = sky({ 0: linear(30, 0), 1: linear(40, 0), 4: linear(5, 0) });
	const position = (t, id) => {
		calls++;
		return fixed(t, id);
	};
	const whole = [[0, 366]];
	near(await search(0, 366, [{ kind: 'sign', body: 0, sign: 1 }], position), whole);
	near(await search(0, 366, [{ kind: 'sign', body: 0, sign: 0 }], position), []);
	near(await search(0, 366, [{ kind: 'motion', body: 4, retro: false }], position), whole);
	const aspect = { kind: 'aspect', body: 1, other: 0, angle: 0, orb: 10 };
	near(await search(0, 366, [aspect], position), whole);
	assert.ok(calls < 2e6, `${calls} position calls`);
});

test('agrees with dense sampling when conditions combine', async () => {
	const position = sky({ 0: linear(0, 0.9856), 1: wave(13.1, 6, 0.22), 2: wave(1, 20, 0.12) });
	const sets = [
		[
			{ kind: 'phase', waxing: true },
			{ kind: 'motion', body: 2, retro: true }
		],
		[
			{ kind: 'aspect', body: 1, other: 2, angle: 120, orb: 6 },
			{ kind: 'phase', waxing: false }
		],
		[
			{ kind: 'aspect', body: 2, other: 0, angle: 0, orb: 8 },
			{ kind: 'aspect', body: 1, other: 0, angle: 90, orb: 5 },
			{ kind: 'motion', body: 2, retro: false }
		]
	];
	for (const conditions of sets) {
		const found = await search(0, 200, conditions, position);
		assert.ok(found.length > 0);
		found.forEach((f, i) => {
			assert.ok(f.end > f.start);
			if (i) assert.ok(f.start > found[i - 1].end);
			assert.ok(matches80(f.start, conditions, position));
			assert.ok(matches80(f.end, conditions, position));
		});
		for (let d = 0.003; d < 200; d += 0.017) {
			const t = J + d;
			if (found.some((f) => Math.min(Math.abs(t - f.start), Math.abs(t - f.end)) < SECOND)) continue;
			const inside = found.some((f) => t > f.start && t < f.end);
			assert.equal(inside, matches80(t, conditions, position), `day ${d}`);
		}
	}
});

test('matches80 combines conditions and respects sign edges', () => {
	const position = sky({ 0: linear(30, 1), 1: linear(100, 13) });
	const sun = (sign) => ({ kind: 'sign', body: 0, sign });
	assert.equal(matches80(J, [sun(1)], position), true);
	assert.equal(matches80(J, [sun(0)], position), false);
	assert.equal(matches80(J, [sun(1), { kind: 'phase', waxing: true }], position), true);
	assert.equal(matches80(J, [sun(1), { kind: 'phase', waxing: false }], position), false);
});

test('reports rising progress that ends at 1', async () => {
	const seen = [];
	const position = sky({ 0: linear(0, 1), 1: linear(0, 13) });
	const conditions = [
		{ kind: 'phase', waxing: true },
		{ kind: 'sign', body: 1, sign: 3 }
	];
	await search(0, 366, conditions, position, { progress: (p) => seen.push(p) });
	assert.equal(seen[0], 0);
	assert.equal(seen.at(-1), 1);
	seen.forEach((p, i) => assert.ok(p >= 0 && p <= 1 && (!i || p >= seen[i - 1])));
});

test('cancels before starting', async () => {
	const position = sky({ 0: linear(0, 1) });
	const conditions = [{ kind: 'sign', body: 0, sign: 0 }];
	await assert.rejects(search(0, 10, conditions, position, { cancelled: () => true }), {
		name: 'AbortError'
	});
});

test('yields to timers, so a long search can be cancelled', async () => {
	let stop = false;
	const fixed = sky({ 0: linear(0, 0), 1: linear(10, 0) });
	const position = (t, id) => {
		let burn = 0;
		for (let i = 0; i < 50; i++) burn += Math.sin(i + t);
		return burn === Infinity ? null : fixed(t, id);
	};
	const conditions = [{ kind: 'aspect', body: 1, other: 0, angle: 0, orb: 10 }];
	setTimeout(() => (stop = true), 1);
	await assert.rejects(search(0, 366, conditions, position, { cancelled: () => stop }), {
		name: 'AbortError'
	});
});

test('rejects invalid input', async () => {
	const position = sky({ 0: linear(0, 1), 1: linear(0, 13) });
	const sun = { kind: 'sign', body: 0, sign: 0 };
	const aspect = { kind: 'aspect', body: 0, other: 1, angle: 90, orb: 1 };
	const invalid = [
		[],
		Array(9).fill(sun),
		[null],
		[{ kind: 'other', body: 0 }],
		[{ ...sun, body: 10 }],
		[{ ...sun, sign: 12 }],
		[{ ...sun, sign: 1.5 }],
		[{ ...aspect, other: 0 }],
		[{ ...aspect, angle: 45 }],
		[{ ...aspect, orb: 0.05 }],
		[{ ...aspect, orb: 11 }],
		[{ kind: 'phase' }],
		[{ kind: 'motion', body: 2, retro: 1 }]
	];
	for (const conditions of invalid) {
		await assert.rejects(search(0, 1, conditions, position), TypeError);
		assert.throws(() => matches80(J, conditions, position), TypeError);
	}
	await assert.rejects(search(0, 367, [sun], position), RangeError);
	await assert.rejects(search(1, 1, [sun], position), TypeError);
	await assert.rejects(search(NaN, 1, [sun], position), TypeError);
	await assert.rejects(search(0, 1, [sun], null), TypeError);
	await assert.rejects(
		search(0, 1, [sun], () => ({ lon: NaN, speed: 0 })),
		TypeError
	);
});

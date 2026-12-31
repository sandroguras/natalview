// local81.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { local81 } from './local81.mjs';

const JD = 2461000;
const SEC = 1 / 86400;
const TAU = 2 * Math.PI;
const DEG = 180 / Math.PI;
const mod = (n, m) => ((n % m) + m) % m;

function sampler({ sinAlt = () => 0.5, asc = () => 15, lon = () => 15 }) {
	return (t, body) => {
		const ascendant = mod(asc(t), 360);
		const longitude = mod(lon(t, body), 360);
		return {
			alt: Math.asin(sinAlt(t, body)) * DEG,
			asc: ascendant,
			lon: longitude,
			house: 1 + mod(Math.floor(longitude / 30) - Math.floor(ascendant / 30), 12)
		};
	};
}

function closeTo(actual, expected, tolerance = SEC) {
	assert.equal(actual.length, expected.length, JSON.stringify(actual));
	actual.forEach((w, i) => {
		assert.ok(Math.abs(w.start - expected[i][0]) < tolerance, `start ${i}`);
		assert.ok(Math.abs(w.end - expected[i][1]) < tolerance, `end ${i}`);
	});
}

function checkDense({ windows, conditions, sample }, result, step) {
	const edges = result.flatMap((w) => [w.start, w.end]);
	for (const w of windows) {
		for (let t = w.start + step / 2; t < w.end; t += step) {
			const expected = conditions.every((c) => {
				const s = sample(t, c.body);
				return c.kind === 'horizon' ? s.alt > 0 === c.above : s.house === c.house;
			});
			const actual = result.some((r) => t >= r.start && t <= r.end);
			if (actual !== expected) {
				assert.ok(
					edges.some((edge) => Math.abs(edge - t) < SEC),
					`mismatch at ${t}`
				);
			}
		}
	}
}

const horizon = (above, body = 0) => ({ kind: 'horizon', body, above });
const inHouse = (house, body = 0) => ({ kind: 'house', body, house });

test('finds rise and set, with below as the complement', async () => {
	const sample = sampler({ sinAlt: (t) => 0.2 + 0.8 * Math.cos(TAU * (t - JD - 0.5)) });
	const windows = [{ start: JD, end: JD + 2 }];
	const w = Math.acos(-0.25) / TAU;
	closeTo(await local81({ windows, conditions: [horizon(true)], sample }), [
		[JD + 0.5 - w, JD + 0.5 + w],
		[JD + 1.5 - w, JD + 1.5 + w]
	]);
	closeTo(await local81({ windows, conditions: [horizon(false)], sample }), [
		[JD, JD + 0.5 - w],
		[JD + 0.5 + w, JD + 1.5 - w],
		[JD + 1.5 + w, JD + 2]
	]);
});

test('finds grazing peaks and dips and rejects near misses', async () => {
	const windows = [{ start: JD, end: JD + 0.9 }];
	const peak = JD + 0.37123;
	const half = Math.acos(1 - 1e-6 / 0.45) / TAU;
	const graze = (margin, sign) =>
		sampler({ sinAlt: (t) => sign * (margin - 0.45 + 0.45 * Math.cos(TAU * (t - peak))) });
	for (const sign of [1, -1]) {
		const conditions = [horizon(sign === 1)];
		closeTo(await local81({ windows, conditions, sample: graze(1e-6, sign) }), [[peak - half, peak + half]]);
		assert.deepEqual(await local81({ windows, conditions, sample: graze(-1e-6, sign) }), []);
	}
});

test('handles slow polar drift with several crossings', async () => {
	const input = {
		windows: [{ start: JD, end: JD + 4 }],
		conditions: [horizon(true)],
		sample: sampler({
			sinAlt: (t) => 2e-4 * Math.cos(TAU * (t - JD)) + 1e-4 * (t - JD - 2.1)
		})
	};
	const result = await local81(input);
	assert.ok(result.length > 1);
	checkDense(input, result, 20 * SEC);
});

test('separates Ascendant and planet ingresses seconds apart', async () => {
	const T = JD + 0.3;
	const windows = [{ start: T - 0.02, end: T + 0.025 }];
	const make = (delay) => sampler({ asc: (t) => 30 + 360 * (t - T), lon: (t) => 60 + 13 * (t - T - delay) });
	const tolerance = 0.1 * SEC;

	const later = make(3 * SEC);
	closeTo(
		await local81({ windows, conditions: [inHouse(2)], sample: later }),
		[
			[windows[0].start, T],
			[T + 3 * SEC, windows[0].end]
		],
		tolerance
	);
	closeTo(await local81({ windows, conditions: [inHouse(1)], sample: later }), [[T, T + 3 * SEC]], tolerance);

	const earlier = make(-3 * SEC);
	closeTo(
		await local81({ windows, conditions: [inHouse(2)], sample: earlier }),
		[
			[windows[0].start, T - 3 * SEC],
			[T, windows[0].end]
		],
		tolerance
	);
	closeTo(await local81({ windows, conditions: [inHouse(3)], sample: earlier }), [[T - 3 * SEC, T]], tolerance);
});

test('matches a dense scan for every house across 0 Aries, retrograde', async () => {
	const sample = sampler({
		asc: (t) => 300 + 360 * (t - JD) + 40 * Math.sin(TAU * (t - JD)),
		lon: (t) => 0.3 - (t - JD)
	});
	const windows = [{ start: JD, end: JD + 1.5 }];
	let covered = 0;
	for (let house = 1; house <= 12; house += 1) {
		const input = { windows, conditions: [inHouse(house)], sample };
		const result = await local81(input);
		checkDense(input, result, 30 * SEC);
		covered += result.reduce((sum, w) => sum + w.end - w.start, 0);
	}
	assert.ok(Math.abs(covered - 1.5) < 24 * SEC);
});

test('combines conditions over several windows', async () => {
	const input = {
		windows: [
			{ start: JD, end: JD + 0.8 },
			{ start: JD + 1.1, end: JD + 2.6 }
		],
		conditions: [inHouse(10), horizon(true), horizon(false, 1)],
		sample: sampler({
			sinAlt: (t, body) => 0.1 + 0.7 * Math.cos(TAU * (t - JD - 0.4 - body * 0.35)),
			asc: (t) => 100 + 360 * (t - JD),
			lon: (t, body) => 80 + body * 50 + (t - JD)
		})
	};
	// Choose a house that is occupied while body 0 is up and body 1 is down.
	const t = JD + 0.2;
	assert.ok(input.sample(t, 0).alt > 0 && input.sample(t, 1).alt < 0);
	input.conditions[0] = inHouse(input.sample(t, 0).house);
	const result = await local81(input);
	assert.ok(result.some((w) => w.start < t && w.end > t));
	checkDense(input, result, 10 * SEC);
});

test('preserves untouched windows and does not mutate them', async () => {
	const windows = [
		{ start: JD, end: JD + 0.1 },
		{ start: JD + 0.1, end: JD + 0.2 },
		{ start: JD + 3, end: JD + 3 + SEC }
	];
	const copy = structuredClone(windows);
	const conditions = [horizon(true), inHouse(1)];
	const result = await local81({ windows, conditions, sample: sampler({}) });
	assert.deepEqual(result, copy);
	assert.deepEqual(windows, copy);
	assert.notEqual(result[0], windows[0]);
});

test('returns nothing for contradictory conditions', async () => {
	const sample = sampler({
		sinAlt: (t) => 0.8 * Math.cos(TAU * (t - JD)),
		asc: (t) => 360 * (t - JD)
	});
	const windows = [{ start: JD, end: JD + 3 }];
	for (const conditions of [
		[horizon(true), horizon(false)],
		[inHouse(1), inHouse(2)]
	]) {
		assert.deepEqual(await local81({ windows, conditions, sample }), []);
	}
});

test('keeps a one-year horizon search economical', async () => {
	let calls = 0;
	const base = sampler({ sinAlt: (t) => 0.2 + 0.7 * Math.cos(TAU * (t - JD - 0.5)) });
	const result = await local81({
		windows: [{ start: JD, end: JD + 365 }],
		conditions: [horizon(true)],
		sample: (t, body) => {
			calls += 1;
			return base(t, body);
		}
	});
	assert.equal(result.length, 365);
	assert.ok(calls < 60000, `${calls} samples`);
});

test('yields, reports monotonic progress and cancels midway', async () => {
	const base = sampler({});
	let calls = 0;
	const slow = (t, body) => {
		calls += 1;
		const until = performance.now() + 0.2;
		while (performance.now() < until);
		return base(t, body);
	};
	const input = {
		windows: [{ start: JD, end: JD + 10 }],
		conditions: [inHouse(1)],
		sample: slow
	};

	const seen = [];
	let timerRan = false;
	setTimeout(() => {
		timerRan = true;
	}, 0);
	await local81({ ...input, progress: (p) => seen.push(p) });
	assert.ok(timerRan);
	assert.ok(seen.length > 2);
	assert.ok(seen.every((p, i) => p >= 0 && p <= 1 && (i === 0 || p >= seen[i - 1])));
	assert.equal(seen.at(-1), 1);

	const full = calls;
	calls = 0;
	let checks = 0;
	const aborted = [];
	await assert.rejects(local81({ ...input, cancelled: () => ++checks > 2, progress: (p) => aborted.push(p) }), {
		name: 'AbortError'
	});
	assert.ok(calls > 0 && calls < full);
	assert.ok(!aborted.includes(1));
});

test('cancels before sampling', async () => {
	await assert.rejects(
		local81({
			windows: [{ start: JD, end: JD + 1 }],
			conditions: [horizon(true)],
			sample: () => assert.fail('must not sample'),
			cancelled: () => true
		}),
		{ name: 'AbortError' }
	);
});

test('accepts no windows', async () => {
	const seen = [];
	const result = await local81({
		windows: [],
		conditions: [horizon(true)],
		sample: sampler({}),
		progress: (p) => seen.push(p)
	});
	assert.deepEqual(result, []);
	assert.deepEqual(seen, [1]);
});

test('rejects invalid input', async () => {
	const valid = {
		windows: [{ start: JD, end: JD + 1 }],
		conditions: [horizon(true)],
		sample: sampler({})
	};
	const invalid = [
		{ windows: null },
		{ windows: [{ start: NaN, end: JD }] },
		{ windows: [{ start: JD, end: JD }] },
		{ windows: [{ start: JD, end: JD + 366 }] },
		{
			windows: [
				{ start: JD, end: JD + 2 },
				{ start: JD + 1, end: JD + 3 }
			]
		},
		{ conditions: [] },
		{ conditions: Array(9).fill(horizon(true)) },
		{ conditions: [{ kind: 'sign', body: 0 }] },
		{ conditions: [horizon(true, 10)] },
		{ conditions: [horizon(true, 1.5)] },
		{ conditions: [horizon('yes')] },
		{ conditions: [inHouse(0)] },
		{ conditions: [inHouse(13)] },
		{ sample: null },
		{ cancelled: true },
		{ progress: 1 },
		{ sample: () => ({ alt: NaN }) },
		{ sample: () => ({ alt: 1, house: 1 }), conditions: [inHouse(1)] }
	];
	for (const [i, change] of invalid.entries()) {
		await assert.rejects(
			local81({ ...valid, ...change }),
			(error) => error instanceof TypeError || error instanceof RangeError,
			`case ${i}`
		);
	}
	await assert.rejects(local81(), TypeError);
});

test('a brief sign excursion at a station changes whole-sign house twice in one cell', async () => {
	const turn = JD + 0.004;
	const half = 30 * SEC;
	const result = await local81({
		windows: [{ start: JD, end: JD + 0.01 }],
		conditions: [{ kind: 'house', house: 2, body: 2 }],
		sample: (t) => ({ asc: 12, lon: 30 + 0.1 * (half ** 2 - (t - turn) ** 2), speed: -0.2 * (t - turn) })
	});
	closeTo(result, [[turn - half, turn + half]]);
});

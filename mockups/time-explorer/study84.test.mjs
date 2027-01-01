// study84.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { study84 } from './study84.mjs';

const JAN_1_2000 = 2451545;
const BIRTH = JAN_1_2000 + 0.25;
const EVENTS = [2452000, 2453000, 2454000, 2455000, 2456000];
const offsetOf = (time) => Math.round((time - BIRTH) * 1440);
const flat = (degree) => Array(6).fill(degree);
const yearOf = (day) => new Date((day - 2440588) * 86400000).getUTCFullYear();

// With axes at 0 and 45, a planet at 15 is 15 degrees from any major aspect.
const fixedAngles = () => [0, 45];
const variedSky = (day) => [0.524, 0.083, 0.033, 0.012, 0.006, 0.004].map((s) => (day * s) % 360);
const variedAngles = (time) => [offsetOf(time) * 0.25, offsetOf(time) * 0.25 + 90];

const run = (overrides = {}) =>
	study84({
		birth: BIRTH,
		events: EVENTS,
		radius: 30,
		seed: 84,
		sky: variedSky,
		angles: variedAngles,
		...overrides
	});

test('is reproducible, ignores input order and leaves the input alone', async () => {
	const first = await run({ events: Object.freeze([...EVENTS]) });
	const reversed = await run({ events: Object.freeze([...EVENTS].reverse()) });
	assert.deepEqual(reversed, first);
	const otherSeed = await run({ seed: 85 });
	assert.deepEqual(otherSeed.rows, first.rows);
	assert.notDeepEqual(otherSeed.baseline, first.baseline);
});

test('covers every offset once and orders rows consistently with their contacts', async () => {
	for (const radius of [30, 60, 120]) {
		const { rows } = await run({ radius });
		assert.deepEqual(
			rows.map((row) => row.offset).sort((a, b) => a - b),
			Array.from({ length: radius * 2 + 1 }, (_, i) => i - radius)
		);
		rows.forEach((row, i) => {
			const sum = row.contacts.reduce((acc, { orb }) => acc + Math.max(0, 1 - orb / 2), 0);
			assert.ok(Math.abs(row.score - (100 * sum) / EVENTS.length) < 1e-9);
			if (i > 0) assert.ok(rows[i - 1].score >= row.score);
		});
	}
});

test('breaks ties by absolute offset, then signed offset', async () => {
	const { rows } = await run({
		sky: () => flat(0),
		angles: (time) => [offsetOf(time), 45]
	});
	assert.deepEqual(
		rows.slice(0, 5).map(({ offset, score }) => [offset, score]),
		[
			[0, 100],
			[-1, 50],
			[1, 50],
			[-2, 0],
			[2, 0]
		]
	);
});

test('reports the closest contact per event in chronological order', async () => {
	const [a, b, c] = EVENTS;
	const placed = new Map([
		[a, [61, 15, 15, 15, 15, 15]],
		[b, [15, 15, 15, 15, 15, 225]],
		[c, [15, 15, 270.5, 15, 15, 15]]
	]);
	const { rows } = await run({
		events: [c, a, b],
		sky: (day) => placed.get(day) ?? flat(15),
		angles: fixedAngles
	});
	assert.equal(rows[0].offset, 0);
	assert.equal(rows[0].score, 75);
	assert.deepEqual(rows[0].contacts, [
		{ id: 4, axis: 0, angle: 60, orb: 1 },
		{ id: 9, axis: 1, angle: 180, orb: 0 },
		{ id: 6, axis: 0, angle: 90, orb: 0.5 }
	]);
});

test('measures separation across 0 degrees and resolves equal contacts', async () => {
	const { rows } = await run({ sky: () => flat(359.5), angles: () => [0.5, 45] });
	assert.deepEqual(rows[0].contacts[0], { id: 4, axis: 0, angle: 0, orb: 1 });
});

test('draws control days from the same year and never before birth', async () => {
	const birth = JAN_1_2000 + 354.25;
	const lastDay = JAN_1_2000 + 365;
	const events = [JAN_1_2000 + 359, 2452000, 2453000];
	const years = new Set(events.map(yearOf));
	const seen = new Set();
	const { baseline } = await run({
		birth,
		events,
		angles: fixedAngles,
		sky: (day) => {
			seen.add(day);
			return variedSky(day);
		}
	});
	assert.equal(baseline.length, 99);
	assert.ok(baseline.every((score) => score >= 0 && score <= 100));
	for (const day of seen) {
		assert.ok(Number.isInteger(day) && day > birth && years.has(yearOf(day)));
	}
	const birthYearDays = [...seen].filter((day) => day <= lastDay);
	assert.equal(Math.min(...birthYearDays), Math.ceil(birth));
	assert.equal(Math.max(...birthYearDays), lastDay);
});

test('counts controls that match or beat the best score', async () => {
	const matching = await run({ sky: () => flat(0), angles: fixedAngles });
	assert.equal(matching.exceed, 99);
	assert.equal(matching.inconclusive, true);
	const varied = await run();
	const expected = varied.baseline.filter((score) => score >= varied.rows[0].score).length;
	assert.equal(varied.exceed, expected);
});

test('is conclusive only with enough events and a strong, unusual score', async () => {
	const onlyEvents = (degree) => (day) => flat(EVENTS.includes(day) ? degree : 15);
	const strong = await run({ sky: onlyEvents(0), angles: fixedAngles });
	assert.equal(strong.rows[0].score, 100);
	assert.equal(strong.exceed, 0);
	assert.equal(strong.inconclusive, false);

	const few = await run({
		events: EVENTS.slice(0, 4),
		sky: onlyEvents(0),
		angles: fixedAngles
	});
	assert.equal(few.exceed, 0);
	assert.equal(few.inconclusive, true);

	const weak = await run({ sky: onlyEvents(1.2), angles: fixedAngles });
	assert.ok(weak.rows[0].score < 50);
	assert.equal(weak.exceed, 0);
	assert.equal(weak.inconclusive, true);
});

test('reports progress from 0 to 1 without going backwards', async () => {
	const values = [];
	await run({ progress: (value) => values.push(value) });
	assert.equal(values[0], 0);
	assert.equal(values.at(-1), 1);
	assert.ok(values.length > 2);
	assert.ok(values.every((value, i) => i === 0 || value > values[i - 1]));
});

test('cancels before starting and between steps', async () => {
	let calls = 0;
	const sky = (day) => {
		calls++;
		return variedSky(day);
	};
	await assert.rejects(run({ sky, cancelled: () => true }), { name: 'AbortError' });
	assert.equal(calls, 0);
	await assert.rejects(run({ sky, cancelled: () => calls >= 10 }), { name: 'AbortError' });
	assert.equal(calls, 10);
});

test('yields to timers so that cancellation can arrive during slow work', async () => {
	let stop = false;
	setTimeout(() => {
		stop = true;
	}, 0);
	const angles = (time) => {
		const end = performance.now() + 1;
		while (performance.now() < end);
		return variedAngles(time);
	};
	await assert.rejects(run({ angles, cancelled: () => stop }), { name: 'AbortError' });
});

test('rejects invalid inputs and malformed callback results', async () => {
	const invalid = [
		{ birth: NaN },
		{ birth: '2451545' },
		{ birth: 1e9 },
		{ events: null },
		{ events: EVENTS.slice(0, 2) },
		{ events: Array.from({ length: 13 }, (_, i) => 2452000 + i) },
		{ events: [2452000, 2452000, 2453000] },
		{ events: [2452000.5, 2453000, 2454000] },
		{ events: [JAN_1_2000, 2453000, 2454000] },
		{ events: [2452000, 2453000, Infinity] },
		{ radius: 45 },
		{ radius: '30' },
		{ seed: -1 },
		{ seed: 1.5 },
		{ seed: 2 ** 32 },
		{ sky: null },
		{ angles: undefined },
		{ cancelled: true },
		{ progress: 1 },
		{ sky: () => [1, 2] },
		{ sky: () => flat(NaN) },
		{ sky: () => undefined },
		{ angles: () => [0] },
		{ angles: () => [NaN, 0] }
	];
	for (const overrides of invalid) {
		await assert.rejects(run(overrides), { name: 'RangeError', message: /^study84: / });
	}
});

test('accepts the limits of the event count and seed', async () => {
	const twelve = Array.from({ length: 12 }, (_, i) => 2452000 + i * 100);
	for (const [events, seed] of [
		[EVENTS.slice(0, 3), 0],
		[twelve, 0xffffffff]
	]) {
		const { rows, baseline } = await run({ events, seed });
		assert.equal(rows[0].contacts.length, events.length);
		assert.equal(baseline.length, 99);
	}
});

test('a birth at noon is excluded and a year with only three eligible dates cannot repeat a day', async () => {
	const last = JAN_1_2000 + 365;
	const events = [last - 2, last - 1, last];
	const result = await run({
		birth: last - 3,
		events,
		angles: fixedAngles,
		sky: (t) => {
			assert.ok(events.includes(t));
			return flat((last - t) * 0.75);
		}
	});
	assert.ok(result.baseline.every((score) => score === result.rows[0].score));
});

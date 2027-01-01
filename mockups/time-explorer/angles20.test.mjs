// angles20.test.mjs
// Run: node --test angles20.test.mjs (written without file access, not yet executed)
import assert from 'node:assert/strict';
import test from 'node:test';
import { bands20, crossing20 } from './angles20.mjs';

const JD = 2461041.5;
const SECOND = 1 / 86400;
const linear = (ac, acRate, mc, mcRate) => (t) => [ac + acRate * (t - JD), mc + mcRate * (t - JD)];
const forward = linear(15, 360, 350, 360);
const reverse = linear(15, -360, 350, -360);
const still = () => [15, 100];
const near = (actual, expected) =>
	assert.ok(Math.abs(actual - expected) < 0.1 * SECOND, `${actual} is not near ${expected}`);

function checkShape(list, start, end) {
	assert.equal(list[0].start, start);
	assert.equal(list.at(-1).end, end);
	list.forEach((band, i) => {
		assert.ok(band.end > band.start);
		assert.ok(Number.isInteger(band.sign) && band.sign >= 0 && band.sign < 12);
		if (i === 0) return;
		assert.equal(band.start, list[i - 1].end);
		assert.notEqual(band.sign, list[i - 1].sign);
	});
}

test('forward bands wrap through 360 degrees', () => {
	const [ac, mc] = bands20(JD, JD + 1, forward);
	for (const [list, sign, first] of [
		[ac, 0, 15],
		[mc, 11, 10]
	]) {
		checkShape(list, JD, JD + 1);
		assert.deepEqual(
			list.map((b) => b.sign),
			Array.from({ length: 13 }, (_, i) => (sign + i) % 12)
		);
		list.slice(1).forEach((b, i) => near(b.start, JD + (first + 30 * i) / 360));
	}
});

test('reverse bands wrap through negative longitudes', () => {
	const [ac] = bands20(JD, JD + 1, reverse);
	checkShape(ac, JD, JD + 1);
	assert.deepEqual(
		ac.map((b) => b.sign),
		Array.from({ length: 13 }, (_, i) => (12 - i) % 12)
	);
	ac.slice(1).forEach((b, i) => near(b.start, JD + (15 + 30 * i) / 360));
});

test('cusps exactly on the edges leave no slivers', () => {
	const end = JD + 1 / 12;
	for (const angles of [linear(0, 360, 100, 0), linear(30, -360, 100, 0)]) {
		const [ac, mc] = bands20(JD, end, angles);
		assert.deepEqual(ac, [{ start: JD, end, sign: 0 }]);
		assert.deepEqual(mc, [{ start: JD, end, sign: 3 }]);
	}
});

test('a jump skips signs while a fast sweep keeps them', () => {
	const [ac, mc] = bands20(JD, JD + 0.3, (t) => (t < JD + 0.1 ? [10, 100] : [190, 250]));
	assert.deepEqual(
		ac.map((b) => b.sign),
		[0, 6]
	);
	assert.deepEqual(
		mc.map((b) => b.sign),
		[3, 8]
	);
	near(ac[1].start, JD + 0.1);
	near(mc[1].start, JD + 0.1);

	const sweep = (t) => [15 + 150 * Math.min(1, Math.max(0, (t - JD - 0.1) / (60 * SECOND))), 100];
	const [swept] = bands20(JD, JD + 0.3, sweep);
	checkShape(swept, JD, JD + 0.3);
	assert.deepEqual(
		swept.map((b) => b.sign),
		[0, 1, 2, 3, 4, 5]
	);
});

test('sampling is dense enough and accepts a reused buffer', () => {
	for (const span of [10 * SECOND, 1.25]) {
		const times = [];
		bands20(JD, JD + span, (t) => (times.push(t), still()));
		assert.ok(times.length >= 25);
		times.slice(1).forEach((t, i) => assert.ok(t - times[i] <= 240 * SECOND));
	}
	const buffer = new Float64Array(2);
	const reused = (t) => (buffer.set(forward(t)), buffer);
	assert.deepEqual(bands20(JD, JD + 1, reused), bands20(JD, JD + 1, forward));
});

test('crossings report the sign after the change in forward time', () => {
	const cases = [
		[forward, 0, 1, 15, 1],
		[forward, 0, -1, -15, 0],
		[forward, 1, 1, 10, 0],
		[forward, 1, -1, -20, 11],
		[reverse, 0, 1, 15, 11],
		[reverse, 0, -1, -15, 0]
	];
	for (const [angles, row, direction, offset, sign] of cases) {
		const hit = crossing20(JD, row, direction, angles);
		near(hit.time, JD + offset / 360);
		assert.equal(hit.sign, sign);
	}
});

test('repeated crossings advance one sign at a time both ways', () => {
	let time = JD;
	for (let i = 0; i < 12; i++) {
		const hit = crossing20(time, 0, 1, forward);
		near(hit.time, JD + (15 + 30 * i) / 360);
		assert.equal(hit.sign, (i + 1) % 12);
		time = hit.time;
	}
	for (let i = 10; i >= 0; i--) {
		const hit = crossing20(time, 0, -1, forward);
		near(hit.time, JD + (15 + 30 * i) / 360);
		assert.equal(hit.sign, (i + 1) % 12);
		time = hit.time;
	}
});

test('changes within half a second are ignored, later ones are not', () => {
	const cuspAt = (seconds) => linear(30 - 360 * seconds * SECOND, 360, 100, 0);
	const skipped = crossing20(JD, 0, 1, cuspAt(0.3));
	near(skipped.time, JD + 0.3 * SECOND + 1 / 12);
	assert.equal(skipped.sign, 2);
	const past = crossing20(JD, 0, -1, cuspAt(-0.3));
	near(past.time, JD - 0.3 * SECOND - 1 / 12);
	assert.equal(past.sign, 0);
	const found = crossing20(JD, 0, 1, cuspAt(1));
	near(found.time, JD + SECOND);
	assert.equal(found.sign, 1);
});

test('no change within a day returns null', () => {
	for (const direction of [-1, 1]) {
		assert.equal(crossing20(JD, 0, direction, still), null);
		assert.equal(crossing20(JD, 0, direction, linear(15, 10, 100, 0)), null);
	}
});

test('bad values throw', () => {
	for (const [start, end] of [
		[NaN, JD],
		[JD, Infinity],
		[JD, JD],
		[JD + 1, JD],
		[JD, JD + 1.3],
		['1', 2]
	]) {
		assert.throws(() => bands20(start, end, still));
	}
	assert.throws(() => bands20(JD, JD + 1, null), TypeError);
	for (const [time, row, direction] of [
		[NaN, 0, 1],
		[JD, 2, 1],
		[JD, '0', 1],
		[JD, 0, 0],
		[JD, 0, 2]
	]) {
		assert.throws(() => crossing20(time, row, direction, still));
	}
	assert.throws(() => crossing20(JD, 0, 1), TypeError);
	for (const value of [null, [1], [1, NaN], [Infinity, 1]]) {
		assert.throws(() => bands20(JD, JD + 1, () => value), TypeError);
		assert.throws(() => crossing20(JD, 0, 1, () => value), TypeError);
	}
});

test('callback work stays bounded, even for noise', () => {
	let calls = 0;
	const counted = (angles) => (t) => (calls++, angles(t));
	bands20(JD, JD + 1.25, counted(forward));
	assert.ok(calls < 1200, `${calls} calls for bands`);
	calls = 0;
	crossing20(JD, 0, 1, counted(still));
	assert.ok(calls <= 401, `${calls} calls for an empty search`);
	calls = 0;
	const noise = (t) => [360 * Math.sin((t - JD) * 1e7), 360 * Math.cos((t - JD) * 1e7)];
	bands20(JD, JD + 1.25, counted(noise)).forEach((list) => checkShape(list, JD, JD + 1.25));
	assert.ok(calls < 200000, `${calls} calls for noise`);
});

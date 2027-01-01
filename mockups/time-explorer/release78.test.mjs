// release78.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { active78, release78, nextBond78 } from './release78.mjs';

const BIRTH = 2451545;
const RULERS = [4, 3, 2, 1, 0, 2, 3, 4, 5, 6, 6, 5];
const SYSTEMS = [30, 365.25 / 12];

const run = (options = {}) =>
	release78({
		birth: BIRTH,
		start: BIRTH,
		end: BIRTH + 360,
		chart: { spirit: 0, fortune: 4 },
		...options
	});
const withoutIds = (rows) => rows.map((row) => row.segments.map(({ id: _id, ...segment }) => segment));

test('returns eight ordered rows with sequential ids and rulers', () => {
	const rows = run();
	assert.deepEqual(
		rows.map(({ name, sub, minor }) => [name, sub, minor]),
		['Spirit', 'Fortune'].flatMap((sub) => [1, 2, 3, 4].map((level) => [`Level ${level}`, sub, false]))
	);
	const segments = rows.flatMap((row) => row.segments);
	assert.deepEqual(
		segments.map((segment) => segment.id),
		segments.map((_, index) => index)
	);
	for (const segment of segments) assert.equal(segment.planet, RULERS[segment.sign]);
});

test('first periods have the expected lengths in both year systems', () => {
	for (const monthDays of SYSTEMS) {
		const rows = run({ monthDays });
		[12, 1, 1 / 12, 1 / 144].forEach((months, level) => {
			const first = rows[level].segments[0];
			assert.equal(first.start, BIRTH);
			assert.equal(first.sign, 0);
			assert.ok(Math.abs(first.end - BIRTH - 15 * months * monthDays) < 1e-8);
		});
	}
});

test('rows tile without gaps or slivers, and levels nest', () => {
	for (const monthDays of SYSTEMS) {
		const end = BIRTH + 36525;
		const rows = run({ end, monthDays });
		rows.forEach(({ segments }, index) => {
			assert.equal(segments[0].start, BIRTH);
			assert.ok(segments.at(-1).end >= end);
			segments.forEach((segment, i) => {
				assert.ok(segment.end - segment.start > 0.2);
				if (i > 0) assert.equal(segment.start, segments[i - 1].end);
			});
			if (index % 4 === 0) return;
			const starts = new Map(segments.map((segment) => [segment.start, segment]));
			for (const parent of rows[index - 1].segments) {
				assert.equal(starts.get(parent.start)?.sign, parent.sign);
			}
		});
	}
});

test('the bond jumps to the opposite sign once at every child level', () => {
	for (const monthDays of SYSTEMS) {
		[1, 1 / 12, 1 / 144].forEach((months, index) => {
			// A Leo parent spans 228 child counts: 211 for the round, then 17 of Aquarius.
			const unit = months * monthDays;
			const rows = run({
				chart: { spirit: 4, fortune: 4 },
				end: BIRTH + 227.5 * unit,
				monthDays
			});
			for (const offset of [0, 4]) {
				const { segments } = rows[offset + index + 1];
				assert.equal(segments.length, 13);
				assert.deepEqual(
					segments.map((segment) => segment.bond),
					[...Array(12).fill(false), true]
				);
				const jump = segments[12];
				assert.equal(jump.sign, 10);
				assert.ok(Math.abs(jump.start - BIRTH - 211 * unit) < 1e-8);
				assert.ok(Math.abs(jump.end - BIRTH - 228 * unit) < 1e-8);
			}
		});
	}
});

test('signs continue zodiacally after the jump and the last child is clipped', () => {
	const { segments } = run({
		chart: { spirit: 10, fortune: 0 },
		end: BIRTH + 30 * 360
	})[1];
	assert.deepEqual(
		segments.map((segment) => segment.sign),
		[10, 11, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 4, 5, 6, 7, 8, 9, 10, 11, 0]
	);
	assert.equal(segments.filter((segment) => segment.bond).length, 1);
	assert.equal(segments.at(-1).end - segments.at(-1).start, 6 * 30);
	assert.equal(segments.at(-1).end, BIRTH + 30 * 360);
});

test('level 1 passes a full round without a jump', () => {
	const { segments } = run({ end: BIRTH + 212 * 360 })[0];
	assert.deepEqual(
		segments.map((segment) => segment.sign),
		[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 0]
	);
	assert.ok(segments.every((segment) => !segment.bond));
	assert.equal(segments[12].start, BIRTH + 211 * 360);
});

test('partial windows return the same full periods as a wide window', () => {
	for (const monthDays of SYSTEMS) {
		const wide = withoutIds(run({ end: BIRTH + 90000, monthDays }));
		for (const [from, to] of [
			[-50, 10],
			[1234.56, 1234.57],
			[6300, 6400],
			[20000, 20365],
			[80000, 80100]
		]) {
			const start = BIRTH + from;
			const end = BIRTH + to;
			assert.deepEqual(
				withoutIds(run({ start, end, monthDays })),
				wide.map((row) => row.filter((s) => s.end > start && s.start < end))
			);
		}
	}
});

test('windows and active periods are half open at boundaries', () => {
	const boundary = BIRTH + 450; // Level 2 Aries ends, Taurus begins.
	const before = run({ start: boundary - 1, end: boundary })[1].segments;
	const after = run({ start: boundary, end: boundary + 1 })[1].segments;
	assert.deepEqual(
		before.map((segment) => segment.sign),
		[0]
	);
	assert.deepEqual(
		after.map((segment) => segment.sign),
		[1]
	);

	const rows = run({ start: BIRTH - 10, end: BIRTH + 900 });
	assert.equal(active78(rows, boundary - 1e-6)[1].sign, 0);
	assert.equal(active78(rows, boundary)[1].sign, 1);
	assert.equal(active78(rows, BIRTH)[0].start, BIRTH);
});

test('active78 returns null entries outside the periods', () => {
	const none = Array(8).fill(null);
	assert.deepEqual(active78(run(), BIRTH - 1), none);
	assert.deepEqual(active78(run(), BIRTH + 1e6), none);
	const unborn = run({ start: BIRTH - 20, end: BIRTH });
	assert.ok(unborn.every((row) => row.segments.length === 0));
	assert.deepEqual(active78(unborn, BIRTH - 5), none);
});

test('rejects invalid input', () => {
	for (const options of [
		{ birth: NaN },
		{ start: Infinity },
		{ end: '2451545' },
		{ end: BIRTH },
		{ chart: null },
		{ chart: { spirit: 12, fortune: 0 } },
		{ chart: { spirit: 0, fortune: 1.5 } },
		{ chart: { spirit: 0 } },
		{ monthDays: 0 },
		{ monthDays: NaN }
	]) {
		assert.throws(() => run(options));
	}
	assert.throws(() => release78());
	assert.throws(() => active78(null, BIRTH));
	assert.throws(() => active78(run(), NaN));
});

test('Next bond matches rendered periods and skips a jump at the cursor', () => {
	const birth = 2451545,
		chart = { spirit: 10, fortune: 3 },
		end = birth + 360 * 32;
	for (const monthDays of [30, 365.25 / 12]) {
		const config = { birth, chart, monthDays };
		const rows = release78({ ...config, start: birth, end });
		for (const i of [0, 1, 2, 3, 4, 5, 6, 7]) {
			const row = i % 4 === 0 ? i + 1 : i;
			const [first, second] = rows[row].segments.filter((s) => s.bond);
			assert.ok(first);
			assert.deepEqual(nextBond78(config, birth, i, end), { at: first.start, row, sign: first.sign });
			assert.equal(nextBond78(config, birth, i, first.start - 0.01), null);
			assert.equal(nextBond78(config, first.start, i, end)?.at, second?.start);
		}
	}
});

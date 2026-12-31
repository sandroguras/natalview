// distribute83.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { distribute83, validate83 } from './distribute83.mjs';

const RAD = Math.PI / 180;
const YEAR = 365.2422;
const NAIBOD = 0.98564736;
const BIRTH = 2451545;
const OBLIQUITY = 23.44;

const wrap = (value) => ((value % 360) + 360) % 360;
const near = (actual, expected, tolerance = 1e-7) =>
	assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} is not close to ${expected}`);
const nearAngle = (actual, expected, tolerance = 1e-7) => near(wrap(actual - expected + 180), 180, tolerance);

const makeTable = (lengths) =>
	Array.from({ length: 12 }, (_, sign) => lengths.map((length, index) => [2 + ((sign + index) % 5), length]));
const EQUAL = makeTable([6, 6, 6, 6, 6]);
const UNEVEN = makeTable([8, 7, 6, 5, 4]);

const zodiac = (lon, obliquity) => ({
	ra: Math.atan2(Math.sin(lon * RAD) * Math.cos(obliquity * RAD), Math.cos(lon * RAD)) / RAD,
	dec: Math.asin(Math.sin(obliquity * RAD) * Math.sin(lon * RAD)) / RAD
});

const rising = (lon, lat) => {
	const { ra, dec } = zodiac(lon, OBLIQUITY);
	return ra - Math.acos(-Math.tan(lat * RAD) * Math.tan(dec * RAD)) / RAD;
};

// Closed-form Ascendant, independent of the engine's cusp search.
const ascendant = (ramc, lat) =>
	wrap(
		Math.atan2(
			Math.cos(ramc * RAD),
			-(Math.sin(ramc * RAD) * Math.cos(OBLIQUITY * RAD) + Math.tan(lat * RAD) * Math.sin(OBLIQUITY * RAD))
		) / RAD
	);

const run = (overrides = {}) =>
	distribute83({
		birth: BIRTH,
		lat: 0,
		ramc: 272,
		obliquity: OBLIQUITY,
		zodiac,
		table: EQUAL,
		key: 'ptolemy',
		direction: 'direct',
		...overrides
	});

test('matches a hand-derived first period on the equator', () => {
	const [first, second] = run();
	const cuspRa = Math.atan(Math.tan(6 * RAD) * Math.cos(OBLIQUITY * RAD)) / RAD;
	assert.deepEqual(
		[first.sign, first.ruler, first.from, first.to, first.arcStart, first.start],
		[0, 2, 0, 6, 0, BIRTH]
	);
	near(first.arcEnd, cuspRa - 2);
	near(first.end, BIRTH + (cuspRa - 2) * YEAR, 1e-5);
	assert.deepEqual([second.sign, second.ruler, second.from, second.to], [0, 3, 6, 12]);
});

test('covers exactly 120 years without gaps under both keys and directions', () => {
	for (const [key, rate] of [
		['ptolemy', 1],
		['naibod', NAIBOD]
	]) {
		for (const direction of ['direct', 'converse']) {
			const periods = run({ key, direction, lat: 48, table: UNEVEN });
			assert.equal(periods[0].start, BIRTH);
			assert.equal(periods[0].arcStart, 0);
			near(periods.at(-1).end, BIRTH + 120 * YEAR, 1e-6);
			near(periods.at(-1).arcEnd, 120 * rate);
			periods.forEach((period, index) => {
				assert.ok(period.end > period.start);
				assert.ok(period.arcEnd > period.arcStart);
				near((period.end - BIRTH) / YEAR, period.arcEnd / rate);
				if (index === 0) return;
				const previous = periods[index - 1];
				assert.equal(period.start, previous.end);
				assert.equal(period.arcStart, previous.arcEnd);
				const [left, right] = direction === 'direct' ? [previous, period] : [period, previous];
				nearAngle(left.sign * 30 + left.to, right.sign * 30 + right.from);
			});
		}
	}
});

test('agrees with the closed-form Ascendant across latitudes and RAMC wraps', () => {
	for (const lat of [-65, -35, 0, 35, 65]) {
		for (let ramc = 1.3; ramc < 360; ramc += 23.7) {
			for (const direction of ['direct', 'converse']) {
				const step = direction === 'direct' ? 1 : -1;
				for (const period of run({ lat, ramc, direction, table: UNEVEN })) {
					const middle = (period.arcStart + period.arcEnd) / 2;
					const lon = ascendant(ramc + step * middle, lat);
					assert.equal(Math.floor(lon / 30), period.sign);
					assert.ok(lon % 30 > period.from && lon % 30 < period.to);
					assert.equal(period.ruler, UNEVEN[period.sign][[0, 8, 15, 21, 26].indexOf(period.from)][0]);
				}
			}
		}
	}
});

test('direct and converse arcs span the whole natal bound', () => {
	const lat = 40;
	const ramc = (rising(36, lat) + rising(42, lat)) / 2;
	const direct = run({ lat, ramc })[0];
	const converse = run({ lat, ramc, direction: 'converse' })[0];
	for (const period of [direct, converse]) {
		assert.deepEqual([period.sign, period.from, period.to], [1, 6, 12]);
	}
	near(direct.arcEnd + converse.arcEnd, rising(42, lat) - rising(36, lat));
});

test('birth on any cusp starts in the bound being entered', () => {
	for (const lat of [-60, 0, 52]) {
		for (let lon = 0; lon < 360; lon += 6) {
			for (const turn of [-360, 0, 720]) {
				const ramc = rising(lon, lat) + turn;
				const direct = run({ lat, ramc })[0];
				const converse = run({ lat, ramc, direction: 'converse' })[0];
				nearAngle(direct.sign * 30 + direct.from, lon);
				nearAngle(converse.sign * 30 + converse.to, lon);
				assert.ok(direct.arcEnd > 1e-3);
				assert.ok(converse.arcEnd > 1e-3);
			}
		}
	}
});

test('a cusp reached at age 120 adds no sliver period', () => {
	const last = run({ lat: 30, ramc: rising(150, 30) - 120 }).at(-1);
	assert.deepEqual([last.sign, last.from, last.to], [4, 24, 30]);
	near(last.arcEnd, 120);
});

test('equivalent RAMC values give the same distribution', () => {
	const base = run({ ramc: 350 });
	for (const ramc of [-10, 710]) assert.deepEqual(run({ ramc }), base);
});

test('validate83 accepts valid tables and leaves them unchanged', () => {
	const table = structuredClone(UNEVEN);
	assert.doesNotThrow(() => validate83(table));
	assert.doesNotThrow(() => validate83(makeTable([5.5, 6.5, 6, 7.25, 4.75])));
	run({ table });
	assert.deepEqual(table, UNEVEN);
});

test('validate83 rejects malformed tables', () => {
	const changed = (edit) => {
		const table = structuredClone(EQUAL);
		edit(table);
		return table;
	};
	const invalid = [
		undefined,
		null,
		{},
		[],
		new Array(12),
		changed((table) => table.pop()),
		changed((table) => table[3].pop()),
		changed((table) => (table[3] = null)),
		changed((table) => (table[0][0] = [2])),
		changed((table) => (table[0][0] = [2, 6, 1])),
		changed((table) => (table[0][0][0] = 1)),
		changed((table) => (table[0][0][0] = 7)),
		changed((table) => (table[0][0][0] = '2')),
		changed((table) => (table[0][0][0] = table[0][1][0])),
		changed((table) => (table[0][0][1] = 7)),
		changed((table) => (table[0][0][1] = '6')),
		changed((table) => (table[0][0][1] = NaN)),
		changed((table) => {
			table[0][0][1] = 0;
			table[0][1][1] = 12;
		}),
		changed((table) => {
			table[0][0][1] = -1;
			table[0][1][1] = 13;
		})
	];
	for (const table of invalid) {
		assert.throws(() => validate83(table));
		assert.throws(() => run({ table: table ?? null }));
	}
});

test('distribute83 rejects invalid inputs', () => {
	const invalid = [
		{ birth: NaN },
		{ birth: '2451545' },
		{ ramc: Infinity },
		{ lat: 65.01 },
		{ lat: -65.01 },
		{ lat: NaN },
		{ obliquity: 21.99 },
		{ obliquity: 24.01 },
		{ zodiac: null },
		{ zodiac: () => null },
		{ zodiac: () => ({ ra: NaN, dec: 0 }) },
		{ zodiac: () => ({ ra: 0, dec: 0 }) },
		{ lat: 60, zodiac: () => ({ ra: 0, dec: 80 }) },
		{ key: 'other' },
		{ key: 'toString' },
		{ direction: 'backwards' }
	];
	for (const overrides of invalid) assert.throws(() => run(overrides));
});

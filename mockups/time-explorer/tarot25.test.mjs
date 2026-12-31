// tarot25.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { tarot25, nextDecan25 } from './tarot25.mjs';

const J0 = 2461000;
const SECOND = 1 / 86400;
const RAD = Math.PI / 180;
const mod = (x) => ((x % 360) + 360) % 360;
const linear = (jd) => mod(jd - J0); // 1 degree per day, 0 Aries at J0
const solar = (jd) => {
	const d = jd - 2451545;
	const g = (357.528 + 0.9856003 * d) * RAD;
	return mod(280.46 + 0.9856474 * d + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g));
};
const hits = (result, jd, index) => {
	assert.ok(result, 'expected a boundary');
	assert.equal(result.index, index);
	assert.ok(Math.abs(result.jd - jd) < 1e-7, `${result.jd} is not ${jd}`);
};

test('decans cover the zodiac with unique cards', () => {
	const decans = tarot25();
	assert.equal(decans.length, 36);
	decans.forEach((d, i) => assert.deepEqual([d.a, d.b], [i * 10, i * 10 + 10]));
	assert.equal(new Set(decans.map((d) => d.short)).size, 36);
	assert.deepEqual(decans[0], {
		a: 0,
		b: 10,
		label: '2 of Wands',
		short: '2W',
		ruler: 'Mars',
		suit: 'Wands',
		rank: 2,
		sign: 'Aries'
	});
});

test('cards and rulers follow Book T', () => {
	const decans = tarot25();
	assert.equal(
		decans.map((d) => d.short).join(' '),
		'2W 3W 4W 5P 6P 7P 8S 9S 10S 2C 3C 4C 5W 6W 7W 8P 9P 10P ' +
			'2S 3S 4S 5C 6C 7C 8W 9W 10W 2P 3P 4P 5S 6S 7S 8C 9C 10C'
	);
	assert.deepEqual(
		decans.slice(0, 8).map((d) => d.ruler),
		['Mars', 'Sun', 'Venus', 'Mercury', 'Moon', 'Saturn', 'Jupiter', 'Mars']
	);
	assert.equal(decans[35].ruler, 'Mars');
	assert.equal(decans[35].sign, 'Pisces');
});

test('each call returns fresh data', () => {
	const changed = tarot25();
	changed[0].label = 'changed';
	changed.pop();
	assert.equal(tarot25().length, 36);
	assert.equal(tarot25()[0].label, '2 of Wands');
});

test('finds boundaries both ways and across 0 Aries', () => {
	hits(nextDecan25(J0 + 5, linear), J0 + 10, 1);
	hits(nextDecan25(J0 + 15, linear, -1), J0 + 10, 1);
	hits(nextDecan25(J0 + 355, linear), J0 + 360, 0);
	hits(nextDecan25(J0 + 5, linear, -1), J0, 0);
	hits(nextDecan25(J0 - 5, linear, -1), J0 - 10, 35);
});

test('skips a boundary within one second only', () => {
	const edge = J0 + 10;
	for (const offset of [-0.5, 0, 0.5]) {
		hits(nextDecan25(edge + offset * SECOND, linear), J0 + 20, 2);
		hits(nextDecan25(edge + offset * SECOND, linear, -1), J0, 0);
	}
	hits(nextDecan25(edge - 2 * SECOND, linear), edge, 1);
	hits(nextDecan25(edge + 2 * SECOND, linear, -1), edge, 1);
	hits(nextDecan25(J0, linear, -1), J0 - 10, 35);
});

test('walks a full year of uneven solar motion and back', () => {
	let current = nextDecan25(J0, solar);
	assert.ok(current);
	for (let i = 0; i < 36; i++) {
		const next = nextDecan25(current.jd, solar);
		assert.ok(next);
		assert.equal(next.index, (current.index + 1) % 36);
		const gap = next.jd - current.jd;
		assert.ok(gap > 9.7 && gap < 10.6, `gap ${gap}`);
		const miss = mod(solar(next.jd) - next.index * 10 + 180) - 180;
		assert.ok(Math.abs(miss) < 1e-6);
		hits(nextDecan25(next.jd, solar, -1), current.jd, current.index);
		current = next;
	}
});

test('rejects invalid arguments', () => {
	for (const jd of [NaN, Infinity, '2461000', null, undefined]) assert.equal(nextDecan25(jd, linear), null);
	for (const direction of [0, 2, NaN, '1', null]) assert.equal(nextDecan25(J0, linear, direction), null);
	assert.equal(nextDecan25(J0, null), null);
});

test('rejects broken samples', () => {
	const broken = {
		nan: () => NaN,
		text: () => '15',
		negative: () => -1,
		tooLarge: () => 400,
		constant: () => 15,
		tooSlow: (jd) => mod((jd - J0) * 0.1),
		tooFast: (jd) => mod((jd - J0) * 5),
		reversed: (jd) => mod(J0 - jd),
		stepped: (jd) => Math.floor(linear(jd)),
		throws: () => {
			throw new Error('no ephemeris');
		}
	};
	for (const [name, longitude] of Object.entries(broken)) {
		assert.equal(nextDecan25(J0 + 5, longitude), null, name);
	}
});

test('rejects a failure during refinement and bounds the work', () => {
	let calls = 0;
	assert.equal(
		nextDecan25(J0 + 5, (jd) => (++calls > 7 ? NaN : linear(jd))),
		null
	);
	assert.equal(calls, 8);
	calls = 0;
	assert.ok(nextDecan25(J0, (jd) => (calls++, solar(jd))));
	assert.ok(calls <= 81, `${calls} calls`);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { lords17, lordStyle17 } from './time-lords.mjs';

const jd = (y, m, d, h = 0) => Date.UTC(y, m - 1, d, h) / 864e5 + 2440587.5;
const TICK = 1e-6; // under a tenth of a second
const base = {
	birth: jd(1990, 6, 15, 12),
	moment: jd(2026, 6, 15, 12),
	asc: 15,
	selected: 4,
	natal: [84, 340, 70, 50, 5, 100, 294, 278, 283, 225],
	names: ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto'],
	glyph: [...'☉☽☿♀♂♃♄♅♆♇'],
	signs: [
		'Aries',
		'Taurus',
		'Gemini',
		'Cancer',
		'Leo',
		'Virgo',
		'Libra',
		'Scorpio',
		'Sagittarius',
		'Capricorn',
		'Aquarius',
		'Pisces'
	],
	stamp: (x) => new Date(Math.round((x - 2440587.5) * 864e5)).toISOString()
};
const draw = (change = {}) => lords17({ ...base, ...change });
const read = (html, key) => Number(html.match(new RegExp(`data-lord-${key}="(\\d+)"`))?.[1]);
const times = (html, kind) =>
	[...html.matchAll(new RegExp(`class="lord17-${kind}[^"]*" data-time="([^"]+)"`, 'g'))].map((m) => Number(m[1]));

test('the year changes exactly at the birthday', () => {
	const on = draw();
	assert.deepEqual(
		['age', 'house', 'sign', 'ruler', 'month'].map((k) => read(on, k)),
		[36, 1, 0, 4, 1]
	);
	const before = draw({ moment: base.moment - TICK });
	assert.deepEqual(
		['age', 'house', 'sign', 'ruler', 'month'].map((k) => read(before, k)),
		[35, 12, 11, 5, 12]
	);
});

test('February 29 clamps to February 28 in common years only', () => {
	const birth = jd(2000, 2, 29, 6);
	const age = (moment) => read(draw({ birth, moment }), 'age');
	assert.equal(age(jd(2001, 2, 28, 6) - TICK), 0);
	assert.equal(age(jd(2001, 2, 28, 6)), 1);
	assert.equal(age(jd(2004, 2, 28, 6)), 3);
	assert.equal(age(jd(2004, 2, 29, 6)), 4);
});

test('months are equal and each starts on its own boundary', () => {
	const starts = times(draw(), 'month');
	assert.equal(starts.length, 12);
	const length = (jd(2027, 6, 15, 12) - base.moment) / 12;
	starts.forEach((moment, k) => {
		assert.ok(Math.abs(moment - base.moment - length * k) < 1e-8);
		assert.equal(read(draw({ moment }), 'month'), k + 1);
		if (k) assert.equal(read(draw({ moment: moment - TICK }), 'month'), k);
	});
});

test('every sign has its classical ruler', () => {
	const rulers = base.signs.map((_, i) => read(draw({ moment: base.birth, asc: i * 30 }), 'ruler'));
	assert.deepEqual(rulers, [4, 3, 2, 1, 0, 2, 3, 4, 5, 6, 6, 5]);
	assert.equal(read(draw({ moment: base.birth, asc: 29.999999 }), 'sign'), 0);
});

test('houses repeat every twelve years and cycle buttons open their year', () => {
	for (let age = 0; age < 26; age++) {
		const html = draw({ moment: jd(1990 + age, 6, 15, 12) });
		assert.equal(read(html, 'age'), age);
		assert.equal(read(html, 'house'), (age % 12) + 1);
	}
	const houses = times(draw(), 'house');
	assert.equal(houses.length, 12);
	houses.forEach((moment, i) => assert.equal(read(draw({ moment }), 'house'), i + 1));
});

test('prebirth and missing location are safe, and selection is marked', () => {
	const early = draw({ moment: base.birth - TICK });
	assert.match(early, /before birth/);
	assert.doesNotMatch(early, /\bage\b/i);
	assert.match(draw({ asc: null }), /Age 36.*birth location/);
	assert.match(draw(), /data-index="4" aria-pressed="true"/);
	assert.match(lordStyle17, /\.lord17-wheel/);
});

test('fractional UTC birth times keep the exact year boundary', () => {
	const birth = jd(2000, 1, 1) + 7 / 1440;
	assert.equal(read(draw({ birth, moment: birth }), 'age'), 0);
	assert.equal(read(draw({ birth, moment: birth + 366 }), 'age'), 1);
});

// stars23.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { catalog23, rank23 } from './stars23.mjs';

const row = (name, id, mag) => `${name},${id},ICRS,04,35,55.2,+16,30,33.4,63.45,-188.94,54.26,48.94,${mag}, 16,  629`;
const star = (id, lon, mag = 1, extra = {}) => ({
	id,
	name: id,
	aliases: [],
	mag,
	lon,
	lat: 0,
	...extra
});
const ids = (list) => list.map(({ id }) => id);

test('parses the Swiss example, comments, blanks, BOM and CRLF', () => {
	const line = 'Aldebaran  ,alTau,ICRS,04,35,55.23907,+16,30,33.4885,63.45,-188.94,54.26,48.94,0.86, 16,  629.';
	assert.deepEqual(catalog23(`\uFEFF# header\r\n\r\n  # note\r\n${line}\r\n`), [
		{ id: 'alTau', name: 'Aldebaran', aliases: [], mag: 0.86 }
	]);
	assert.deepEqual(catalog23(''), []);
});

test('accepts magnitude boundaries and rejects invalid magnitudes', () => {
	const good = [row('Low', 'low', '-2'), row('High', 'high', ' 15.0 ')];
	const bad = ['-2.01', '15.01', '', '  ', 'NaN', 'Infinity', '0x1', '1mag'].map((mag, i) =>
		row(`Bad${i}`, `bad${i}`, mag)
	);
	assert.deepEqual(
		catalog23([...good, ...bad].join('\n')).map((s) => s.mag),
		[-2, 15]
	);
});

test('rejects unnamed, truncated and unsafe entries', () => {
	const text = [
		row('   ', 'alTau', 1),
		row('Empty', ' ', 1),
		row('Spaced', 'al Tau', 1),
		row('Markup', '<b>', 1),
		row('Long', 'a'.repeat(25), 1),
		'Short,alTau,ICRS',
		row('Centre', 'SgrA*', 1)
	].join('\n');
	assert.deepEqual(ids(catalog23(text)), ['SgrA*']);
});

test('dedups case-sensitive designations and collects unique aliases', () => {
	const text = [
		row('Broken', 'alLyr', 'bad'),
		row('Vega', 'alLyr', 0.03),
		row('Wega', 'alLyr', 5),
		row('VEGA', 'alLyr', 0.03),
		row('Wega', 'alLyr', 0.03),
		row('Other', 'ALLyr', 2)
	].join('\n');
	assert.deepEqual(catalog23(text), [
		{ id: 'alLyr', name: 'Vega', aliases: ['Wega'], mag: 0.03 },
		{ id: 'ALLyr', name: 'Other', aliases: [], mag: 2 }
	]);
});

test('finds the nearest point across 0 degrees and keeps its original index', () => {
	const [near] = rank23([star('a', 359.5)], [NaN, 180, 0.25]);
	assert.deepEqual([near.index, near.gap, near.hit], [2, 0.75, true]);
	assert.equal(rank23([star('a', -1)], [721])[0].gap, 2);
	assert.equal(rank23([star('a', 0)], [180])[0].gap, 180);
	assert.equal(rank23([star('a', 10)], [11, 9])[0].index, 0);
});

test('orb is inclusive despite rounding and is bounded to 0..10', () => {
	const hit = (lon, point, orb) => rank23([star('a', lon)], [point], { orb })[0].hit;
	assert.equal(hit(10.1, 11.1, 1), true);
	assert.equal(hit(10, 11.001, 1), false);
	assert.equal(hit(10, 20, 99), true);
	assert.equal(hit(10, 20.01, 99), false);
	assert.equal(hit(10, 10, -5), true);
	assert.equal(hit(10, 10.01, -5), false);
	assert.equal(hit(10, 11, NaN), true);
});

test('query matches names, aliases and ids without case or accents', () => {
	const stars = [
		star('alLyr', 1, 1, { name: 'Véga', aliases: ['Wega'] }),
		star('alTau', 2, 1, { name: 'Aldebaran' })
	];
	const find = (query) => ids(rank23(stars, [0], { query }));
	assert.deepEqual(find(' vega '), ['alLyr']);
	assert.deepEqual(find('WÉGA'), ['alLyr']);
	assert.deepEqual(find('ALTAU'), ['alTau']);
	assert.deepEqual(find('zzz'), []);
	assert.equal(find('').length, 2);
});

test('sorts by each key with input-independent ties', () => {
	const stars = [star('c', 12, 0), star('b', 9, 2), star('a', 11, 2), star('d', 355, 1)];
	const order = (sort) => {
		const forward = ids(rank23(stars, [10], { sort }));
		assert.deepEqual(ids(rank23([...stars].reverse(), [10], { sort })), forward);
		return forward.join('');
	};
	assert.equal(order('closest'), 'abcd');
	assert.equal(order('magnitude'), 'cdab');
	assert.equal(order('longitude'), 'bacd');
	assert.equal(order('unknown'), 'abcd');
});

test('handles contactsOnly, no points and unusable longitudes', () => {
	const stars = [star('a', 10), star('b', 50), star('x', NaN)];
	assert.deepEqual(ids(rank23(stars, [10], { contactsOnly: true })), ['a']);
	const empty = rank23(stars, []);
	assert.deepEqual(ids(empty), ['a', 'b']);
	assert.ok(empty.every((s) => s.index === -1 && s.gap === Infinity && !s.hit));
	assert.deepEqual(rank23(stars, [], { contactsOnly: true }), []);
});

test('does not mutate or share its inputs', () => {
	const stars = [star('b', 20, 1, { aliases: ['B'] }), star('a', 10)];
	const points = [10, 20];
	const before = structuredClone({ stars, points });
	rank23(stars, points).forEach((s) => s.aliases.push('changed'));
	assert.deepEqual({ stars, points }, before);
});

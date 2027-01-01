// squares27.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { square27 } from './squares27.mjs';

const signs = [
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
];
const theme = { ink: '#112233', metal: '#aa8844', bg: '#fffdf8', line: '#ccbbaa' };
const core = {
	NORTH_HOUSES: Array.from({ length: 12 }, (_, h) => ({
		poly: [
			[h * 20, 0],
			[h * 20 + 20, 0],
			[h * 20 + 10, 40]
		],
		centre: [h * 20 + 10, 20],
		number: [h * 20 + 10, 32],
		shape: ['diamond', 'side', 'corner'][h % 3]
	})),
	SOUTH_CELLS: [
		[1, 0],
		[2, 0],
		[3, 0],
		[3, 1],
		[3, 2],
		[3, 3],
		[2, 3],
		[1, 3],
		[0, 3],
		[0, 2],
		[0, 1],
		[0, 0]
	],
	labelRows: () => ({ perRow: 2, fontSize: 10 })
};
const body = (i, sign, name, extra = {}) => ({ i, sign, name, glyph: '*', color: '#445566', retro: false, ...extra });
const draw = (options = {}) =>
	square27({
		north: false,
		lagna: 0,
		division: 'D1',
		signs,
		planets: [],
		selected: null,
		activeSign: -1,
		theme,
		core,
		...options
	});
const cell = (svg, sign) => svg.match(new RegExp(`<g data-sign27="${sign}"[\\s\\S]*?</g>`))[0];

test('north places signs in house order from the lagna', () => {
	const svg = draw({ north: true, lagna: 3 });
	assert.equal(svg.match(/data-sign27=/g).length, 12);
	assert.match(cell(svg, 3), /points="0,0 20,0 10,40"/);
	assert.match(cell(svg, 3), />4<\/text>/);
	assert.match(cell(svg, 3), />AC<\/text>/);
	assert.match(cell(svg, 2), /points="220,0 240,0 230,40"/);
	assert.match(cell(svg, 2), /aria-label="Gemini, house 12: no planets"/);
	assert.equal(svg.match(/>AC</g).length, 1);
});

test('invalid lagna and division values throw', () => {
	for (const lagna of [null, undefined, -1, 12, 1.5, '3']) {
		assert.throws(() => draw({ north: true, lagna }), RangeError);
	}
	assert.throws(() => draw({ lagna: 12 }), RangeError);
	assert.throws(() => draw({ division: 'D2' }), RangeError);
});

test('south uses fixed cells and names the rising sign', () => {
	const svg = draw({ lagna: 8, division: 'D9' });
	assert.match(cell(svg, 0), /points="75,0 150,0 150,75 75,75"/);
	assert.match(cell(svg, 8), />AC<\/text>/);
	assert.match(cell(svg, 8), /fill-opacity="0.1"/);
	assert.match(svg, />D9<\/text>/);
	assert.match(svg, />NAVAMSA<\/text>/);
	assert.match(svg, />Sagittarius<\/text>/);
});

test('south allows an unknown lagna', () => {
	const svg = draw({ lagna: null });
	assert.doesNotMatch(svg, />AC</);
	assert.doesNotMatch(svg, /house \d/);
	assert.match(svg, />unknown<\/text>/);
});

test('active sign and selected body are marked', () => {
	const planets = [body(0, 4, 'Sun'), body(7, 4, 'Saturn', { retro: true })];
	const svg = draw({ planets, selected: 7, activeSign: 4 });
	assert.equal(svg.match(/aria-pressed="true"/g).length, 1);
	assert.match(cell(svg, 4), /aria-pressed="true"/);
	assert.match(cell(svg, 4), /Leo, house 5: Sun, Saturn retrograde \(selected\)/);
	assert.match(cell(svg, 4), /font-weight="800" data-planet27="7">Sa<tspan[^>]*>R<\/tspan>/);
	assert.match(cell(svg, 4), /font-weight="600" data-planet27="0">Su<\/text>/);
	assert.equal(cell(svg, 4).match(/<rect /g).length, 1);
	assert.match(svg, /data-active27=""/);
	assert.doesNotMatch(draw({ planets }), /data-active27|aria-pressed="true"|\(selected\)/);
});

test('labels use Latin abbreviations and the injected row layout', () => {
	const calls = [];
	const spy = { ...core, labelRows: (...args) => (calls.push(args), { perRow: 2, fontSize: 10 }) };
	const planets = ['Rahu', 'Ketu', 'Mercury'].map((name, i) => body(i, 1, name));
	const svg = draw({ planets, core: spy });
	for (const short of ['Ra', 'Ke', 'Me']) assert.ok(cell(svg, 1).includes(`>${short}</text>`));
	const rows = [...cell(svg, 1).matchAll(/y="([\d.]+)"[^>]*data-planet27/g)].map((match) => match[1]);
	assert.equal(rows.length, 3);
	assert.equal(rows[0], rows[1]);
	assert.ok(Number(rows[2]) > Number(rows[0]));
	draw({ north: true, lagna: 0, planets, core: spy });
	assert.deepEqual(calls, [
		[3, 'corner'],
		[3, 'side']
	]);
});

test('dynamic strings are escaped and the SVG stands alone', () => {
	const hostile = '"><script>&\'';
	const svg = draw({
		signs: signs.map((name, i) => (i === 0 ? hostile : name)),
		planets: [body(1, 0, hostile, { color: hostile }), body(2, 1, '太陽', { glyph: '<' })]
	});
	assert.doesNotMatch(svg, /<script/);
	assert.match(svg, /&quot;&gt;&lt;script&gt;&amp;&#39;/);
	assert.match(cell(svg, 1), />&lt;<\/text>/);
	assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 300 300"/);
	assert.match(svg, /<\/svg>$/);
	assert.doesNotMatch(svg, /var\(|\sid=|\sclass=|undefined|NaN/);
});

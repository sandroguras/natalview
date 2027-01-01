// directions.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { directions17 } from './directions.mjs';

const YEAR = 365.2422,
	birth = 2451545;
const names = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto'];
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
const natal = [350, 10, 33, 47, 81, 122, 163, 204, 245, 296];
const age = (years) => birth + years * YEAR;
// Synthetic Sun: 350° at birth, one degree per day, so the arc equals the age.
const position = (jd) => ({ lon: (((350 + jd - birth) % 360) + 360) % 360 });
const render = (options) =>
	directions17({
		birth,
		moment: age(15),
		asc: null,
		mc: null,
		natal,
		names,
		glyph: names.map((n) => n.slice(0, 2)),
		signs,
		stamp: (jd) => `T${jd.toFixed(2)}`,
		selected: null,
		position,
		...options
	});
const times = (html) => [...html.matchAll(/data-time="([^"]+)"/g)].map((m) => Number(m[1]));
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-4, `${actual} is not ${expected}`);

test('finds an exact date across the 360 degree wrap', () => {
	const html = render({ selected: 0 });
	assert.match(html, /Current arc <b>15°00′<\/b>/);
	const found = times(html);
	assert.equal(found.length, 1);
	near(found[0], age(20));
	assert.match(html, /Sun conjunction natal Moon/);
});

test('reports nearest contacts as applying, exact and separating', () => {
	const label = 'Sun conjunction natal Moon</b> ';
	assert.ok(render({ selected: 0, moment: age(19.5) }).includes(`${label}0°30′ applying`));
	assert.ok(render({ selected: 0, moment: age(20) }).includes(`${label}exact, directed to 10°00′ Aries`));
	assert.ok(render({ selected: 0, moment: age(20.5) }).includes(`${label}0°30′ separating`));
});

test('leaves out the angles when the location is missing', () => {
	const missing = render({ moment: age(19.9) });
	assert.doesNotMatch(missing, /natal (AC|MC)/);
	assert.match(missing, /Add a birth time and place/);
	const known = render({ moment: age(19.9), selected: 0, asc: 11, mc: 12 });
	assert.match(known, /natal AC/);
	assert.match(known, /natal MC/);
	assert.doesNotMatch(known, /Add a birth time and place/);
});

test('caps the list at ten and keeps position calls low', () => {
	let calls = 0;
	const html = render({
		natal: Array(10).fill(350),
		asc: 10,
		mc: 12,
		position: (jd) => {
			calls++;
			return position(jd);
		}
	});
	const found = times(html);
	assert.equal(found.length, 10);
	found.forEach((t) => near(t, age(20)));
	assert.ok(calls < 400, `${calls} calls`);
});

test('dates are sorted and stay within ten years', () => {
	const found = times(render({ asc: 77, mc: 341 }));
	assert.ok(found.length > 1);
	assert.deepEqual(
		found,
		[...found].sort((a, b) => a - b)
	);
	assert.ok(found.every((t) => t > age(15) && t <= age(25)));
});

test('selection filters directed planets and offers a clear button', () => {
	const html = render({ selected: 3, asc: 77, mc: 341 });
	assert.equal(html.match(/data-index="3"><b>Show all planets/g).length, 1);
	assert.equal(html.match(/class="direction17" data-index="3" aria-pressed="true"/g).length, 5);
	const directed = [...html.matchAll(/<b>Directed \S+ (\w+)/g)].map((m) => m[1]);
	assert.ok(directed.length > 0 && directed.every((name) => name === 'Venus'));
	assert.doesNotMatch(render(), /Show all planets/);
	assert.equal(render().match(/class="direction17" data-index="[0-9]" aria-pressed="false"/g).length, 5);
});

test('stops before birth and after age 150', () => {
	assert.deepEqual(times(render({ moment: birth - 1 })), []);
	assert.deepEqual(times(render({ moment: age(151) })), []);
	// Contacts at ages 149.5 and 151: only the first is allowed.
	const late = natal.with(1, 139.5);
	const found = times(render({ moment: age(149), natal: late, asc: 141, selected: 0 }));
	assert.equal(found.length, 1);
	near(found[0], age(149.5));
});

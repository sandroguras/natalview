// Synthetic placements only. No birth data.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import * as guide from './natal-guide.mjs';

const { natalGuide } = guide;

const PLANETS = 'Sun Moon Mercury Venus Mars Jupiter Saturn Uranus Neptune Pluto'.split(' ');
const SIGNS = 'Aries Taurus Gemini Cancer Leo Virgo Libra Scorpio Sagittarius Capricorn Aquarius Pisces'.split(' ');
const HOUSES = Array.from({ length: 12 }, (_, i) => i + 1);
const KEYS = ['area', 'expression', 'planetName', 'question', 'signName', 'theme'];
const TEXTS = ['theme', 'expression', 'area', 'question'];
const BANNED =
	/undefined|null|NaN|\[object|[<>&]| {2}|\b(will|must|should|always|never|destined|destiny|fate|guaranteed?)\b/i;

const place = (changes = {}) =>
	natalGuide({ planet: 0, longitude: 15, house: 1, timeKnown: true, stableSign: true, ...changes });

test('every combination returns six clean strings and fills only what is known', () => {
	for (const [planet, planetName] of PLANETS.entries())
		for (const [sign, name] of SIGNS.entries())
			for (const house of [...HOUSES, null])
				for (const timeKnown of [true, false])
					for (const stableSign of [true, false]) {
						const result = natalGuide({ planet, longitude: sign * 30 + 15, house, timeKnown, stableSign });
						assert.deepEqual(Object.keys(result).toSorted(), KEYS);
						assert.equal(result.planetName, planetName);
						assert.equal(result.signName, stableSign ? name : '');
						assert.equal(result.expression !== '', stableSign);
						assert.equal(result.area !== '', timeKnown && house !== null);
						assert.ok(result.theme.includes(planetName));
						if (result.expression) assert.ok(result.expression.includes(`${planetName} in ${name}`));
						if (result.area) assert.ok(result.area.includes(`${planetName} in the `));
						assert.match(result.question, /^[A-Z].*\?$/);
						for (const key of TEXTS) {
							if (!result[key]) continue;
							assert.match(result[key], key === 'question' ? /^[A-Z][^.?!]*\?$/ : /^[A-Z][^.?!]*\.$/);
							assert.doesNotMatch(result[key], BANNED);
							assert.ok(result[key].length <= 180, result[key]);
						}
					}
});

test('wording is distinct for every planet, sign and house', () => {
	const themes = new Set(),
		expressions = new Set(),
		areas = new Set(),
		questions = new Set();
	for (let planet = 0; planet < 10; planet++) {
		themes.add(place({ planet }).theme);
		questions.add(place({ planet, house: null }).question);
		for (let sign = 0; sign < 12; sign++) expressions.add(place({ planet, longitude: sign * 30 }).expression);
		for (const house of HOUSES) {
			const { area, question } = place({ planet, house });
			areas.add(area);
			questions.add(question);
		}
	}
	assert.deepEqual([themes.size, expressions.size, areas.size, questions.size], [10, 120, 120, 130]);
});

test('planets differ by more than their names', () => {
	for (const key of ['expression', 'area']) {
		const frames = PLANETS.map((name, planet) => place({ planet })[key].replace(name, ''));
		assert.equal(new Set(frames).size, 10);
	}
});

test('signs change at each 30° boundary and longitudes wrap', () => {
	for (const [sign, name] of SIGNS.entries()) {
		assert.equal(place({ longitude: sign * 30 }).signName, name);
		assert.equal(place({ longitude: sign * 30 + 29.999 }).signName, name);
	}
	assert.equal(place({ longitude: 360 }).signName, 'Aries');
	assert.equal(place({ longitude: 765 }).signName, 'Taurus');
	assert.equal(place({ longitude: -0.5 }).signName, 'Pisces');
	assert.equal(place({ longitude: -360 }).signName, 'Aries');
	assert.equal(place({ longitude: -1e-20 }).signName, 'Aries');
});

test('an uncertain sign leaves no trace in the wording', () => {
	const names = new RegExp(`\\b(${SIGNS.join('|')})\\b`);
	for (let planet = 0; planet < 10; planet++) {
		const early = place({ planet, longitude: 29.9, stableSign: false });
		assert.deepEqual(early, place({ planet, longitude: 30.1, stableSign: false }));
		assert.equal(early.signName, '');
		assert.equal(early.expression, '');
		assert.ok(early.area);
		assert.doesNotMatch(Object.values(early).join(' '), names);
	}
	assert.equal(place({ longitude: NaN }).signName, '');
	assert.equal(place({ longitude: NaN }).expression, '');
});

test('an unknown birth time ignores the house', () => {
	for (let planet = 0; planet < 10; planet++) {
		const untimed = place({ planet, house: 4, timeKnown: false });
		assert.deepEqual(untimed, place({ planet, house: null, timeKnown: false }));
		assert.deepEqual(untimed, place({ planet, house: null }));
		assert.equal(untimed.area, '');
		assert.ok(untimed.expression);
		assert.notEqual(untimed.question, place({ planet, house: 4 }).question);
	}
});

test('an unknown time and an uncertain sign still leave a theme and a question', () => {
	const moon = place({ planet: 1, longitude: 29.9, house: 4, timeKnown: false, stableSign: false });
	assert.deepEqual([moon.planetName, moon.signName, moon.expression, moon.area], ['Moon', '', '', '']);
	assert.match(moon.theme, /feelings and comfort/);
	assert.match(moon.question, /small habit/);
});

test('the question combines the planet with its house', () => {
	assert.equal(
		place({ planet: 1, house: 6 }).question,
		'What helps you feel at ease when you organize an ordinary day?'
	);
	assert.equal(
		place({ planet: 4, house: 11 }).question,
		'What small step could make it easier to take part in a group?'
	);
});

test('values outside the contract give empty text', () => {
	for (const house of [0, 13, -1, 1.5, undefined]) assert.equal(place({ house }).area, '');
	for (const planet of [-1, 10, 12, undefined])
		assert.deepEqual(place({ planet }), {
			planetName: '',
			signName: '',
			theme: '',
			expression: '',
			area: '',
			question: ''
		});
});

test('the same frozen input gives the same new result', () => {
	const input = Object.freeze({ planet: 6, longitude: 285, house: 10, timeKnown: true, stableSign: true });
	const first = natalGuide(input);
	const second = natalGuide(input);
	assert.deepEqual(first, second);
	assert.notEqual(first, second);
});

test('the module has one named function and works when inlined', () => {
	const source = readFileSync(new URL('./natal-guide.mjs', import.meta.url), 'utf8');
	assert.deepEqual(Object.keys(guide), ['natalGuide']);
	assert.doesNotMatch(source, /^import /m);
	const inlined = new Function(`${source.replaceAll('export ', '')}\nreturn natalGuide;`)();
	assert.equal(inlined({ planet: 0, longitude: 0, house: 1, timeKnown: true, stableSign: true }).signName, 'Aries');
});

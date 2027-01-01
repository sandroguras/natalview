// Synthetic motions only. No birth data.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { findEvents } from './explorer-events.mjs';
import * as guide from './transit-guide.mjs';

const {
	arcText,
	contactState,
	continuesFrom,
	emptySeriesText,
	exactNeighbours,
	opensWithTimingOrb,
	signPosition,
	transitReading,
	transitSeries
} = guide;

const SATURN = 6;
const norm = (lon) => ((lon % 360) + 360) % 360;

/** Crossings of one natal point, found the same way the page finds them. */
function search(path, { natal, angle, orb, from, to, selected }) {
	const position = (jd) => {
		const [lon, speed] = path(jd);
		return { lon: norm(lon), speed };
	};
	const levels = [angle, angle - orb, angle + orb].filter((v) => v >= 0 && v <= 180);
	const points = [natal, 0, 0, 0, 0, 0, 0];
	const crossings = findEvents(from, to, points, position, [SATURN], levels).filter((e) => e.target === 0);
	return transitSeries(crossings, { angle, natal, selected, sample: position });
}
// Crosses 100° at about 64.4, 200 and 335.6. The middle contact is retrograde.
const W = (2 * Math.PI) / 400;
const looping = (t) => {
	const u = t - 200;
	return [100 + 0.05 * u - 8 * Math.sin(W * u), 0.05 - 8 * W * Math.cos(W * u)];
};
const steady = (t) => [t, 1];
const kinds = (series) => series.rows.map((row) => row.kind).join(' ');

test('sign positions use full names, round down and wrap', () => {
	assert.equal(signPosition(0), '0°00′ Aries');
	assert.equal(signPosition(285.51), '15°30′ Capricorn');
	assert.equal(signPosition(29.9999), '29°59′ Aries');
	assert.equal(signPosition(-0.5), '29°30′ Pisces');
	assert.equal(signPosition(360), '0°00′ Aries');
});

test('arcs carry seconds into minutes and degrees', () => {
	assert.equal(arcText(0), '0°00′00″');
	assert.equal(arcText(2.5), '2°30′00″');
	assert.equal(arcText(0.99999), '1°00′00″');
});

test('separation takes the shorter way across 0° Aries', () => {
	const state = contactState({ lon: 359, speed: 1 }, 2, 0, 3);
	assert.equal(state.separation, 3);
	assert.equal(state.distance, 3);
	assert.equal(state.inside, true);
	assert.equal(state.phase, 'Applying');
});

test('phase follows the direction of motion on both sides of an aspect', () => {
	const phase = (lon, speed, natal, angle) => contactState({ lon, speed }, natal, angle, 3).phase;
	assert.equal(phase(99, 0.1, 10, 90), 'Applying');
	assert.equal(phase(99, -0.1, 10, 90), 'Separating');
	assert.equal(phase(101, 0.1, 10, 90), 'Separating');
	assert.equal(phase(101, -0.1, 10, 90), 'Applying');
	// The other square, where the shorter separation is negative.
	assert.equal(phase(279, 0.1, 10, 90), 'Applying');
	assert.equal(phase(281, 0.1, 10, 90), 'Separating');
	assert.equal(phase(189, 0.1, 10, 180), 'Applying');
	assert.equal(phase(191, 0.1, 10, 180), 'Separating');
	assert.equal(phase(100.005, 0.1, 10, 90), 'Exact');
});

test('a contact outside tolerance still reports its distance', () => {
	const state = contactState({ lon: 95, speed: -0.1 }, 10, 90, 3);
	assert.equal(state.inside, false);
	assert.equal(state.distance, 5);
	assert.equal(state.retrograde, true);
});

test('Timing’s tolerance opens only a contact that Explorer’s would leave out', () => {
	assert.equal(opensWithTimingOrb(4, 3, 5), true);
	assert.equal(opensWithTimingOrb(5, 3, 5), true);
	assert.equal(opensWithTimingOrb(3, 3, 5), false);
	assert.equal(opensWithTimingOrb(2, 3, 5), false);
	assert.equal(opensWithTimingOrb(6, 3, 5), false);
	assert.equal(opensWithTimingOrb(2, 3, 1), false);
	assert.equal(opensWithTimingOrb(4, 3, undefined), false);
});

test('a 5° square opened 4° from exact lists its interval and the next exact time', () => {
	const selected = 96;
	const { distance } = contactState({ lon: 96, speed: 1 }, 10, 90, 5);
	assert.equal(distance, 4);
	const orb = opensWithTimingOrb(distance, 3, 5) ? 5 : 3;
	const series = search(steady, { natal: 10, angle: 90, orb, from: 0, to: 360, selected: 100 });
	assert.deepEqual(
		series.rows.map((row) => Math.round(row.jd)),
		[95, 100, 105]
	);
	assert.equal(Math.round(exactNeighbours(series.rows, selected).next.jd), 100);
	// The narrower tolerance has no interval around the same time.
	const narrow = search(steady, { natal: 10, angle: 90, orb: 3, from: 0, to: 360, selected });
	assert.deepEqual(narrow.rows, []);
});

test('the page opens a contact from Timing with the tolerance that includes it', () => {
	const html = readFileSync(new URL('./explorer.html', import.meta.url), 'utf8');
	const source = html.match(/function receiveContact\([\s\S]*?(?=\s*function open121\()/)[0];
	const receive = (lon, timingOrb) =>
		new Function(
			'transit123',
			'lon',
			'timingOrb',
			`const PLANETS = [6], ASPECTS = [90], chartData = { bt: '12:00' }, orbs = { 90: 3 }, moment = 0;
			const targets = () => [10], position = () => ({ lon, speed: 1 }), back123 = () => ({}), chartKey123 = () => '';
			let pinned, showNatal, selected, trip123;
			${source}
			receiveContact({ planet: 6, target: 0, angle: 90 }, timingOrb);
			return trip123;`
		)(guide, lon, timingOrb);
	assert.equal(receive(96, 5).useTimingOrb, true);
	assert.equal(receive(98, 5).useTimingOrb, false);
	assert.equal(receive(94, 5).useTimingOrb, false);
	assert.equal(receive(96, undefined).useTimingOrb, undefined);
});

test('an empty interval does not claim that the whole search is empty', () => {
	const outside = emptySeriesText({ orb: 3, inside: false, passes: 2 });
	assert.match(outside, /outside the 3° tolerance/);
	assert.match(outside, /other times are listed below/);
	assert.doesNotMatch(outside, /No crossings/);
	assert.doesNotMatch(emptySeriesText({ orb: 3, inside: false, passes: 0 }), /listed below|No crossings/);
	assert.match(emptySeriesText({ orb: 3, inside: true, passes: 1 }), /this interval.*listed below/);
	assert.equal(emptySeriesText({ orb: 3, inside: true, passes: 0 }), 'No crossings found in this search.');
});

test('retrograde repeats share one series, whichever contact was selected', () => {
	for (const selected of [64.4, 200, 335.6]) {
		const start = search(looping, { natal: 10, angle: 90, orb: 3, from: -300, to: 700, selected: 200 });
		const jd = start.rows.filter((row) => row.kind === 'exact').find((row) => Math.abs(row.jd - selected) < 1).jd;
		const series = search(looping, { natal: 10, angle: 90, orb: 3, from: -300, to: 700, selected: jd });
		assert.equal(kinds(series), 'entry exact exit entry exact exit entry exact exit');
		assert.equal(series.total, 3);
		assert.deepEqual(
			series.rows.filter((row) => row.kind === 'exact').map((row) => [row.number, row.retrograde]),
			[
				[1, false],
				[2, true],
				[3, false]
			]
		);
		assert.equal(series.entryMissing || series.exitMissing, false);
	}
});

test('a wide tolerance keeps the three contacts in one window', () => {
	const series = search(looping, { natal: 10, angle: 90, orb: 5, from: -300, to: 700, selected: 200 });
	assert.equal(kinds(series), 'entry exact exact exact exit');
});

test('the next revolution is a separate series', () => {
	const series = search(steady, { natal: 10, angle: 0, orb: 3, from: 0, to: 800, selected: 370 });
	assert.equal(kinds(series), 'entry exact exit');
	assert.deepEqual(
		series.rows.map((row) => Math.round(row.jd)),
		[367, 370, 373]
	);
});

test('the waxing and waning squares are separate series', () => {
	const series = search(steady, { natal: 10, angle: 90, orb: 3, from: 0, to: 360, selected: 100 });
	assert.deepEqual(
		series.rows.map((row) => Math.round(row.jd)),
		[97, 100, 103]
	);
});

test('an opposition enters and leaves through the same level', () => {
	const series = search(steady, { natal: 10, angle: 180, orb: 3, from: 100, to: 300, selected: 190 });
	assert.equal(kinds(series), 'entry exact exit');
});

test('times beyond the search are reported as missing', () => {
	const series = search(steady, { natal: 10, angle: 0, orb: 3, from: 368, to: 371, selected: 370 });
	assert.equal(kinds(series), 'exact');
	assert.equal(series.entryMissing, true);
	assert.equal(series.exitMissing, true);
	const absent = search(steady, { natal: 10, angle: 0, orb: 3, from: 0, to: 100, selected: 60 });
	assert.deepEqual(absent.rows, []);
});

test('exact neighbours skip the contact on screen and the tolerance limits', () => {
	const { rows } = search(looping, { natal: 10, angle: 90, orb: 3, from: -300, to: 700, selected: 200 });
	const exact = rows.filter((row) => row.kind === 'exact');
	assert.deepEqual(exactNeighbours(rows, exact[1].jd), { previous: exact[0], next: exact[2] });
	assert.equal(exactNeighbours(rows, exact[0].jd).previous, null);
	assert.equal(exactNeighbours(rows, rows[0].jd).next, exact[0]);
	assert.equal(exactNeighbours(rows, exact[2].jd).next, null);
});

test('Saturn square Midheaven speaks about career and asks about responsibilities', () => {
	const reading = transitReading({ planet: SATURN, target: 8, angle: 90 });
	assert.match(reading.meaning, /square suggests tension between Saturn’s themes/);
	assert.match(reading.meaning, /career and public responsibilities/);
	assert.equal(reading.question, 'Which responsibilities would you like to renegotiate?');
});

test('every contact has distinct wording without predictions', () => {
	const seen = new Set();
	for (let planet = 0; planet < 10; planet++)
		for (let target = 0; target < 9; target++) {
			const questions = new Set();
			for (const angle of [0, 30, 45, 60, 72, 90, 120, 135, 144, 150, 180]) {
				const { meaning, question } = transitReading({ planet, target, angle });
				assert.ok(!seen.has(meaning));
				seen.add(meaning);
				questions.add(question);
				assert.doesNotMatch(meaning + question, /undefined|\bwill\b|going to happen/i);
			}
			assert.equal(questions.size, 1);
		}
});

test('an unknown birth time withholds the angles and the Moon', () => {
	for (const target of [1, 7, 8]) assert.equal(transitReading({ planet: SATURN, target, angle: 90 }, false), null);
	assert.ok(transitReading({ planet: SATURN, target: 0, angle: 90 }, false));
	assert.equal(transitReading({ planet: 12, target: 0, angle: 90 }), null);
});

test('only a jump from the time on screen keeps the original time', () => {
	assert.equal(continuesFrom(2460000.5, 2460000.50001), true);
	assert.equal(continuesFrom(2460000.5, 2460000.51), false);
});

test('timeline taps select the nearest displayed transit and preserve journal, date and drag gestures', () => {
	const html = readFileSync(new URL('./explorer.html', import.meta.url), 'utf8');
	const handler = html.slice(html.indexOf('rail.onpointerup ='), html.indexOf('rail.onpointercancel ='));
	const tap = new Function(
		'x',
		'y',
		'journal',
		'drag',
		`
		const rail = { clientWidth: 100, getBoundingClientRect: () => ({left: 0, top: 0}) };
		const span = 100, studioOn = false, dayMs = 86400000, date = t => t * dayMs;
		const rulerEvents = [{jd: 54}, {jd: 57}], dates19 = [], nearby19 = () => journal ? [1] : [];
		let scrub = [50, x - drag], result;
		const jump = e => result = e.jd, seek15 = () => result = 'date', openJournal19 = () => result = 'journal';
		${handler}
		rail.onpointerup({clientX: x, clientY: y});
		return result;
	`
	);
	assert.equal(tap(56, 14, false, 0), 57);
	assert.equal(tap(54, 14, true, 0), 'journal');
	assert.equal(tap(54, 32, false, 0), 'date');
	assert.equal(tap(30, 14, false, 0), 'date');
	assert.equal(tap(54, 14, false, 9), undefined);
});

test('the page inlines the helpers once, as a self-contained block', () => {
	const read = (name) => readFileSync(new URL(name, import.meta.url), 'utf8');
	const source = read('./transit-guide.mjs');
	const html = read('./explorer.html');
	assert.equal(html.split('/*transit-guide.mjs*/').length, 2);
	assert.doesNotMatch(source, /^import /m);
	const returned = html.match(/\/\*transit-guide\.mjs\*\/\s*return \{([^}]*)\}/)[1];
	const names = returned
		.split(',')
		.map((name) => name.trim())
		.filter(Boolean);
	assert.deepEqual(names.toSorted(), Object.keys(guide).toSorted());
	const inlined = new Function(`${source.replaceAll('export ', '')}\nreturn { ${names.join(', ')} };`)();
	assert.equal(inlined.signPosition(30), '0°00′ Taurus');
});

test('a turn within tolerance has entry and exit times even without an exact pass', () => {
	const series = transitSeries(
		[
			{ jd: 10, angle: 87 },
			{ jd: 20, angle: 87 }
		],
		{
			angle: 90,
			natal: 0,
			selected: 15,
			sample: (t) => ({ lon: 87, speed: (15 - t) / 50 })
		}
	);
	assert.equal(kinds(series), 'entry exit');
	assert.equal(series.total, 0);
});

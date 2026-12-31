// rings24.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { month22 } from './calendars22.mjs';
import { bands24 } from './rings24.mjs';

const DAY = 86_400_000;
const at = (date) => Date.parse(`${date}T12:00:00Z`);
const midnight = (date, offset = 'Z') => Date.parse(`${date}T00:00:00${offset}`);
const mod = (n) => ((n % 360) + 360) % 360;
const meanSun = (ms) => mod(280.46 + (0.98564736 * (ms - at('2000-01-01'))) / DAY);
const near = (actual, expected) =>
	assert.ok(Math.abs(mod(actual - expected + 180) - 180) < 1e-7, `${actual} != ${expected}`);

const options = (extra = {}) => ({
	ms: at('2026-06-10'),
	birth: at('1990-07-15'),
	zone: 'UTC',
	shift: 0,
	vedic: 24,
	mansions: Array.from({ length: 27 }, (_, i) => `Mansion ${i + 1}`),
	month22,
	sun: meanSun,
	...extra
});

function assertCircle(bands, count) {
	assert.equal(bands.length, count);
	let total = 0;
	bands.forEach((band, i) => {
		assert.ok(band.a >= 0 && band.a < 360 && band.b > band.a);
		assert.ok(band.label && band.short.length >= 1 && band.short.length <= 3);
		near(band.b, bands[(i + 1) % count].a);
		total += band.b - band.a;
	});
	assert.ok(Math.abs(total - 360) < 1e-7);
}

test('gates follow the wheel from tropical 302 and apply the shift', () => {
	const bands = bands24('gates', options());
	assertCircle(bands, 64);
	assert.equal(new Set(bands.map((b) => b.short)).size, 64);
	assert.deepEqual(bands[0], { a: 302, b: 307.625, label: 'Gate 41', short: '41' });
	near(bands.find((b) => b.short === '1').a, 223.25);
	assert.equal(bands.find((b) => b.b > 360).short, '25');
	near(bands24('gates', options({ shift: -24 }))[0].a, 278);
});

test('chinese and vedic divisions use their own origins', () => {
	const chinese = bands24('chinese', options({ shift: 60 }));
	assertCircle(chinese, 12);
	assert.equal(chinese[0].label, 'Tiger');
	assert.equal(chinese[11].short, 'Ox');
	near(chinese[0].a, 15);

	const vedic = bands24('vedic', options({ shift: 60 }));
	assertCircle(vedic, 27);
	near(vedic[0].a, 24);
	assert.equal(vedic[26].label, 'Mansion 27');
});

test('numerology maps personal months to solar boundaries', () => {
	const bands = bands24('numerology', options({ shift: 10 }));
	assertCircle(bands, 12);
	assert.deepEqual(
		bands.map((b) => Number(b.short)),
		[6, 7, 8, 9, 1, 2, 3, 4, 5, 6, 7, 8]
	);
	near(bands[0].a, meanSun(midnight('2026-01-01')) + 10);
	near(bands[11].a, meanSun(midnight('2026-12-01')) + 10);
});

test('selected year and birth date both respect the zone', () => {
	const ms = at('2025-12-31');
	const birth = at('1990-07-14');
	const first = (zone) => bands24('numerology', options({ ms, birth, zone }))[0].short;
	assert.equal(first('UTC'), '4');
	assert.equal(first('Pacific/Auckland'), '6');
});

test('hebrew years have 12 or 13 months and close on Tishri', () => {
	const leap = bands24('hebrew', options({ ms: at('2024-03-01') }));
	assertCircle(leap, 13);
	assert.deepEqual(
		leap.slice(5, 7).map((b) => b.short),
		['Ad1', 'Ad2']
	);
	near(leap[0].a, meanSun(midnight('2023-09-16')));

	const common = bands24('hebrew', options({ ms: at('2025-03-01') }));
	assertCircle(common, 12);
	assert.equal(common[5].label, 'Adar');
	assert.equal(common[11].label, 'Elul');
	near(common[0].a, meanSun(midnight('2024-10-03')));
});

/** First words of the labels of every band that holds the longitude. */
const under = (bands, longitude) =>
	bands.filter(({ a, b }) => mod(longitude - a) < b - a).map(({ label }) => label.split(' ')[0]);

test('26 September 2027 is in Elul, as Intl says', () => {
	const ms = at('2027-09-26');
	const month = new Intl.DateTimeFormat('en-US-u-ca-hebrew', { timeZone: 'UTC', month: 'long' }).format(ms);
	assert.equal(month, 'Elul');
	assert.deepEqual(under(bands24('hebrew', options({ ms })), meanSun(ms)), [month]);
});

// Offsets from UTC on the first day of the last month and of the following year.
const CLOSINGS = [
	{
		title: 'Hebrew leap year 5787',
		key: 'hebrew',
		count: 13,
		long: true,
		last: '2027-09-03',
		next: '2027-10-02',
		names: ['Av', 'Elul', 'Tishri'],
		zones: { UTC: ['Z', 'Z'], 'America/New_York': ['-04:00', '-04:00'], 'Pacific/Auckland': ['+12:00', '+13:00'] }
	},
	{
		title: 'Hebrew common year 5785',
		key: 'hebrew',
		count: 12,
		long: false,
		last: '2025-08-25',
		next: '2025-09-23',
		names: ['Av', 'Elul', 'Tishri'],
		zones: { UTC: ['Z', 'Z'], 'America/New_York': ['-04:00', '-04:00'], 'Pacific/Auckland': ['+12:00', '+12:00'] }
	},
	{
		title: 'Gregorian leap year 2028',
		key: 'numerology',
		count: 12,
		long: true,
		last: '2028-12-01',
		next: '2029-01-01',
		names: ['November', 'December', 'January'],
		zones: { UTC: ['Z', 'Z'], 'America/New_York': ['-05:00', '-05:00'], 'Pacific/Auckland': ['+13:00', '+13:00'] }
	},
	{
		title: 'Gregorian common year 2026',
		key: 'numerology',
		count: 12,
		long: false,
		last: '2026-12-01',
		next: '2027-01-01',
		names: ['November', 'December', 'January'],
		zones: { UTC: ['Z', 'Z'], 'America/New_York': ['-05:00', '-05:00'], 'Pacific/Auckland': ['+13:00', '+13:00'] }
	}
];

for (const { title, key, count, long, last, next, names, zones } of CLOSINGS) {
	for (const [zone, offsets] of Object.entries(zones)) {
		test(`${title} changes month at midnight in ${zone}`, () => {
			const lastStart = midnight(last, offsets[0]);
			const nextStart = midnight(next, offsets[1]);
			const [before, closing, after] = names;
			for (const shift of [0, -24.2]) {
				const ring = (ms) => bands24(key, options({ ms, zone, shift }));
				const expected = [
					[lastStart - 1000, before],
					[lastStart + 1000, closing],
					[nextStart - 10 * DAY, closing],
					[nextStart - DAY / 2, closing],
					[nextStart - 1000, closing],
					[nextStart + 1000, after]
				];
				// Forwards, then backwards through the same cached years.
				for (const [ms, name] of [...expected, ...expected.toReversed()]) {
					assert.deepEqual(under(ring(ms), meanSun(ms) + shift), [name], new Date(ms).toISOString());
				}

				const open = ring(lastStart - 1000);
				const closed = ring(nextStart - 1000);
				assertCircle(open, count);
				assertCircle(closed, count);
				near(closed.at(-1).a, meanSun(lastStart) + shift);
				near(closed[0].a, long ? meanSun(nextStart) + shift : open[0].a);
				// Only the edge between the last month and the first can move.
				assert.deepEqual(closed.slice(1, -1), open.slice(1, -1));
			}
		});
	}
}

test('the closing month is cached with its year, in either direction', () => {
	const november = at('2028-11-30');
	const december = at('2028-12-31');
	const january = at('2029-01-01');
	const visitor = () => {
		let calls = 0;
		const sun = (ms) => (calls++, meanSun(ms));
		return (ms) => {
			calls = 0;
			return { bands: bands24('numerology', options({ ms, sun })), calls };
		};
	};

	const forward = visitor();
	const open = forward(november);
	const closed = forward(december);
	const following = forward(january);
	// The closing month needs only the start of the following year.
	assert.deepEqual([open.calls, closed.calls, following.calls], [12, 1, 12]);
	assert.notDeepEqual(closed.bands, open.bands);
	for (const [ms, { bands }] of [
		[december, closed],
		[november, open],
		[december, closed],
		[january, following]
	]) {
		assert.deepEqual(forward(ms), { bands, calls: 0 });
	}

	const backward = visitor();
	assert.deepEqual(backward(january), { bands: following.bands, calls: 12 });
	assert.deepEqual(backward(december), { bands: closed.bands, calls: 13 });
	assert.deepEqual(backward(november), { bands: open.bands, calls: 0 });
});

test('annual boundaries are cached by year, zone, calendar and sun', () => {
	let calls = 0;
	const counter = () => (ms) => (calls++, meanSun(ms));
	const sun = counter();
	const run = (key, extra) => bands24(key, options({ sun, ...extra }));

	run('numerology');
	run('numerology', { shift: 30, ms: at('2026-11-20'), birth: at('1985-02-03') });
	assert.equal(calls, 12);
	run('numerology', { zone: 'Pacific/Auckland' });
	assert.equal(calls, 24);
	run('hebrew', { ms: at('2025-03-01') });
	assert.equal(calls, 36);
	run('numerology', { ms: at('2027-06-10') });
	assert.equal(calls, 48);
	run('numerology', { sun: counter() });
	assert.equal(calls, 60);
});

test('the boundary cache evicts its oldest year', () => {
	let calls = 0;
	const sun = (ms) => (calls++, meanSun(ms));
	const run = (year) => bands24('numerology', options({ sun, ms: at(`${year}-06-10`) }));
	for (let year = 2000; year <= 2016; year++) run(year);
	assert.equal(calls, 17 * 12);
	run(2016);
	assert.equal(calls, 17 * 12);
	run(2000);
	assert.equal(calls, 18 * 12);
});

test('unknown keys and missing inputs return no bands', () => {
	assert.deepEqual(bands24('unknown', options()), []);
	assert.deepEqual(bands24('toString'), []);
	assert.deepEqual(bands24('vedic', options({ mansions: [] })), []);
	assert.deepEqual(bands24('numerology', options({ birth: null })), []);
	assert.deepEqual(bands24('hebrew', options({ ms: NaN })), []);
	assert.deepEqual(bands24('hebrew', options({ sun: () => NaN })), []);
});

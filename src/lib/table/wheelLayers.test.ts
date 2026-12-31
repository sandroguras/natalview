import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { transitTestChart } from '$lib/astro/__fixtures__/transitChart';
import type * as Ephemeris from '$lib/astro/ephemeris';
import { bodyPosition, initEphemeris } from '$lib/astro/ephemeris';
import { norm360 } from '$lib/astro/format';
import { julianDayUT } from '$lib/astro/julian';
import type { Chart } from '$lib/astro/types';
import { i18n } from '$lib/i18n/locale.svelte';
import { LOCALE_INFO, LOCALES } from '$lib/i18n/locales';
import { nakshatraOf } from '$lib/vedic/nakshatra';
import { LAYERS, layerSectors, type Layer, type Sector } from './wheelLayers';

const ANIMALS = ['Tiger', 'Rabbit', 'Dragon', 'Snake', 'Horse', 'Goat', 'Monkey', 'Rooster', 'Dog', 'Pig', 'Rat', 'Ox'];
const SUITS = ['Wands', 'Pentacles', 'Swords', 'Cups'];

vi.mock('$lib/i18n/locale.svelte', async () => {
	const { default: en } = await import('$lib/i18n/messages/en');
	return { i18n: { locale: 'en', m: { ...en, wheelLayers: { gates: 'Gates', animals: [], suits: [] } } } };
});

vi.mock('$lib/astro/ephemeris', async (importOriginal) => {
	const original = await importOriginal<typeof Ephemeris>();
	return { ...original, bodyPosition: vi.fn(original.bodyPosition) };
});

let tropical: Chart;
let sidereal: Chart;

beforeAll(async () => {
	await initEphemeris();
	// A synthetic birth on 17 March 1994, 07:40 UT.
	tropical = transitTestChart();
	sidereal = transitTestChart(true, 'sidereal-lahiri');
});
beforeEach(() => {
	i18n.m.wheelLayers.animals = [...ANIMALS];
	i18n.m.wheelLayers.suits = [...SUITS];
});

const JUNE = julianDayUT(2026, 6, 10, 12);

interface Options {
	chart?: Chart;
	moment?: number;
	zone?: string;
	locale?: string;
}
const ring = (layer: Layer, { chart = tropical, moment = JUNE, zone = 'UTC', locale = 'en-GB' }: Options = {}) =>
	layerSectors(layer, chart, moment, zone, locale);

const apart = (a: number, b: number) => Math.abs(norm360(a - b + 180) - 180);
const near = (actual: number, expected: number) => expect(apart(actual, expected)).toBeLessThan(1e-4);
const sun = (jd: number, chart = tropical) => bodyPosition(jd, 'sun', chart.input.settings.zodiac).lon;
const at = (sectors: Sector[], lon: number) => sectors.filter((s) => norm360(lon - s.start) < s.span);
const named = (sectors: Sector[], label: string) => {
	const found = sectors.find((s) => s.label === label);
	if (!found) throw new Error(`No sector ${label}`);
	return found;
};

function expectCircle(sectors: Sector[], count: number) {
	expect(sectors).toHaveLength(count);
	sectors.forEach((sector, i) => {
		expect(sector.start).toBeGreaterThanOrEqual(0);
		expect(sector.start).toBeLessThan(360);
		expect(sector.span).toBeGreaterThan(0);
		if (i) expect(sector.start).toBeGreaterThan(sectors[i - 1].start);
		expect(apart(sector.start + sector.span, sectors[(i + 1) % count].start)).toBeLessThan(1e-9);
		expect(sector.label.trim()).not.toBe('');
		expect(sector.short.trim()).not.toBe('');
	});
	expect(sectors.reduce((sum, s) => sum + s.span, 0)).toBeCloseTo(360, 8);
}

describe('every ring', () => {
	const COUNTS: Record<Layer, number> = { gates: 64, numerology: 12, chinese: 12, hebrew: 12, vedic: 27, tarot: 36 };

	it.each(LAYERS)('%s closes one circle in either zodiac', (layer) => {
		for (const chart of [tropical, sidereal]) {
			const sectors = ring(layer, { chart });
			expectCircle(sectors, COUNTS[layer]);
			// Either side of the 0° seam belongs to exactly one sector.
			for (const lon of [359.9999, 0.0001]) expect(at(sectors, lon)).toHaveLength(1);
		}
	});

	it.each(LAYERS)('%s returns fresh data', (layer) => {
		const before = structuredClone(ring(layer));
		const changed = ring(layer);
		changed[0].label = 'changed';
		changed.pop();
		expect(ring(layer)).toEqual(before);
	});

	it('is empty for a bad moment, zone or locale', () => {
		for (const layer of LAYERS) {
			for (const moment of [NaN, Infinity]) expect(ring(layer, { moment })).toEqual([]);
			// The animals are plain messages: nothing in that ring is formatted for a locale.
			if (layer !== 'chinese') expect(ring(layer, { locale: 'not_a_tag' })).toEqual([]);
		}
		for (const layer of ['numerology', 'hebrew'] as const) {
			expect(ring(layer, { zone: 'Mars/Olympus' })).toEqual([]);
		}
	});
});

describe('gates', () => {
	it('start with 41 at 2° Aquarius and cross the seam in 25', () => {
		const sectors = ring('gates');
		expect(new Set(sectors.map((s) => s.short)).size).toBe(64);
		expect(named(sectors, 'Gates · 41')).toEqual({ start: 302, span: 5.625, label: 'Gates · 41', short: '41' });
		expect(named(sectors, 'Gates · 1').start).toBe(223.25);
		expect(sectors[63].short).toBe('25');
		expect(at(sectors, 0)[0].short).toBe('25');
	});

	it('keep the same Sun in the same gate in a sidereal chart', () => {
		for (let day = 0; day < 360; day += 30) {
			const moment = JUNE + day;
			const [a] = at(ring('gates', { moment }), sun(moment));
			const [b] = at(ring('gates', { moment, chart: sidereal }), sun(moment, sidereal));
			expect(b.short).toBe(a.short);
		}
	});
});

describe('chinese', () => {
	it('starts the Tiger at 15° Aquarius', () => {
		const sectors = ring('chinese');
		expect(named(sectors, 'Tiger')).toEqual({ start: 315, span: 30, label: 'Tiger', short: 'Tig' });
		expect(named(sectors, 'Rabbit').start).toBe(345);
		expect(named(sectors, 'Ox')).toMatchObject({ start: 285, short: 'Ox' });
	});

	it('moves by the ayanamsa in a sidereal chart', () => {
		const shift = 315 - named(ring('chinese', { chart: sidereal }), 'Tiger').start;
		expect(shift).toBeGreaterThan(24.1);
		expect(shift).toBeLessThan(24.4);
	});

	it('lengthens short names that would look the same', () => {
		i18n.m.wheelLayers.animals = ['Caballo', 'Cabra', ...ANIMALS.slice(2)];
		const shorts = ring('chinese').map((s) => s.short);
		expect(shorts).toContain('Caba');
		expect(shorts).toContain('Cabr');
		expect(new Set(shorts).size).toBe(12);
	});

	it('is empty without all twelve names', () => {
		i18n.m.wheelLayers.animals = ANIMALS.slice(1);
		expect(ring('chinese')).toEqual([]);
	});
});

describe('vedic', () => {
	it('starts Ashwini at 0° in a sidereal chart and one ayanamsa later in a tropical one', () => {
		expect(ring('vedic', { chart: sidereal })[0]).toMatchObject({ start: 0, label: 'Ashwini', short: '1' });
		const { start } = named(ring('vedic'), 'Ashwini');
		expect(start).toBeGreaterThan(24.1);
		expect(start).toBeLessThan(24.4);
	});

	it('puts the Sun in the nakshatra of the Vedic chart', () => {
		for (let day = 0; day < 360; day += 20) {
			const moment = JUNE + day;
			const expected = i18n.m.vedic.nakshatras[nakshatraOf(sun(moment, sidereal)).index];
			expect(at(ring('vedic', { moment }), sun(moment))[0].label).toBe(expected);
			expect(at(ring('vedic', { moment, chart: sidereal }), sun(moment, sidereal))[0].label).toBe(expected);
		}
	});
});

describe('tarot', () => {
	it('follows Book T from 0° Aries', () => {
		const sectors = ring('tarot');
		expect(sectors.map((s) => s.short).join(' ')).toBe(
			'2W 3W 4W 5P 6P 7P 8S 9S 10S 2C 3C 4C 5W 6W 7W 8P 9P 10P ' +
				'2S 3S 4S 5C 6C 7C 8W 9W 10W 2P 3P 4P 5S 6S 7S 8C 9C 10C'
		);
		expect(sectors[0]).toEqual({ start: 0, span: 10, label: 'Wands 2', short: '2W' });
		expect(sectors[35]).toMatchObject({ start: 350, label: 'Cups 10' });
	});

	it('divides the signs of the chart, whichever zodiac it uses', () => {
		expect(ring('tarot', { chart: sidereal })).toEqual(ring('tarot'));
	});

	it('tells apart suits with the same first letter', () => {
		i18n.m.wheelLayers.suits = ['Stäbe', 'Münzen', 'Schwerter', 'Kelche'];
		const shorts = ring('tarot').map((s) => s.short);
		expect(shorts.slice(0, 7)).toEqual(['2St', '3St', '4St', '5M', '6M', '7M', '8Sc']);
		expect(new Set(shorts).size).toBe(36);
	});
});

describe('numerology', () => {
	const inYear = (sectors: Sector[], jan: number) =>
		[...sectors].sort((a, b) => norm360(a.start - jan + 0.01) - norm360(b.start - jan + 0.01));

	it('gives each month its number, from where the Sun stands as it begins', () => {
		const january = sun(julianDayUT(2026, 1, 1, 0));
		const months = inYear(ring('numerology'), january);
		// 17 + 3 + 2026 + 1 = 2047, which reduces to 4.
		expect(months.map((s) => s.short)).toEqual(['4', '5', '6', '7', '8', '9', '1', '2', '3', '4', '5', '6']);
		expect(months[0].label).toBe('January 2026 · 4');
		months.forEach((month, i) => near(month.start, sun(julianDayUT(2026, i + 1, 1, 0))));
	});

	it('changes year at local midnight', () => {
		const midnight = julianDayUT(2026, 1, 1, 5);
		const zone = 'America/New_York';
		const before = ring('numerology', { moment: midnight - 1 / 1440, zone });
		const after = ring('numerology', { moment: midnight, zone });
		expect(before.every((s) => s.label.includes('2025'))).toBe(true);
		expect(after.every((s) => s.label.includes('2026'))).toBe(true);
		near(named(after, 'January 2026 · 4').start, sun(midnight));
	});

	it('keeps the entered birth date when the displayed zone crosses midnight', () => {
		const months = layerSectors('numerology', tropical, JUNE, 'Pacific/Pago_Pago', 'en-GB', '1994-03-17');
		expect(months.map((s) => s.label)).toContain('January 2026 · 4');
	});

	it('falls back to the displayed zone when the entered birth date is missing', () => {
		// In Pago Pago the birth fell on 16 March.
		expect(ring('numerology', { zone: 'Pacific/Pago_Pago' }).map((s) => s.label)).toContain('January 2026 · 3');
	});

	it('uses the chart’s zodiac', () => {
		const january = named(ring('numerology', { chart: sidereal }), 'January 2026 · 4');
		near(january.start, sun(julianDayUT(2026, 1, 1, 0), sidereal));
	});
});

describe('hebrew', () => {
	const LEAP = julianDayUT(2024, 3, 1, 12);
	const COMMON = julianDayUT(2025, 3, 1, 12);
	const startsAt = (sectors: Sector[], jd: number) => sectors.filter((s) => apart(s.start, sun(jd)) < 1e-4);

	it('has thirteen months in the leap year 5784', () => {
		const sectors = ring('hebrew', { moment: LEAP });
		expectCircle(sectors, 13);
		expect(startsAt(sectors, julianDayUT(2023, 9, 16, 0))).toHaveLength(1);
		expect(named(sectors, 'Adar I').short).toBe('Ad1');
		expect(named(sectors, 'Adar II').short).toBe('Ad2');
		near(named(sectors, 'Adar I').start, sun(julianDayUT(2024, 2, 10, 0)));
		near(named(sectors, 'Adar II').start, sun(julianDayUT(2024, 3, 11, 0)));
	});

	it('has twelve in the common year 5785 and closes on its first', () => {
		const sectors = ring('hebrew', { moment: COMMON });
		expectCircle(sectors, 12);
		expect(startsAt(sectors, julianDayUT(2024, 10, 3, 0))).toHaveLength(1);
		near(named(sectors, 'Adar').start, sun(julianDayUT(2025, 3, 1, 0)));
		// Elul begins on 25 August 2025 and takes up the days a common year is short of a solar one.
		const [elul] = startsAt(sectors, julianDayUT(2025, 8, 25, 0));
		near(elul.start + elul.span, sun(julianDayUT(2024, 10, 3, 0)));
	});

	it('changes year at local midnight', () => {
		const midnight = julianDayUT(2024, 10, 3, 0);
		expect(ring('hebrew', { moment: midnight - 1 / 1440 })).toHaveLength(13);
		expect(ring('hebrew', { moment: midnight })).toHaveLength(12);
	});

	it.each(LOCALES)('names all thirteen months apart in %s', (locale) => {
		const sectors = ring('hebrew', { moment: LEAP, locale: LOCALE_INFO[locale].intl });
		expectCircle(sectors, 13);
		expect(new Set(sectors.map((s) => s.label)).size).toBe(13);
		expect(new Set(sectors.map((s) => s.short)).size).toBe(13);
	});
});

describe('the closing month', () => {
	const MINUTE = 1 / 1440;
	type Day = [year: number, month: number, day: number];
	interface Year {
		layer: 'numerology' | 'hebrew';
		name: string;
		months: number;
		/** Civil dates on which the last month and the following year begin. */
		last: Day;
		next: Day;
		label: string;
		/** Hours from local midnight to UTC in New York on both dates. */
		newYork: number;
		/** Whether the Sun returns to the first month before the year ends. */
		long: boolean;
	}
	const YEARS: Year[] = [
		{
			layer: 'numerology',
			name: '2024',
			months: 12,
			last: [2024, 12, 1],
			next: [2025, 1, 1],
			label: 'December 2024',
			newYork: 5,
			long: true
		},
		{
			layer: 'numerology',
			name: '2027',
			months: 12,
			last: [2027, 12, 1],
			next: [2028, 1, 1],
			label: 'December 2027',
			newYork: 5,
			long: false
		},
		{
			layer: 'numerology',
			name: '2028',
			months: 12,
			last: [2028, 12, 1],
			next: [2029, 1, 1],
			label: 'December 2028',
			newYork: 5,
			long: true
		},
		{
			layer: 'hebrew',
			name: '5784',
			months: 13,
			last: [2024, 9, 4],
			next: [2024, 10, 3],
			label: 'Elul',
			newYork: 4,
			long: true
		},
		{
			layer: 'hebrew',
			name: '5785',
			months: 12,
			last: [2025, 8, 25],
			next: [2025, 9, 23],
			label: 'Elul',
			newYork: 4,
			long: false
		},
		{
			layer: 'hebrew',
			name: '5787',
			months: 13,
			last: [2027, 9, 3],
			next: [2027, 10, 2],
			label: 'Elul',
			newYork: 4,
			long: true
		}
	];

	/** The names of the sectors that hold the Sun, without the personal number. */
	const underSun = (layer: Layer, options: Options & { moment: number }) =>
		at(ring(layer, options), sun(options.moment, options.chart)).map((s) => s.label.split(' · ')[0]);

	it.each(YEARS)('keeps the Sun in the right month to the end of $name', (year) => {
		const { layer, months, label, long } = year;
		for (const [zone, offset] of [
			['Asia/Tokyo', -9],
			['America/New_York', year.newYork]
		] as const) {
			const last = julianDayUT(...year.last, offset);
			const next = julianDayUT(...year.next, offset);
			const month = new Intl.DateTimeFormat('en-GB', {
				calendar: layer === 'hebrew' ? 'hebrew' : 'gregory',
				timeZone: zone,
				month: 'long',
				...(layer === 'hebrew' ? {} : { year: 'numeric' as const })
			});
			const nameAt = (jd: number) => month.format(Math.round((jd - 2440587.5) * 86_400_000));
			expect(nameAt(last - MINUTE)).not.toBe(label);
			expect(nameAt(next)).not.toBe(label);

			for (const chart of [tropical, sidereal]) {
				const seen = (moment: number) => underSun(layer, { moment, zone, chart });
				expect(seen(last - MINUTE)).toEqual([nameAt(last - MINUTE)]);
				for (const moment of [last + MINUTE, next - 10, next - 0.5, next - MINUTE]) {
					expect(seen(moment)).toEqual([label]);
				}
				expect(seen(next + MINUTE)).toEqual([nameAt(next + MINUTE)]);

				const sectors = ring(layer, { moment: next - MINUTE, zone, chart });
				expectCircle(sectors, months);
				const closing = at(sectors, sun(next - MINUTE, chart))[0];
				near(closing.start, sun(last, chart));
				// A short year still closes on its own first month, a little past the following year's start.
				const gap = norm360(closing.start + closing.span - sun(next, chart));
				if (long) near(gap, 0);
				else expect(gap).toBeGreaterThan(0.1);
			}
		}
	});

	it('moves only the edge between the last month and the first', () => {
		const before = ring('hebrew', { moment: julianDayUT(2027, 9, 2, 12) });
		const after = ring('hebrew', { moment: julianDayUT(2027, 9, 3, 12) });
		const moved = after.filter((s) => named(before, s.label).start !== s.start);
		expect(moved).toHaveLength(1);
		near(moved[0].start, sun(julianDayUT(2027, 10, 2, 0)));
	});

	it('is cached apart from the rest of the year, in either direction', () => {
		// No other test uses 2036, a leap year, or 2037.
		const visit = (moment: number) => {
			vi.mocked(bodyPosition).mockClear();
			const sectors = ring('numerology', { moment });
			return { sectors, calls: vi.mocked(bodyPosition).mock.calls.length };
		};
		const november = julianDayUT(2036, 11, 30, 12);
		const december = julianDayUT(2036, 12, 31, 12);
		const january = julianDayUT(2037, 1, 1, 12);

		const open = visit(november);
		const closing = visit(december);
		const following = visit(january);
		// The closing month also needs the start of the following year.
		expect([open.calls, closing.calls, following.calls]).toEqual([12, 13, 12]);
		expect(closing.sectors).not.toEqual(open.sectors);

		expect(visit(december)).toEqual({ sectors: closing.sectors, calls: 0 });
		expect(visit(november)).toEqual({ sectors: open.sectors, calls: 0 });
		expect(visit(december)).toEqual({ sectors: closing.sectors, calls: 0 });
		expect(visit(january)).toEqual({ sectors: following.sectors, calls: 0 });
	});
});

it('puts the Sun of 30 December 2026 in gate 58, the Rat and Tevet', () => {
	const moment = julianDayUT(2026, 12, 30, 12);
	const under = (layer: Layer) => at(ring(layer, { moment }), sun(moment)).map((s) => s.label);
	expect(under('gates')).toEqual(['Gates · 58']);
	expect(under('chinese')).toEqual(['Rat']);
	expect(under('hebrew')).toEqual(['Tevet']);
});

describe('the year cache', () => {
	it('reuses a year and separates years, zones, locales and zodiacs', () => {
		const calls = (options: Options) => {
			vi.mocked(bodyPosition).mockClear();
			ring('numerology', options);
			return vi.mocked(bodyPosition).mock.calls.length;
		};
		const moment = julianDayUT(2031, 2, 1, 12);
		expect(calls({ moment })).toBe(12);
		expect(calls({ moment: moment + 200 })).toBe(0);
		expect(calls({ moment: moment + 365 })).toBe(12);
		expect(calls({ moment, zone: 'Asia/Tokyo' })).toBe(12);
		expect(calls({ moment, locale: 'fr' })).toBe(12);
		expect(calls({ moment, chart: sidereal })).toBe(12);
		expect(calls({ moment })).toBe(0);
	});
});

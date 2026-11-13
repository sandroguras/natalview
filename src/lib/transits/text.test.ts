import { beforeAll, describe, expect, it } from 'vitest';
import { initEphemeris } from '$lib/astro/ephemeris';
import { noonJd, transitTestChart } from '$lib/astro/__fixtures__/transitChart';
import { TRANSIT_BODIES, transitSpans, type NatalTarget } from '$lib/astro/transits';
import type { AspectType } from '$lib/astro/types';
import { LOCALES, loadMessages } from '$lib/i18n';
import en from '$lib/i18n/messages/en';
import ru from '$lib/i18n/messages/ru';
import { dayMonth, dayMonthYear, fullDate, monthYear, meaningLine, relativeDay, spanKey, spanLine, transitName } from './text';

const ASPECTS: AspectType[] = ['conjunction', 'sextile', 'square', 'trine', 'opposition'];
const TARGETS: NatalTarget[] = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'asc', 'mc'];

beforeAll(async () => {
	await initEphemeris();
});

describe('English transit texts', () => {
	it('names a transit', () => {
		expect(transitName(en, 'uranus', 'conjunction', 'asc')).toBe('Uranus on your Ascendant');
		expect(transitName(en, 'saturn', 'square', 'sun')).toBe('Saturn squares your Sun');
	});

	it('says what a transit is about', () => {
		expect(meaningLine(en, 'uranus', 'asc')).toBe('sudden change in how you come across');
	});

	it('writes the Moon line with an ordinal house', () => {
		expect(en.sky.moonHouse('Capricorn', 8)).toBe('Moon in Capricorn, your 8th house');
		const ords = [1, 2, 3, 11, 12].map((h) => en.sky.moonHouse('X', h).replace('Moon in X, your ', '').replace(' house', ''));
		expect(ords).toEqual(['1st', '2nd', '3rd', '11th', '12th']);
	});

	it('writes dates and distances in time', () => {
		expect(dayMonthYear('en', new Date(Date.UTC(2027, 9, 21, 12)))).toBe('21 October 2027');
		expect(relativeDay('en', 0, 'Today')).toBe('Today');
		expect(relativeDay('en', 12, 'Today')).toBe('in 12 days');
		expect(relativeDay('en', -120, 'Today')).toBe('4 months ago');
	});

	it('writes a span with its next exact day', () => {
		const chart = transitTestChart();
		const span = transitSpans(chart, noonJd('2025-06-01'), noonJd('2028-12-31')).find(
			(s) => s.transit === 'uranus' && s.natal === 'asc' && s.type === 'conjunction'
		)!;
		expect(spanLine(en, 'en', span, noonJd('2026-11-13'))).toBe('Jul 2026 to Mar 2028 · exact 20 May');
		expect(spanLine(en, 'en', span, noonJd('2027-12-01'))).toBe('Jul 2026 to Mar 2028 · was exact 20 May');
	});
});

describe('one time zone for every date on screen', () => {
	it('names the same day in the heading and under the reading button', () => {
		// Near midnight UTC the visitor's own day may already differ from the UTC one.
		for (const h of [0, 1, 22, 23]) {
			const d = new Date(Date.UTC(2026, 10, 14, h, 30));
			const day = new Intl.DateTimeFormat('en-GB', { day: 'numeric' }).format(d);
			expect(fullDate('en', d)).toContain(` ${day} `);
			expect(dayMonthYear('en', d).startsWith(`${day} `)).toBe(true);
		}
	});
});

describe('exact days', () => {
	it('write the month in full, never a cut abbreviation', () => {
		const d = new Date(2026, 1, 23, 12);
		expect(dayMonth('ru', d)).toBe('23 февраля');
		expect(dayMonth('en', d)).toBe('23 February');
	});
});

describe('Russian', () => {
	it('puts the Moon in its sign and house the Russian way', () => {
		expect(ru.sky.moon('Козерог')).toBe('Луна в Козероге');
		expect(ru.sky.moonHouse('Козерог', 8)).toBe('Луна в Козероге, в твоём 8-м доме');
	});

	it('writes month and year without the "г." tail', () => {
		expect(monthYear('ru', new Date(2024, 4, 15))).toBe('май 2024');
		expect(monthYear('uk', new Date(2024, 4, 15))).not.toMatch(/р\.$/);
	});
});

describe('spanKey', () => {
	it('tells apart two passes of the same contact', () => {
		const a = { transit: 'pluto', natal: 'sun', type: 'square', start: 2461000.5, end: 2461100.5, exact: [] } as const;
		expect(spanKey(a)).not.toBe(spanKey({ ...a, start: 2461400.5 }));
	});
});

describe('every language', () => {
	it('has a clean sentence for every transit and meaning', async () => {
		for (const locale of LOCALES) {
			const m = await loadMessages(locale);
			for (const t of TRANSIT_BODIES) {
				for (const n of TARGETS) {
					const meaning = meaningLine(m, t, n);
					expect(meaning, `${locale} ${t} ${n}`).toBeTruthy();
					expect(meaning).not.toMatch(/—| – /);
					for (const a of ASPECTS) {
						const name = transitName(m, t, a, n);
						expect(name, `${locale} ${t} ${a} ${n}`).toBeTruthy();
						expect(name).not.toMatch(/—| – /);
					}
				}
			}
		}
	});
});

import { describe, expect, it } from 'vitest';
import { julianDayUT } from '$lib/astro/julian';
import { hourTarget, planetaryHours } from './planetaryHours';

const sunday = julianDayUT(2026, 3, 29, 6);
function events(start: number = sunday) {
	return [
		{ jd: start, rising: true },
		{ jd: start + 14 / 24, rising: false },
		{ jd: start + 1, rising: true },
		{ jd: start + 1.5, rising: false },
		{ jd: start + 2, rising: true }
	];
}
describe('planetary hours', () => {
	it('assigns daylight and night twelve equal parts each and continues the sequence through midnight', () => {
		const sky = events();
		const hours = planetaryHours(sky, sunday, 'Europe/London')!.hours;
		expect(hours).toHaveLength(24);
		expect(hours[0].planet).toBe('sun');
		expect(hours[12].planet).toBe('jupiter');
		expect(hours[11].end).toBe(sky[1].jd);
		expect(hours[23].end).toBe(sky[2].jd);
		for (const hour of hours) {
			const t = hourTarget(hour, sunday, sunday + 1)!;
			expect(planetaryHours(sky, t, 'Europe/London')?.current).toEqual(hour);
			expect(planetaryHours(sky, hour.end, 'Europe/London')?.current.number).toBe((hour.number % 24) + 1);
			expect((hour.end - hour.start) * 24).toBeCloseTo((hour.number <= 12 ? 14 : 10) / 12, 6);
		}
		expect(planetaryHours(sky, sunday + 1, 'Europe/London')?.current.planet).toBe('moon');
	});
	it('uses the civil weekday of local sunrise across the date line', () => {
		const rise = sunday - 10 / 24;
		expect(planetaryHours(events(rise), rise, 'Pacific/Kiritimati')?.current.planet).toBe('sun');
		expect(planetaryHours(events(rise), rise, 'UTC')?.current.planet).toBe('saturn');
	});
	it('rejects missing, duplicate and polar crossings', () => {
		const [a, b, c] = events();
		for (const list of [[], [a, b], [a, b, b, c], [a, b, { ...c, jd: c.jd + 1 }]]) {
			expect(planetaryHours(list, sunday, 'UTC')).toBeNull();
		}
	});
	it('clips hours to the accessible clock and disables subminute gaps', () => {
		const hour = { start: sunday + 10 / 86400, end: sunday + 30 / 86400 };
		expect(hourTarget(hour, sunday, sunday + 1)).toBeNull();
		expect(hourTarget({ ...hour, end: sunday + 1 }, sunday + 0.5, sunday + 1)).toBe(sunday + 0.5);
		expect(hourTarget({ ...hour, end: sunday + 1 }, sunday, sunday)).toBeNull();
	});
});

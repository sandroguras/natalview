import { beforeAll, expect, it } from 'vitest';
import { noonJd, transitTestChart } from '$lib/astro/__fixtures__/transitChart';
import { initEphemeris } from '$lib/astro/ephemeris';
import { buildChart, houseOf } from '$lib/astro/chart';
import { monthStart, toMinute } from '$lib/astro/profectionCursor';
import { SKY_UNTIL } from '$lib/astro/electionMinutes';
import { skyChanges } from './skyChanges';
import { changeMinute, upcomingChanges, blockStart, blockEnd, passMinute, upcomingPasses } from './dayWindow';
import { timingContacts } from './timingContacts';
import { skyPasses, type SkyPass } from './skyPasses';

beforeAll(async () => {
	await initEphemeris();
});
it.each(['tropical', 'sidereal-lahiri'] as const)(
	'lands each %s dashboard event on the correct wheel contact',
	(zodiac) => {
		const natal = transitTestChart(true, zodiac);
		const minute = noonJd('2026-12-30');
		const start = blockStart(minute);
		const passes = upcomingPasses(skyPasses(natal, start, blockEnd(start, SKY_UNTIL)), minute, SKY_UNTIL);
		expect(passes.length).toBeGreaterThan(0);
		for (const pass of passes) {
			const jdUT = monthStart(passMinute(pass.jd));
			expect(toMinute(jdUT)).toBe(toMinute(pass.jd));
			const contacts = timingContacts(natal, buildChart({ ...natal.input, jdUT }));
			const found = contacts.find(
				(c) => c.moving === pass.moving && c.natal === pass.natal && c.type === pass.type
			);
			expect(found?.orb).toBeLessThan(0.0002);
		}
	}
);
it('omits past, out-of-window and unreachable rounded minutes', () => {
	const event = (jd: number): SkyPass => ({ jd, moving: 'saturn', natal: 'sun', type: 'trine' });
	const t = SKY_UNTIL - 366;
	const boundary = Math.floor(t / 32) * 32;
	const rounded = event(boundary - 20 / 86400);
	expect(blockStart(boundary)).toBeLessThan(rounded.jd);
	expect(upcomingPasses([rounded], boundary, t + 365)).toEqual([rounded]);
	expect(upcomingPasses([event(t - 1), event(t), event(t + 365)], t, SKY_UNTIL)).toEqual([event(t)]);
	expect(upcomingPasses([event(SKY_UNTIL - 0.25 / 1440)], t + 2, SKY_UNTIL)).toEqual([]);
	expect(upcomingPasses([event(t + 1)], t, t + 0.5)).toEqual([]);
});

it.each(['tropical', 'sidereal-lahiri'] as const)('lands on the new %s house and motion state', (zodiac) => {
	const chart = transitTestChart(true, zodiac);
	const moment = noonJd('2026-12-30');
	const start = blockStart(moment);
	const events = upcomingChanges(skyChanges(chart, start, blockEnd(start, SKY_UNTIL)), moment, SKY_UNTIL);
	expect(events.some((e) => e.kind === 'house')).toBe(true);
	expect(events.some((e) => e.kind === 'station')).toBe(true);
	for (const event of events) {
		const jdUT = changeMinute(event.jd);
		const point = buildChart({ ...chart.input, jdUT, timeKnown: false }).points.find((p) => p.id === event.moving);
		if (!point || !chart.cusps) throw new Error('Missing test chart position');
		expect(point.retrograde).toBe(event.retrograde);
		if (event.kind === 'house') expect(houseOf(point.lon, chart.cusps)).toBe(event.house);
		expect(upcomingChanges(events, jdUT, SKY_UNTIL)).toContain(event);
		expect(upcomingChanges(events, jdUT + 1 / 1440, SKY_UNTIL)).not.toContain(event);
	}
});
it('retains a change just inside the first minute of a new cache block', () => {
	const moment = Math.floor(SKY_UNTIL / 32) * 32 - 32;
	const event = { kind: 'station', moving: 'mars', retrograde: true, jd: moment - 55 / 86400 } as const;
	expect(blockStart(moment)).toBeLessThan(event.jd);
	expect(changeMinute(event.jd)).toBe(moment);
	expect(upcomingChanges([event], moment, moment)).toEqual([event]);
	expect(upcomingChanges([event], moment - 1, moment - 1 / 1440)).toEqual([]);
});

import { beforeAll, expect, it } from 'vitest';
import { noonJd, transitTestChart } from '$lib/astro/__fixtures__/transitChart';
import { initEphemeris } from '$lib/astro/ephemeris';
import { buildChart } from '$lib/astro/chart';
import { monthStart, toMinute } from '$lib/astro/profectionCursor';
import { SKY_UNTIL } from '$lib/astro/electionMinutes';
import { blockStart, blockEnd, passMinute, upcomingPasses } from './dayWindow';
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

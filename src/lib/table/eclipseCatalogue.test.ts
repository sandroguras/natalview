import { beforeAll, expect, it } from 'vitest';
import { noonJd, transitTestChart } from '$lib/astro/__fixtures__/transitChart';
import { initEphemeris, deltaTSeconds } from '$lib/astro/ephemeris';
import { skyEclipses } from './skyEclipses';

// Fred Espenak & Jean Meeus, NASA/GSFC Five Millennium Catalogs. Greatest eclipse, dynamical time.
// https://eclipse.gsfc.nasa.gov/SEcat5/SE2001-2100.html
// https://eclipse.gsfc.nasa.gov/LEcat5/LE2001-2100.html
const catalogue = {
	2026: [
		['02-17', '12:13:06', 'sun', 'annular'],
		['03-03', '11:34:52', 'moon', 'total'],
		['08-12', '17:47:06', 'sun', 'total'],
		['08-28', '04:14:04', 'moon', 'partial']
	],
	2027: [
		['02-06', '16:00:48', 'sun', 'annular'],
		['02-20', '23:14:06', 'moon', 'penumbral'],
		['07-18', '16:04:09', 'moon', 'penumbral'],
		['08-02', '10:07:50', 'sun', 'total'],
		['08-17', '07:14:59', 'moon', 'penumbral']
	]
};
beforeAll(async () => {
	await initEphemeris();
});
it.each([2026, 2027] as const)('matches NASA eclipse sequence and greatest eclipse times in %i', (year) => {
	const start = noonJd(year + '-01-01') - 0.5;
	const events = skyEclipses(transitTestChart(), start, start + 365);
	expect(events).toHaveLength(catalogue[year].length);
	for (const [i, [date, time, moving, kind]] of catalogue[year].entries()) {
		const event = events[i];
		expect(event).toMatchObject({ moving, kind });
		const expectedTT = Date.parse(year + '-' + date + 'T' + time + 'Z') / 86400000 + 2440587.5;
		const delta = (event.jd - expectedTT) * 86400 + deltaTSeconds(event.jd);
		expect(Math.abs(delta), date).toBeLessThan(60);
	}
});

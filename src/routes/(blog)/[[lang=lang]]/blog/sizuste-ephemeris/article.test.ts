import { existsSync } from 'node:fs';
import { beforeAll, expect, it } from 'vitest';
import { buildChart } from '$lib/astro/chart';
import { initEphemeris } from '$lib/astro/ephemeris';
import { julianDayUT } from '$lib/astro/julian';
import { DEFAULT_SETTINGS } from '$lib/astro/types';
import { LOCALES } from '$lib/i18n/locales';
import { copies, sizusteGuide } from './article';

beforeAll(async () => {
	await initEphemeris();
});

it('reproduces the London Moon signs with default settings', () => {
	// London was on GMT on 2 January 2000.
	for (const [hour, sign] of [
		[20, 7],
		[23, 8]
	] as const) {
		const chart = buildChart({
			jdUT: julianDayUT(2000, 1, 2, hour),
			lat: 51.5074,
			lon: -0.1278,
			timeKnown: true,
			settings: DEFAULT_SETTINGS
		});
		expect(Math.floor(chart.points[1].lon / 30)).toBe(sign);
	}
});

it.each(LOCALES)('publishes the example and a localized card in %s', (locale) => {
	const guide = sizusteGuide(locale);
	expect(existsSync('static' + guide.image)).toBe(true);
	expect(guide.title.length).toBeLessThanOrEqual(60);
	expect(guide.social.length).toBeLessThanOrEqual(125);
	expect(guide.description.length).toBeLessThanOrEqual(160);
	expect(copies[locale].example).toMatch(/20:00.*23:00/);
	expect(copies[locale].reuse).toContain('GPLv3');
});

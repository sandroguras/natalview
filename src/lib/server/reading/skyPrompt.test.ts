import { beforeAll, describe, expect, it } from 'vitest';
import { initEphemeris } from '$lib/astro/ephemeris';
import { RULE_NO_LONG_DASHES, buildPrompt } from './prompt';
import { SKY_READING_SCHEMA } from './schema';
import { buildSkyPrompt } from './skyPrompt';
import { skyFixture } from './skyFixture';

beforeAll(async () => {
	await initEphemeris();
});

describe('buildSkyPrompt', () => {
	it('asks for a shorter reading of the day in the visitor’s language', () => {
		const p = buildSkyPrompt(skyFixture(true, 'love', 'ru'));
		expect(p.system).toContain('4 or 5 sections');
		expect(p.system).toContain('Write the whole reading in Russian');
		expect(p.system).toContain('love');
		expect(p.schema).toBe(SKY_READING_SCHEMA);
	});

	it('gives the natal chart, the day’s sky and the transits, with no calendar date', () => {
		const p = buildSkyPrompt(skyFixture());
		expect(p.user).toContain('NATAL CHART');
		expect(p.user).toContain('SKY ON THIS DAY');
		expect(p.user).toContain('ACTIVE TRANSITS');
		expect(p.user).toContain('Uranus conjunction ASC');
		expect(p.system + p.user).not.toMatch(/20\d\d/);
		// The shared rule against long dashes quotes them; nothing else may contain one.
		expect((p.system + p.user).replace(RULE_NO_LONG_DASHES, '')).not.toMatch(/—|–/);
	});

	it('names the day relative to today', () => {
		const today = skyFixture();
		expect(buildSkyPrompt(today).user).toContain('The day: today');
		const later = { ...today, sky: { ...today.sky, daysFromToday: 40 } };
		expect(buildSkyPrompt(later).user).toContain('The day: in 40 days');
	});

	it('keeps houses, the Ascendant and the Moon out without a birth time', () => {
		const p = buildSkyPrompt(skyFixture(false));
		expect(p.system).toContain('birth time is unknown');
		expect(p.user).not.toContain('natal house');
	});

	it('is refused by the natal prompt builder', () => {
		expect(() => buildPrompt(skyFixture())).toThrow();
	});
});

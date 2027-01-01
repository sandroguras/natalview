import { existsSync } from 'node:fs';
import { expect, it } from 'vitest';
import { LOCALES } from '$lib/i18n/locales';
import { copies, sizusteGuide } from './article';

it.each(LOCALES)('publishes localized metadata and a card in %s', (locale) => {
	const guide = sizusteGuide(locale);
	expect(existsSync('static' + guide.image)).toBe(true);
	expect(guide.title.length).toBeLessThanOrEqual(60);
	expect(guide.heading.length).toBeLessThanOrEqual(60);
	expect(guide.social.length).toBeLessThanOrEqual(125);
	expect(guide.description.length).toBeLessThanOrEqual(160);
});

it.each(LOCALES)('keeps the benchmark figures and license consistent in %s', (locale) => {
	const copy = copies[locale];
	expect(copy.name).toContain('სიზუსტე');
	expect(copy.comparison).toContain('JPL Horizons');
	expect(copy.sample).toMatch(/7[., ]395/);
	expect(copy.sample).toContain('15');
	expect(copy.median).toMatch(/0[.,]00242/);
	expect(copy.scale).toMatch(/3[., ]600/);
	expect(copy.scale).toMatch(/0[.,]064/);
	expect(copy.caveat).toContain('JPL');
	expect(copy.license).toContain('GNU GPLv3');
});

it.each(LOCALES)('links all four tools in the %s article', (locale) => {
	const links = copies[locale].tools.filter((part) => typeof part !== 'string');
	expect(links.map((link) => link.page).sort()).toEqual(['compatibility', 'home', 'vedic', 'workspace']);
	for (const link of links) expect(link.label.trim()).not.toBe('');
});

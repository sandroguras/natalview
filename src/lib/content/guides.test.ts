import { existsSync, readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { buildChart } from '$lib/astro/chart';
import { initEphemeris } from '$lib/astro/ephemeris';
import { julianDayUT } from '$lib/astro/julian';
import { DEFAULT_SETTINGS } from '$lib/astro/types';
import { buildAiText } from '$lib/export/aiText';
import en from '$lib/i18n/messages/en';
import { AI_GUIDE, AI_GUIDE_SAMPLE, AI_GUIDE_TEST, BLOG, GUIDES, articleJsonLd } from './guides';

/** The file a reader gets for the guide's invented person: Lisbon as picked from the site's own list, default settings. */
let file: string[];
beforeAll(async () => {
	await initEphemeris();
	const { rows }: { rows: [number, string, string, string, number, number][] } = JSON.parse(
		readFileSync('static/data/places/006c.json', 'utf8')
	);
	const [, , , , lat, lon] = rows.find(([id]) => id === 2267057)!;
	const jdUT = julianDayUT(1992, 6, 3, 6 + 40 / 60);
	const chart = buildChart({ jdUT, lat, lon, timeKnown: true, settings: DEFAULT_SETTINGS });
	file = buildAiText(chart, { time: '07:40' }, 'personality', en).split('\n');
});

describe('guides', () => {
	for (const g of [BLOG, ...GUIDES]) {
		it(`${g.path} has a page, and a title and description that fit in search results`, () => {
			expect(existsSync(`src/routes${g.path}+page.svelte`)).toBe(true);
			expect(g.title.length).toBeGreaterThanOrEqual(50);
			expect(g.title.length).toBeLessThanOrEqual(60);
			expect(g.social.length).toBeGreaterThanOrEqual(80);
			expect(g.social.length).toBeLessThanOrEqual(125);
			expect(existsSync('static' + g.image)).toBe(true);
			expect(g.description.length).toBeGreaterThanOrEqual(120);
			expect(g.description.length).toBeLessThanOrEqual(160);
		});
	}
	it('lists the newest first, each with the day it came out', () => {
		const days = GUIDES.map((g) => g.published);
		for (const d of days) expect(d).toMatch(/^\d{4}-\d{2}-\d{2}$/);
		expect([...days].sort().reverse()).toEqual(days);
	});
	it('gives search engines the article, with no text able to close the script tag', () => {
		const json = articleJsonLd({ ...AI_GUIDE, heading: 'A </script> b' }, { name: 'S', url: 'https://s.test' });
		expect(json).not.toContain('<');
		expect(JSON.parse(json)).toMatchObject({
			'@type': 'Article',
			headline: 'A </script> b',
			mainEntityOfPage: 'https://s.test/guides/birth-chart-chatgpt/'
		});
	});
});

describe('the birth chart and AI guide', () => {
	it('shows lines of the real file, in their order', () => {
		let at = -1;
		for (const line of AI_GUIDE_SAMPLE.split('\n').filter((l) => l && l !== '...')) {
			at = file.indexOf(line, at + 1);
			expect(at, line).toBeGreaterThan(-1);
		}
	});
	it('compares with the calculated chart, rounded to whole degrees', () => {
		const rounded = (name: string) => {
			const found = file.join('\n').match(new RegExp(`(?:^|\\| )${name} +(\\d+)°(\\d+)' (\\w+)`, 'm'))!;
			return `${Math.round(+found[1] + +found[2] / 60)}° ${found[3]}`;
		};
		const inFile: Record<string, string> = { Rising: 'ASC', Midheaven: 'MC' };
		for (const row of AI_GUIDE_TEST) {
			expect(row.calculated, row.point).toBe(rounded(inFile[row.point] ?? row.point));
			const sign = (v: string) => v.split(' ')[1];
			expect(!!row.wrong, row.point).toBe(sign(row.memory) !== sign(row.calculated));
		}
		expect(AI_GUIDE_TEST.filter((r) => r.wrong)).toHaveLength(5);
	});
});

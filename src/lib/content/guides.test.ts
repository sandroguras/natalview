import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { AI_GUIDE, AI_GUIDE_SAMPLE, AI_GUIDE_TEST, GUIDES, articleJsonLd } from './guides';

/** The file the site really makes for the guide's invented person (recorded, and checked in aiText.test.ts). */
const file = readFileSync('src/lib/i18n/__fixtures__/ai-personality.en.txt', 'utf8').split('\n');

describe('guides', () => {
	for (const g of GUIDES) {
		it(`${g.path} has a page, and a title and description that fit in search results`, () => {
			expect(existsSync(`src/routes${g.path}+page.svelte`)).toBe(true);
			expect(g.title.length).toBeLessThanOrEqual(65);
			expect(g.description.length).toBeLessThanOrEqual(160);
			expect(g.published).toMatch(/^\d{4}-\d{2}-\d{2}$/);
		});
	}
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

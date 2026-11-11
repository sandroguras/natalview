import { describe, expect, it } from 'vitest';
import { pairFixture } from '../astro/__fixtures__/pair';
import { wheelLines } from '../wheel/aspectLines';
import { fingerprintSvg } from './svg';

const count = (s: string, re: RegExp) => (s.match(re) ?? []).length;
const opts = { size: 512, theme: 'light', wordmark: false } as const;

describe('fingerprintSvg', () => {
	it('one line per wheel line', async () => {
		const { pairA } = await pairFixture();
		expect(count(fingerprintSvg(pairA, opts), /<line\b/g)).toBe(wheelLines(pairA).length);
	});

	it('dotted lines', async () => {
		const { pairA } = await pairFixture();
		const dotted = wheelLines(pairA).filter((l) => l.dotted).length;
		expect(dotted).toBeGreaterThan(0);
		const svg = fingerprintSvg(pairA, opts);
		expect(count(svg, /stroke-dasharray=/g)).toBe(dotted);
		expect(count(svg, /stroke-dasharray="0\.1 9"/g)).toBe(dotted);
	});

	it('no text but the wordmark', async () => {
		const { pairA } = await pairFixture();
		expect(fingerprintSvg(pairA, opts)).not.toContain('<text');
		const marked = fingerprintSvg(pairA, { ...opts, wordmark: true });
		expect(count(marked, /<text\b/g)).toBe(1);
		expect(marked.match(/<text\b[\s\S]*<\/text>/)![0].replace(/<[^>]+>/g, '')).toBe('natalview.com');
	});

	it('themes differ', async () => {
		const { pairA } = await pairFixture();
		const light = fingerprintSvg(pairA, { ...opts, theme: 'light' });
		const dark = fingerprintSvg(pairA, { ...opts, theme: 'dark' });
		expect(light).toContain('fill="#ffffff"');
		expect(light).toContain('#1d6a78');
		expect(light).toContain('#b5381d');
		expect(dark).toContain('fill="#0c0a12"');
		expect(dark).toContain('#6fb4c4');
		expect(dark).toContain('#e5714c');
		expect(dark).not.toContain('#ffffff');
	});

	it('size', async () => {
		const { pairA } = await pairFixture();
		const root = fingerprintSvg(pairA, { ...opts, size: 640 }).match(/<svg\b[^>]*>/)![0];
		expect(root).toContain('width="640"');
		expect(root).toContain('height="640"');
		expect(root).toContain('viewBox="0 0 1000 1000"');
	});

	it('stands alone: colours resolved, no stylesheet, and a chart without a birth time works', async () => {
		const { pairA, pairBNoTime } = await pairFixture();
		for (const chart of [pairA, pairBNoTime]) {
			const svg = fingerprintSvg(chart, { ...opts, wordmark: true });
			expect(svg).toMatch(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
			expect(svg).not.toContain('var(');
			expect(svg).not.toContain('NaN');
			expect(count(svg, /<line\b/g)).toBe(wheelLines(chart).length);
		}
	});
});

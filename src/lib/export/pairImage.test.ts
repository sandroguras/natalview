import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import en from '$lib/i18n/messages/en';
import { findCrossAspects } from '$lib/astro/synastry';
import { pairFixture, type PairFixture } from '$lib/astro/__fixtures__/pair';
import { closestContacts, contactText, pairLabels } from '$lib/content/pair';
import { FIX_WHEEL } from '$lib/i18n/__fixtures__/inputs';
import { IMAGE_WIDTH, INSTAGRAM_SIZE, LIGHT_COLORS } from './chartImage';
import { buildPairInstagramSvg, buildPairSvg, pairImageFilename } from './pairImage';

const fixture = (name: string) => readFileSync(`src/lib/i18n/__fixtures__/${name}`, 'utf8');
let fx: PairFixture;
const build = (b = 'pairB' as 'pairB' | 'pairBNoTime') => {
	const cross = findCrossAspects(fx.pairA, fx[b]);
	const labels = pairLabels(fx.pairA, fx[b], en);
	return { cross, labels };
};

beforeAll(async () => {
	fx = await pairFixture();
});

describe('buildPairSvg', () => {
	it('is 1200 wide and holds the title, the pair, both wheels, both Big Threes, the closest three, settings and footer', () => {
		const { cross, labels } = build();
		const { svg, width } = buildPairSvg(fx.pairA, fx.pairB, FIX_WHEEL, FIX_WHEEL, cross, labels, LIGHT_COLORS, en, 'en');
		expect(width).toBe(IMAGE_WIDTH);
		expect(svg).toContain(en.pair.imageTitle);
		expect(svg).toContain(labels.pair);
		expect(svg.match(/viewBox="0 0 1000 1000"/g)).toHaveLength(2);
		for (const c of closestContacts(cross, 'love')) expect(svg).toContain(contactText(c, labels, en));
		expect(svg).toContain('Zodiac: Tropical');
		expect(svg).toContain(en.image.footer);
		expect(svg).not.toContain('%');
		expect(svg).not.toContain('var(--');
	});
	it('prints no birth dates, times or places', () => {
		const { cross, labels } = build();
		for (const svg of [
			buildPairSvg(fx.pairA, fx.pairB, FIX_WHEEL, FIX_WHEEL, cross, labels, LIGHT_COLORS, en, 'en').svg,
			buildPairInstagramSvg(fx.pairA, fx.pairB, FIX_WHEEL, FIX_WHEEL, cross, labels, LIGHT_COLORS, en, 'en').svg
		]) {
			for (const s of ['1979', '1992', '14:30', '07:40', 'Kyiv', 'Lisbon']) expect(svg).not.toContain(s);
		}
	});
	it("says 'time unknown' in the Rising cell of a person without a birth time", () => {
		const { cross, labels } = build('pairBNoTime');
		const { svg } = buildPairSvg(fx.pairA, fx.pairBNoTime, FIX_WHEEL, FIX_WHEEL, cross, labels, LIGHT_COLORS, en, 'en');
		expect(svg).toContain(en.pair.timeUnknownCell);
		const known = buildPairSvg(fx.pairA, fx.pairB, FIX_WHEEL, FIX_WHEEL, build().cross, build().labels, LIGHT_COLORS, en, 'en').svg;
		expect(known).not.toContain(en.pair.timeUnknownCell);
	});
	it('numbers two people with the same Sun sign', () => {
		const labels = pairLabels(fx.pairA, fx.pairA, en);
		const { svg } = buildPairSvg(fx.pairA, fx.pairA, FIX_WHEEL, FIX_WHEEL, [], labels, LIGHT_COLORS, en, 'en');
		expect(svg).toContain('Leo 1');
		expect(svg).toContain('Leo 2');
	});
	it('uses the Japanese font stack for Japanese', async () => {
		const ja = (await import('$lib/i18n/messages/ja')).default;
		const { cross } = build();
		const { svg } = buildPairSvg(fx.pairA, fx.pairB, FIX_WHEEL, FIX_WHEEL, cross, pairLabels(fx.pairA, fx.pairB, ja), LIGHT_COLORS, ja, 'ja');
		expect(svg).toContain('Hiragino Sans');
	});
	it('keeps every line inside the sheet in every language', async () => {
		const { cross } = build();
		for (const code of ['ru', 'de', 'uk', 'pl', 'fr', 'tr']) {
			const msg = (await import(`$lib/i18n/messages/${code}.ts`)).default;
			const { svg, width } = buildPairSvg(fx.pairA, fx.pairB, FIX_WHEEL, FIX_WHEEL, cross, pairLabels(fx.pairA, fx.pairB, msg), LIGHT_COLORS, msg, code as 'ru');
			for (const m of svg.matchAll(/<text x="([\d.]+)"/g)) expect(Number(m[1])).toBeLessThan(width);
		}
	});
	it('matches the English fixture', () => {
		const { cross, labels } = build();
		expect(buildPairSvg(fx.pairA, fx.pairB, FIX_WHEEL, FIX_WHEEL, cross, labels, LIGHT_COLORS, en, 'en').svg).toBe(fixture('pair-image.en.svg'));
	});
});

describe('buildPairInstagramSvg', () => {
	it('is 1080 by 1350 with the title, pair, two wheels and Big Threes, and no contacts', () => {
		const { cross, labels } = build();
		const { svg, width, height } = buildPairInstagramSvg(fx.pairA, fx.pairB, FIX_WHEEL, FIX_WHEEL, cross, labels, LIGHT_COLORS, en, 'en');
		expect([width, height]).toEqual([INSTAGRAM_SIZE.width, INSTAGRAM_SIZE.height]);
		expect(svg).toContain(en.pair.imageTitle);
		expect(svg).toContain(labels.pair);
		expect(svg.match(/viewBox="0 0 1000 1000"/g)).toHaveLength(2);
		expect(svg).toContain(en.result.rising);
		expect(svg).not.toContain('%');
		expect(svg).not.toContain('var(--');
		for (const c of closestContacts(cross, 'love')) expect(svg).not.toContain(contactText(c, labels, en));
	});
	it('matches the English fixture', () => {
		const { cross, labels } = build();
		expect(buildPairInstagramSvg(fx.pairA, fx.pairB, FIX_WHEEL, FIX_WHEEL, cross, labels, LIGHT_COLORS, en, 'en').svg).toBe(fixture('pair-image-instagram.en.svg'));
	});
});

describe('pairImageFilename', () => {
	it('names the file by both dates', () => {
		expect(pairImageFilename(fx.metaA, fx.metaB)).toBe('natal-pair-1979-08-23-1992-06-03.png');
		expect(pairImageFilename(fx.metaA, fx.metaB, 'instagram')).toBe('natal-pair-1979-08-23-1992-06-03-instagram.png');
	});
});

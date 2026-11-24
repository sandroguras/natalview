import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import en from '$lib/i18n/messages/en';
import { findCrossAspects } from '$lib/astro/synastry';
import { pairFixture, type PairFixture } from '$lib/astro/__fixtures__/pair';
import { closestContacts, contactText, pairLabels } from '$lib/content/pair';
import { FIX_WHEEL } from '$lib/i18n/__fixtures__/inputs';
import { formatDegMin, formatOrb } from '$lib/astro/format';
import { IMAGE_WIDTH, INSTAGRAM_SIZE, LIGHT_COLORS, esc, textWidth } from './chartImage';
import { buildPairInstagramSvg, buildPairPages, buildPairSvg, pairImageFilename } from './pairImage';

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
	it('is 1200 wide and holds the title, both wheels, both people\'s chips and Big Threes, all the tables, settings and footer', () => {
		const { cross, labels } = build();
		const { svg, width, height } = buildPairSvg(fx.pairA, fx.pairB, { a: fx.metaA, b: fx.metaB }, FIX_WHEEL, FIX_WHEEL, cross, labels, LIGHT_COLORS, en, 'en');
		expect(width).toBe(IMAGE_WIDTH);
		expect(Number.isInteger(height)).toBe(true);
		expect(svg).toContain(en.pair.imageTitle);
		expect(svg).toContain(esc(labels.a));
		expect(svg).toContain(esc(labels.b));
		expect(svg.match(/viewBox="0 0 1000 1000"/g)).toHaveLength(2);
		// The aspects between the charts, every one with its orb, under their title.
		expect(svg).toContain(en.pair.crossTitle);
		for (const c of cross) expect(svg).toContain(`>${c.approx ? '≈ ' : ''}${formatOrb(c.orb)}</text>`);
		// Each person's chart data, positions included.
		expect(svg).toContain(esc(en.pair.chartDataOf(labels.a)));
		expect(svg).toContain(esc(en.pair.chartDataOf(labels.b)));
		for (const p of [...fx.pairA.points, ...fx.pairB.points]) expect(svg).toContain(formatDegMin(p.lon));
		expect(svg).toContain('Zodiac: Tropical');
		expect(svg).toContain(en.image.footer);
		expect(svg).not.toContain('%');
		expect(svg).not.toContain('var(--');
	});
	it('prints each person\'s date, time and place in the tall picture only, never on Instagram', () => {
		const { cross, labels } = build();
		const tall = buildPairSvg(fx.pairA, fx.pairB, { a: fx.metaA, b: fx.metaB }, FIX_WHEEL, FIX_WHEEL, cross, labels, LIGHT_COLORS, en, 'en').svg;
		for (const s of ['1979', '1992', '14:30', '07:40', esc(fx.metaA.placeLabel), esc(fx.metaB.placeLabel), 'UTC+03:00', 'UTC+01:00']) expect(tall).toContain(s);
		// The first person's lines over the left wheel, the second person's over the right wheel's top-left corner,
		// in the middle of the sheet: the top-right corner stays free for the site's label.
		expect(tall).toMatch(/<text x="20" y="80"[^>]*>[^<]*1979/);
		expect(tall).toMatch(/<text x="620" y="80"[^>]*>[^<]*1992/);
		expect(tall).not.toMatch(/text-anchor="end"[^>]*>[^<]*1992/);
		const insta = buildPairInstagramSvg(fx.pairA, fx.pairB, FIX_WHEEL, FIX_WHEEL, cross, labels, LIGHT_COLORS, en, 'en').svg;
		for (const s of ['1979', '1992', '14:30', '07:40', 'Kyiv', 'Lisbon']) expect(insta).not.toContain(s);
	});
	it("says 'time unknown' in the Rising cell of a person without a birth time", () => {
		const { cross, labels } = build('pairBNoTime');
		const { svg } = buildPairSvg(fx.pairA, fx.pairBNoTime, { a: fx.metaA, b: fx.metaBNoTime }, FIX_WHEEL, FIX_WHEEL, cross, labels, LIGHT_COLORS, en, 'en');
		expect(svg).toContain(en.pair.timeUnknownCell);
		const known = buildPairSvg(fx.pairA, fx.pairB, { a: fx.metaA, b: fx.metaB }, FIX_WHEEL, FIX_WHEEL, build().cross, build().labels, LIGHT_COLORS, en, 'en').svg;
		expect(known).not.toContain(en.pair.timeUnknownCell);
	});
	it('says so when the charts make no aspects', () => {
		const labels = pairLabels(fx.pairA, fx.pairB, en);
		const { svg } = buildPairSvg(fx.pairA, fx.pairB, { a: fx.metaA, b: fx.metaB }, FIX_WHEEL, FIX_WHEEL, [], labels, LIGHT_COLORS, en, 'en');
		expect(svg).toContain(en.pair.noContacts);
	});
	it('numbers two people with the same Sun sign', () => {
		const labels = pairLabels(fx.pairA, fx.pairA, en);
		const { svg } = buildPairSvg(fx.pairA, fx.pairA, { a: fx.metaA, b: fx.metaA }, FIX_WHEEL, FIX_WHEEL, [], labels, LIGHT_COLORS, en, 'en');
		expect(svg).toContain('Leo 1');
		expect(svg).toContain('Leo 2');
	});
	it('uses the Japanese font stack for Japanese', async () => {
		const ja = (await import('$lib/i18n/messages/ja')).default;
		const { cross } = build();
		const { svg } = buildPairSvg(fx.pairA, fx.pairB, { a: fx.metaA, b: fx.metaB }, FIX_WHEEL, FIX_WHEEL, cross, pairLabels(fx.pairA, fx.pairB, ja), LIGHT_COLORS, ja, 'ja');
		expect(svg).toContain('Hiragino Sans');
	});
	it('keeps every line inside the sheet in en, de and ru, on both pictures', async () => {
		const { cross } = build();
		for (const code of ['en', 'de', 'ru'] as const) {
			const msg = (await import(`$lib/i18n/messages/${code}.ts`)).default;
			const labels = pairLabels(fx.pairA, fx.pairB, msg);
			const pictures = [
				buildPairSvg(fx.pairA, fx.pairB, { a: fx.metaA, b: fx.metaB }, FIX_WHEEL, FIX_WHEEL, cross, labels, LIGHT_COLORS, msg, code),
				buildPairInstagramSvg(fx.pairA, fx.pairB, FIX_WHEEL, FIX_WHEEL, cross, labels, LIGHT_COLORS, msg, code)
			];
			for (const { svg, width } of pictures) {
				for (const t of svg.matchAll(/<text x="([\d.]+)"([^>]*)>(.*?)<\/text>/g)) {
					const size = Number(/font-size="([\d.]+)"/.exec(t[2])![1]);
					const serif = t[2].includes('Cormorant');
					const body = t[3].replace(/<[^>]+>/g, '').replace(/&amp;|&lt;|&gt;|&quot;/g, '&');
					const w = textWidth(body, size, serif);
					const x = Number(t[1]);
					const anchor = /text-anchor="(\w+)"/.exec(t[2])?.[1];
					const [lo, hi] = anchor === 'middle' ? [x - w / 2, x + w / 2] : anchor === 'end' ? [x - w, x] : [x, x + w];
					expect(lo, `${code} ${body}`).toBeGreaterThanOrEqual(0);
					expect(hi, `${code} ${body}`).toBeLessThanOrEqual(width);
				}
			}
		}
	});
	it('shows long saved names whole: the chips shrink first, and a header chip takes the column header\'s room', () => {
		const cross = findCrossAspects(fx.pairA, fx.pairB);
		const labels = pairLabels(fx.pairA, fx.pairB, en, { a: 'Alexandra Konstantinova', b: 'Maximilian' });
		const { svg } = buildPairSvg(fx.pairA, fx.pairB, { a: fx.metaA, b: fx.metaB }, FIX_WHEEL, FIX_WHEEL, cross, labels, LIGHT_COLORS, en, 'en');
		expect(svg).not.toContain('…');
		// Under the wheels, the whole label; in the aspects' header, the name alone beside the sign's glyph.
		expect(svg).toContain(`</tspan> ${labels.a}</text>`);
		expect(svg).toContain('</tspan> Alexandra Konstantinova</text>');
		expect(svg).toContain('</tspan> Maximilian</text>');
		// The long name took the "Aspect" header's place; the short one left "Orb" where it was.
		expect(svg).not.toContain('>ASPECT<');
		expect(svg).toContain('>ORB<');
		const insta = buildPairInstagramSvg(fx.pairA, fx.pairB, FIX_WHEEL, FIX_WHEEL, cross, labels, LIGHT_COLORS, en, 'en').svg;
		expect(insta).toContain(`>${labels.pair}</text>`);
		expect(insta).toContain(`</tspan> ${labels.a}</text>`);
	});
	it('keeps a long name whole in the Instagram chips in every language, both chips at one size', async () => {
		const cross = findCrossAspects(fx.pairA, fx.pairB);
		for (const code of ['en', 'ru', 'de', 'uk', 'pl', 'fr', 'ja'] as const) {
			const m = (await import(`$lib/i18n/messages/${code}.ts`)).default as typeof en;
			const labels = pairLabels(fx.pairA, fx.pairB, m, { a: 'Alexandra Konstantinova', b: 'Maximilian' });
			const insta = buildPairInstagramSvg(fx.pairA, fx.pairB, FIX_WHEEL, FIX_WHEEL, cross, labels, LIGHT_COLORS, m, code).svg;
			// The whole name in a chip, with or without the sign's name before it; nothing cut.
			expect(insta, code).toMatch(/<\/tspan> [^<…]*Alexandra Konstantinova[)）]?<\/text>/);
			const sizes = [...insta.matchAll(/font-size="(\d+)" dominant-baseline="central" text-anchor="middle" fill="[^"]+"><tspan/g)].map((x) => x[1]);
			expect(new Set(sizes.slice(0, 2)).size, code).toBe(1);
		}
	});
	it('calls the visitor "You" in the aspects\' header', () => {
		const cross = findCrossAspects(fx.pairA, fx.pairB);
		const labels = pairLabels(fx.pairA, fx.pairB, en, { a: 'You', b: null });
		const { svg } = buildPairSvg(fx.pairA, fx.pairB, { a: fx.metaA, b: fx.metaB }, FIX_WHEEL, FIX_WHEEL, cross, labels, LIGHT_COLORS, en, 'en');
		expect(svg).toContain('</tspan> You</text>');
		expect(svg).toContain('</tspan> Gemini</text>');
		expect(svg).toContain('>ASPECT<');
	});
	it('matches the English fixture', () => {
		const { cross, labels } = build();
		expect(buildPairSvg(fx.pairA, fx.pairB, { a: fx.metaA, b: fx.metaB }, FIX_WHEEL, FIX_WHEEL, cross, labels, LIGHT_COLORS, en, 'en').svg).toBe(fixture('pair-image.en.svg'));
	});
});

describe('buildPairPages', () => {
	const pages = (b: 'pairB' | 'pairBNoTime' = 'pairB', msg = en, code: 'en' | 'de' | 'ru' = 'en') => {
		const cross = findCrossAspects(fx.pairA, fx[b]);
		const labels = pairLabels(fx.pairA, fx[b], msg);
		const metaB = b === 'pairB' ? fx.metaB : fx.metaBNoTime;
		return { cross, labels, list: buildPairPages(fx.pairA, fx[b], { a: fx.metaA, b: metaB }, FIX_WHEEL, FIX_WHEEL, cross, labels, LIGHT_COLORS, msg, code) };
	};
	it('cuts the pair into four numbered pages, none taller than 4:5, so a messenger keeps them readable', () => {
		const { list } = pages();
		expect(list).toHaveLength(4);
		list.forEach((p, i) => {
			expect(p.width).toBe(IMAGE_WIDTH);
			expect(Number.isInteger(p.height)).toBe(true);
			expect(p.height).toBeLessThanOrEqual((p.width * 5) / 4);
			expect(p.svg).toContain(`>${i + 1} / 4</text>`);
			expect(p.svg).toContain(en.image.footer);
			expect(p.svg).not.toContain('var(--');
		});
	});
	it('puts the wheels and Big Three first, then the aspects between the charts, then each person', () => {
		const { cross, labels, list } = pages();
		const [head, between, tableA, tableB] = list.map((p) => p.svg);
		expect(head.match(/viewBox="0 0 1000 1000"/g)).toHaveLength(2);
		expect(head).toContain(en.pair.imageTitle);
		expect(head).toContain(en.result.rising);
		expect(between).toContain(en.pair.crossTitle);
		for (const c of cross) expect(between).toContain(`>${c.approx ? '≈ ' : ''}${formatOrb(c.orb)}</text>`);
		expect(tableA).toContain(esc(en.pair.chartDataOf(labels.a)));
		for (const p of fx.pairA.points) expect(tableA).toContain(formatDegMin(p.lon));
		expect(tableB).toContain(esc(en.pair.chartDataOf(labels.b)));
		for (const p of fx.pairB.points) expect(tableB).toContain(formatDegMin(p.lon));
		for (const svg of [between, tableA, tableB]) expect(svg).not.toContain('viewBox="0 0 1000 1000"');
	});
	it('holds the same tables as the tall sheet', () => {
		const { cross, labels, list } = pages();
		const tall = buildPairSvg(fx.pairA, fx.pairB, { a: fx.metaA, b: fx.metaB }, FIX_WHEEL, FIX_WHEEL, cross, labels, LIGHT_COLORS, en, 'en').svg;
		const rows = (svg: string) => [...svg.matchAll(/>([^<>]+)<\/text>/g)].map((m) => m[1]).filter((t) => /\d°\d\d'/.test(t));
		expect(list.flatMap((p) => rows(p.svg)).sort()).toEqual(rows(tall).sort());
	});
	it('works without a birth time and with no aspects at all', () => {
		expect(pages('pairBNoTime').list).toHaveLength(4);
		const labels = pairLabels(fx.pairA, fx.pairB, en);
		const empty = buildPairPages(fx.pairA, fx.pairB, { a: fx.metaA, b: fx.metaB }, FIX_WHEEL, FIX_WHEEL, [], labels, LIGHT_COLORS, en, 'en');
		expect(empty[1].svg).toContain(en.pair.noContacts);
	});
	it('keeps every line inside each page in en, de and ru', async () => {
		for (const code of ['en', 'de', 'ru'] as const) {
			const msg = (await import(`$lib/i18n/messages/${code}.ts`)).default;
			for (const { svg, width } of pages('pairB', msg, code).list) {
				for (const t of svg.matchAll(/<text x="([\d.]+)"([^>]*)>(.*?)<\/text>/g)) {
					const size = Number(/font-size="([\d.]+)"/.exec(t[2])![1]);
					const body = t[3].replace(/<[^>]+>/g, '').replace(/&amp;|&lt;|&gt;|&quot;/g, '&');
					const w = textWidth(body, size, t[2].includes('Cormorant'));
					const x = Number(t[1]);
					const anchor = /text-anchor="(\w+)"/.exec(t[2])?.[1];
					const [lo, hi] = anchor === 'middle' ? [x - w / 2, x + w / 2] : anchor === 'end' ? [x - w, x] : [x, x + w];
					expect(lo, `${code} ${body}`).toBeGreaterThanOrEqual(0);
					expect(hi, `${code} ${body}`).toBeLessThanOrEqual(width);
				}
			}
		}
	});
});

describe('incognito pair pictures', () => {
	/** What the picture says: its text, without the SVG's numbers (a coordinate can read like a year). */
	const words = (svg: string) => [...svg.matchAll(/>([^<>]*)</g)].map((m) => m[1]).join(' ');
	const birthBits = ['1979', '1992', '14:30', '07:40', 'UTC+03:00', 'UTC+01:00', 'Kyiv', 'Lisbon'];
	it('the tall picture leaves out both people\'s birth data, with no note in its place', () => {
		const { cross, labels } = build();
		const { svg } = buildPairSvg(fx.pairA, fx.pairB, { a: fx.metaA, b: fx.metaB }, FIX_WHEEL, FIX_WHEEL, cross, labels, LIGHT_COLORS, en, 'en', { hidden: true });
		expect(words(svg)).not.toMatch(/hidden/i);
		for (const b of birthBits) expect(words(svg)).not.toContain(b);
		expect(svg).toContain(en.pair.crossTitle);
	});
	it('so do the shared pages', () => {
		const { cross, labels } = build();
		const pages = buildPairPages(fx.pairA, fx.pairB, { a: fx.metaA, b: fx.metaB }, FIX_WHEEL, FIX_WHEEL, cross, labels, LIGHT_COLORS, en, 'en', { hidden: true });
		expect(words(pages[0].svg)).not.toMatch(/hidden/i);
		for (const p of pages) for (const b of birthBits) expect(words(p.svg)).not.toContain(b);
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
		expect(pairImageFilename()).toBe('natal-pair.png');
		expect(pairImageFilename('instagram')).toBe('natal-pair-instagram.png');
	});
});

describe('top-right corner of the pair pictures', () => {
	it('carries "Generated on" and natalview.com on the tall sheet, every shared page and the 4:5 picture', () => {
		const { cross, labels } = build();
		const metas = { a: fx.metaA, b: fx.metaB };
		const all = [
			buildPairSvg(fx.pairA, fx.pairB, metas, FIX_WHEEL, FIX_WHEEL, cross, labels, LIGHT_COLORS, en, 'en'),
			...buildPairPages(fx.pairA, fx.pairB, metas, FIX_WHEEL, FIX_WHEEL, cross, labels, LIGHT_COLORS, en, 'en'),
			buildPairInstagramSvg(fx.pairA, fx.pairB, FIX_WHEEL, FIX_WHEEL, cross, labels, LIGHT_COLORS, en, 'en')
		];
		for (const { svg } of all) {
			expect(svg.match(/>Generated on<\/text>/g)).toHaveLength(1);
			expect(svg).toMatch(/<tspan[^>]*>natal<\/tspan><tspan[^>]*>view<\/tspan><tspan[^>]*>\.com<\/tspan>/);
		}
	});
});

import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { initEphemeris } from '$lib/astro/ephemeris';
import { julianDayUT } from '$lib/astro/julian';
import type { ExportMeta } from '$lib/export/aiText';
import { IMAGE_WIDTH, INSTAGRAM_SIZE, LIGHT_COLORS } from '$lib/export/chartImage';
import en from '$lib/i18n/messages/en';
import { buildVedicChart } from './chart';
import type { VedicChart } from './types';
import {
	SQUARE_BUILD_ONLY, VEDIC_COLORS, buildVedicInstagramSvg, buildVedicSvg, placeSquare, squareCss, vedicImageFilename
} from './vedicImage';

// An invented moment and a made-up place: never anyone's birth data.
const LAT = 38.72;
const LON = -9.13;
const meta: ExportMeta = { date: '1992-06-03', time: '15:30', offsetSeconds: 3600, tz: 'Europe/Lisbon', placeLabel: 'Lisbon, Portugal', lat: LAT, lon: LON };
/** A stand-in for the page's square at rest: its own svg tag, classes and theme variables, as SquareChart draws them. */
const square =
	'<svg class="chart svelte-x1" viewBox="-8 -8 316 316" role="img" aria-label="Chart style: North Indian" data-style="north">' +
	'<polygon class="tint svelte-x1" points="150,0 225,75 150,150 75,75"/><rect class="frame svelte-x1" x="-3.5" y="-3.5" width="307" height="307"/>' +
	'<path class="line svelte-x1" stroke-width="0.9" d="M0 0L300 300"/><text class="num svelte-x1" fill="var(--metal)">6</text>' +
	'<text class="pl svelte-x1"><tspan class="pl">Su</tspan></text><text class="sign fire svelte-x1">Aries</text></svg>';

let known: VedicChart;
let unknown: VedicChart;

beforeAll(async () => {
	await initEphemeris();
	known = buildVedicChart({ jdUT: julianDayUT(1992, 6, 3, 14.5), lat: LAT, lon: LON, node: 'true', day: null });
	const start = julianDayUT(1992, 6, 3, 0);
	unknown = buildVedicChart({ jdUT: start + 0.5, lat: LAT, lon: LON, node: 'mean', day: { startJd: start, endJd: start + 1 } });
});

describe('buildVedicSvg', () => {
	it('puts the navamsa beside the birth chart, each under its name, when one is given', () => {
		const d9 = square.replace('data-style="north"', 'data-style="north" data-division="d9"');
		const one = buildVedicSvg(known, meta, square, VEDIC_COLORS, en, 'en');
		const two = buildVedicSvg(known, meta, square, VEDIC_COLORS, en, 'en', { navamsa: d9 });
		expect(two.svg.match(/<svg class="sq"/g)).toHaveLength(2);
		expect(two.svg).toContain(`>${en.vedic.d1}<`);
		expect(two.svg).toContain(`>${en.vedic.d9}<`);
		expect(two.svg).not.toContain('var(--');
		// Side by side: the two squares share a row, so the sheet is shorter than with one full-width square.
		expect(two.height).toBeLessThan(one.height);
		const xs = [...two.svg.matchAll(/<svg class="sq" x="([\d.]+)" y="([\d.]+)" width="([\d.]+)"/g)].map((r) => r.slice(1).map(Number));
		expect(xs[0][1]).toBe(xs[1][1]);
		expect(xs[0][0] + xs[0][2]).toBeLessThan(xs[1][0]);
		expect(xs[1][0] + xs[1][2]).toBeLessThanOrEqual(IMAGE_WIDTH);
		// One chart alone keeps the old picture: no names over it.
		expect(one.svg).not.toContain(`>${en.vedic.d9}<`);
	});

	it('is a standalone SVG of the Western picture width, every theme variable resolved', () => {
		const { svg, width, height } = buildVedicSvg(known, meta, square, VEDIC_COLORS, en, 'en');
		expect(width).toBe(IMAGE_WIDTH);
		expect(height).toBeGreaterThan(1600);
		expect(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"')).toBe(true);
		expect(svg).toContain(`height="${height}"`);
		expect(svg).not.toContain('var(--');
	});

	it('holds the square chart, the birth, the settings, the big three and every graha', () => {
		const { svg } = buildVedicSvg(known, meta, square, VEDIC_COLORS, en, 'en');
		expect(svg).toContain('<svg class="sq"');
		expect(svg).toContain('viewBox="-8 -8 316 316"');
		expect(svg).toContain('class="tint svelte-x1"');
		expect(svg).not.toContain('aria-label');
		expect(svg).toContain(en.vedic.image.title);
		expect(svg).toContain('3 June 1992, 15:30');
		expect(svg).toContain('Lisbon, Portugal');
		expect(svg).toContain('Sidereal (Lahiri)');
		expect(svg).toContain('Whole Sign');
		expect(svg).toContain('True node');
		expect(svg).toContain(`>${en.vedic.lagna}<`);
		expect(svg).toContain(en.vedic.nakshatras[known.grahas[1].nakshatras[0]]);
		for (const name of ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu']) expect(svg).toContain(`>${name}<`);
		expect(svg).toContain('pada ');
	});

	it('leaves out the birth date, time and place when hidden', () => {
		const { svg } = buildVedicSvg(known, meta, square, VEDIC_COLORS, en, 'en', { hidden: true });
		for (const s of ['1992', '15:30', 'Lisbon', 'June']) expect(svg).not.toContain(s);
		expect(svg).toContain('Sidereal (Lahiri)');
		expect(svg).toContain('>Saturn<');
	});

	it('draws an unknown time without the lagna and with approximate degrees', () => {
		const { svg } = buildVedicSvg(unknown, { ...meta, time: null }, square, VEDIC_COLORS, en, 'en');
		expect(svg).toContain('time unknown');
		expect(svg).not.toContain(`>${en.vedic.lagna}<`);
		expect(svg).toContain('≈');
		expect(svg).not.toContain('var(--');
	});

	it('escapes the place so it cannot break the markup', () => {
		const { svg } = buildVedicSvg(known, { ...meta, placeLabel: 'A & B <C>' }, square, VEDIC_COLORS, en, 'en');
		expect(svg).toContain('A &amp; B &lt;C&gt;');
	});
});

describe('buildVedicInstagramSvg', () => {
	it('is 1080 by 1350, with the square chart and the big three', () => {
		const { svg, width, height } = buildVedicInstagramSvg(known, meta, square, VEDIC_COLORS, en, 'en');
		expect([width, height]).toEqual([INSTAGRAM_SIZE.width, INSTAGRAM_SIZE.height]);
		expect(svg).toContain('<svg class="sq"');
		expect(svg).toContain(`>${en.vedic.lagna}<`);
		expect(svg).toContain(en.vedic.table.nakshatra);
		expect(svg).toContain('Lisbon, Portugal');
		expect(svg).not.toContain('var(--');
	});

	it('leaves out the birth date, time and place when hidden', () => {
		const { svg } = buildVedicInstagramSvg(known, meta, square, VEDIC_COLORS, en, 'en', { hidden: true });
		for (const s of ['1992', '15:30', 'Lisbon', 'June']) expect(svg).not.toContain(s);
	});
});

describe('the square chart in the picture', () => {
	const source = readFileSync('src/lib/vedic/SquareChart.svelte', 'utf8');
	const style = source.slice(source.indexOf('<style>'));

	it('has a colour or font for every theme variable SquareChart uses', () => {
		const names = new Set([...source.matchAll(/var\(--([\w-]+)\)/g)].map((x) => x[1]));
		const fonts = new Set(['serif', 'sans', 'mono']);
		for (const n of names) expect(n in VEDIC_COLORS || fonts.has(n), n).toBe(true);
	});

	it('keeps a rule for every class SquareChart styles at rest', () => {
		const css = squareCss(VEDIC_COLORS, 'en');
		const classes = new Set([...style.matchAll(/\.([a-z][\w-]*)/g)].map((x) => x[1]));
		for (const k of classes) if (!SQUARE_BUILD_ONLY.includes(k)) expect(css, k).toContain(`.${k}{`);
		expect(css).not.toContain('var(--');
		// The fonts are filled in as fonts, not left to fall back to a colour.
		expect(css).toContain("font-family:'IBM Plex Mono'");
	});

	it('marks the lagna with a visible tint, without changing the Western picture colours', () => {
		expect(VEDIC_COLORS.glow).not.toBe(LIGHT_COLORS.glow);
		expect(LIGHT_COLORS.glow).toBe('rgba(124,45,26,0)');
	});

	it('is placed with its frame and the page attributes dropped', () => {
		const placed = placeSquare(square, VEDIC_COLORS, 20, 30, 1160);
		expect(placed.startsWith('<svg class="sq" x="20" y="30" width="1160" height="1160" viewBox="-8 -8 316 316"')).toBe(true);
		expect(placed).toContain(`fill="${VEDIC_COLORS.metal}"`);
	});
});

describe('vedicImageFilename', () => {
	it('has the birth date unless hidden', () => {
		expect(vedicImageFilename(meta)).toBe('vedic-chart-1992-06-03.png');
		expect(vedicImageFilename(meta, { variant: 'instagram' })).toBe('vedic-chart-1992-06-03-instagram.png');
		expect(vedicImageFilename(meta, { hidden: true })).toBe('vedic-chart.png');
		expect(vedicImageFilename(meta, { variant: 'instagram', hidden: true })).toBe('vedic-chart-instagram.png');
	});
});

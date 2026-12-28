import { beforeAll, describe, expect, it } from 'vitest';
import en from '$lib/i18n/messages/en';
import { buildChart } from '$lib/astro/chart';
import { initEphemeris } from '$lib/astro/ephemeris';
import { julianDayUT } from '$lib/astro/julian';
import { DEFAULT_SETTINGS, type Chart } from '$lib/astro/types';
import type { ExportMeta } from './aiText';
import {
	buildChartSvg,
	buildInstagramSvg,
	fitText,
	IMAGE_WIDTH,
	imageFilename,
	LIGHT_COLORS,
	resolveCssVars,
	settingsParts,
	textWidth
} from './chartImage';
import { ASPECT_LINE_OPACITY } from '$lib/wheel/timeline';

const colors = {
	bg: '#0c0a12',
	bg2: '#15111d',
	panel: '#191422',
	line: '#3a3145',
	ink: '#efe6d4',
	dim: '#a2967f',
	faint: '#6d6456',
	metal: '#cda85f',
	fire: '#e5714c',
	earth: '#9db368',
	air: '#e4cf8a',
	water: '#67b7c2',
	soft: '#6fb4c4',
	hard: '#e5714c',
	glow: 'rgba(205,168,95,.13)'
};
const meta: ExportMeta = {
	date: '1992-06-03',
	time: '07:40',
	offsetSeconds: 3600,
	tz: 'Europe/Lisbon',
	placeLabel: 'Lisbon, Portugal',
	lat: 38.7167,
	lon: -9.1333
};
const wheel =
	'<svg viewBox="0 0 1000 1000"><circle r="10" fill="var(--metal)" stroke="var(--line)"/><text class="sym" fill="var(--fire)">♈</text></svg>';
let chart: Chart;

beforeAll(async () => {
	await initEphemeris();
	chart = buildChart({
		jdUT: julianDayUT(1992, 6, 3, 6 + 40 / 60),
		lat: 38.7167,
		lon: -9.1333,
		timeKnown: true,
		settings: DEFAULT_SETTINGS
	});
});

describe('resolveCssVars', () => {
	it('replaces theme variables with their colours', () => {
		expect(resolveCssVars('fill="var(--metal)" stroke="var(--line)"', colors)).toBe(
			'fill="#cda85f" stroke="#3a3145"'
		);
	});
	it('leaves unknown variables visible as currentColor rather than breaking the image', () => {
		expect(resolveCssVars('fill="var(--nope)"', colors)).toBe('fill="currentColor"');
	});
});

describe('buildChartSvg', () => {
	it('returns a standalone SVG with a fixed width and the page background', () => {
		const { svg, width, height } = buildChartSvg(chart, meta, wheel, colors, en, 'en');
		expect(width).toBe(IMAGE_WIDTH);
		expect(height).toBeGreaterThan(1500);
		expect(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"')).toBe(true);
		expect(svg).toContain(`fill="${colors.bg}"`);
		expect(svg).not.toContain('var(--');
	});
	it('includes the wheel, the birth details and every table row', () => {
		const { svg } = buildChartSvg(chart, meta, wheel, colors, en, 'en');
		expect(svg).toContain('viewBox="0 0 1000 1000"');
		expect(svg).toContain('3 June 1992, 07:40');
		expect(svg).toContain('Lisbon, Portugal');
		for (const name of ['Sun', 'Moon', 'Pluto', 'Vertex', 'ASC', 'MC']) expect(svg).toContain(`>${name}<`);
		expect(svg).toContain('FIR');
		expect(svg).toContain('MUT');
	});
	it('escapes text so a place name cannot break the markup', () => {
		const { svg } = buildChartSvg(chart, { ...meta, placeLabel: 'A & B <C>' }, wheel, colors, en, 'en');
		expect(svg).toContain('A &amp; B &lt;C&gt;');
	});
	it('is shorter when the birth time is unknown', () => {
		const noTime = buildChart({ ...chart.input, timeKnown: false });
		const a = buildChartSvg(chart, meta, wheel, colors, en, 'en').height;
		const b = buildChartSvg(noTime, { ...meta, time: null }, wheel, colors, en, 'en').height;
		expect(b).toBeLessThan(a);
	});
});

describe('hover on the wheel', () => {
	// A planet under the mouse (or tapped) lights its aspect lines and dims the rest; the picture shows the wheel at rest.
	const hovered =
		'<svg viewBox="0 0 1000 1000"><g>' +
		'<line pathLength="1" x1="1" class="aline" stroke="var(--soft)" stroke-width="1.6" opacity="0.16"></line>' +
		// Svelte adds its scoping class next to "aline" on the page.
		'<line opacity="1" class="aline svelte-1x2y3z" x1="2" stroke="var(--hard)"></line>' +
		'<line class="aline" x1="3" stroke="var(--hard)" stroke-width="0.9" opacity="0.16"/>' +
		// The aspect glyphs on the lines dim with them.
		'<g class="aglyph svelte-1x2y3z" opacity="0.16"><text>△</text></g>' +
		'</g><circle r="1.6" opacity=".55"></circle><line x1="4" opacity="0.55"></line></svg>';
	const alineOpacities = (svg: string) =>
		[...svg.matchAll(/<line\b[^>]*class="[^"]*\baline\b[^"]*"[^>]*>/g)].map(
			(t) => t[0].match(/\sopacity="([^"]*)"/)?.[1]
		);
	it('leaves no dimmed or highlighted aspect line in the tall picture', () => {
		const { svg } = buildChartSvg(chart, meta, hovered, LIGHT_COLORS, en, 'en');
		expect(alineOpacities(svg)).toEqual([
			String(ASPECT_LINE_OPACITY.rest),
			String(ASPECT_LINE_OPACITY.rest),
			String(ASPECT_LINE_OPACITY.rest)
		]);
		expect(svg).toContain('<circle r="1.6" opacity=".55">');
		expect(svg).toContain('<line x1="4" opacity="0.55">');
		expect(svg).toContain(`<g class="aglyph svelte-1x2y3z" opacity="${ASPECT_LINE_OPACITY.rest}">`);
	});
	it('leaves no dimmed or highlighted aspect line in the Instagram picture', () => {
		const { svg } = buildInstagramSvg(chart, meta, hovered, LIGHT_COLORS, en, 'en');
		expect(alineOpacities(svg)).toEqual([
			String(ASPECT_LINE_OPACITY.rest),
			String(ASPECT_LINE_OPACITY.rest),
			String(ASPECT_LINE_OPACITY.rest)
		]);
	});
});

describe('imageFilename', () => {
	it('uses the birth date and a .png extension', () =>
		expect(imageFilename(meta)).toBe('natal-chart-1992-06-03.png'));
	it('drops the date in incognito', () => {
		expect(imageFilename(meta, { hidden: true })).toBe('natal-chart.png');
		expect(imageFilename(meta, { hidden: true, variant: 'instagram' })).toBe('natal-chart-instagram.png');
	});
});

describe('incognito pictures', () => {
	/** What the picture says: its text, without the SVG's numbers (a coordinate can read like a year). */
	const words = (svg: string) => [...svg.matchAll(/>([^<>]*)</g)].map((m) => m[1]).join(' ');
	const birthBits = ['1992', '07:40', 'UTC+01:00', 'Lisbon', 'Portugal'];
	it('the tall picture shows no date, time or place, and no note in their place', () => {
		const { svg } = buildChartSvg(chart, meta, wheel, LIGHT_COLORS, en, 'en', { hidden: true });
		expect(words(svg)).not.toMatch(/hidden/i);
		for (const b of birthBits) expect(words(svg)).not.toContain(b);
		// The chart itself stays: the table and the settings.
		expect(svg).toContain(en.image.chartData);
		expect(svg).toContain('Zodiac: Tropical');
	});
	it('so does the 4:5 picture', () => {
		const { svg } = buildInstagramSvg(chart, meta, wheel, LIGHT_COLORS, en, 'en', { hidden: true });
		expect(words(svg)).not.toMatch(/hidden/i);
		for (const b of birthBits) expect(words(svg)).not.toContain(b);
	});
	it('a normal picture is unchanged by the option being off', () => {
		expect(buildChartSvg(chart, meta, wheel, LIGHT_COLORS, en, 'en', { hidden: false }).svg).toBe(
			buildChartSvg(chart, meta, wheel, LIGHT_COLORS, en, 'en').svg
		);
	});
});

describe('fontStacks', () => {
	it('falls back to Golos Text for Cyrillic and to system fonts for Chinese and Japanese', async () => {
		const { fontStacks } = await import('./chartImage');
		expect(fontStacks('ru').SANS).toContain("'Golos Text'");
		expect(fontStacks('zh').SANS).toContain("'PingFang SC'");
		const ja = fontStacks('ja').SANS;
		expect(ja.indexOf("'Hiragino Sans'")).toBeGreaterThan(-1);
		expect(ja.indexOf("'Hiragino Sans'")).toBeLessThan(
			ja.indexOf("'PingFang SC'") === -1 ? Infinity : ja.indexOf("'PingFang SC'")
		);
	});
	// Inside a rasterised SVG the web fonts are missing, so the next family draws the text. A CJK font there draws
	// Cyrillic as full-width cells ("С о л н ц е") and lacks і/ї/є/ґ, so Latin and Cyrillic locales reach the system fonts first.
	const CJK = [
		'PingFang SC',
		'Hiragino Sans GB',
		'Hiragino Sans',
		'Hiragino Kaku Gothic ProN',
		'Noto Sans CJK',
		'Microsoft YaHei',
		'Yu Gothic',
		'Meiryo',
		'Songti SC',
		'Noto Serif CJK',
		'SimSun',
		'Hiragino Mincho',
		'Yu Mincho'
	];
	const firstCjk = (stack: string) => Math.min(...CJK.map((f) => stack.indexOf(f)).filter((i) => i >= 0));
	it.each(['en', 'ru', 'uk', 'de'] as const)('puts no CJK font before the system fonts for %s', async (locale) => {
		const { fontStacks } = await import('./chartImage');
		const { SANS, MONO, SERIF } = fontStacks(locale);
		expect(SANS.indexOf('Helvetica')).toBeGreaterThan(-1);
		expect(SANS.indexOf('Helvetica')).toBeLessThan(firstCjk(SANS));
		expect(MONO.indexOf('Menlo')).toBeGreaterThan(-1);
		expect(MONO.indexOf('Menlo')).toBeLessThan(firstCjk(MONO));
		expect(SERIF.indexOf('Georgia')).toBeLessThan(firstCjk(SERIF));
	});
	it('keeps Chinese and Japanese leading with their CJK fonts', async () => {
		const { fontStacks } = await import('./chartImage');
		for (const locale of ['zh', 'ja'] as const) {
			const { SANS, MONO, SERIF } = fontStacks(locale);
			expect(firstCjk(SANS)).toBeLessThan(SANS.indexOf('Helvetica'));
			expect(firstCjk(MONO)).toBeLessThan(MONO.indexOf('Menlo'));
			expect(firstCjk(SERIF)).toBeLessThan(SERIF.indexOf('Georgia'));
		}
		expect(fontStacks('zh').SANS.indexOf("'PingFang SC'")).toBeLessThan(fontStacks('zh').SANS.indexOf('Helvetica'));
		expect(fontStacks('ja').SANS.indexOf("'Hiragino Sans'")).toBeLessThan(
			fontStacks('ja').SANS.indexOf('Helvetica')
		);
	});
});

describe('light picture', () => {
	it('always prints the date, time and place: the chart gives them away anyway', () => {
		const { svg } = buildChartSvg(chart, meta, wheel, LIGHT_COLORS, en, 'en');
		expect(svg).toContain('Lisbon');
		expect(svg).toContain('1992');
		expect(svg).toContain('07:40');
	});
	it('paints the wheel with the light palette', () => {
		const dark =
			'<svg viewBox="0 0 1000 1000"><circle fill="var(--bg)" stroke="var(--ink)"/><stop style="stop-color: var(--bg)"/></svg>';
		const { svg } = buildChartSvg(chart, meta, dark, LIGHT_COLORS, en, 'en');
		expect(svg).toContain('<rect width="1200"');
		expect(svg).toContain('fill="#ffffff"');
		expect(svg).not.toMatch(/#0c0a12|#efe6d4/);
	});
	it('names files by the birth date', () => {
		expect(imageFilename(meta)).toBe('natal-chart-1992-06-03.png');
		expect(imageFilename(meta, { variant: 'instagram' })).toBe('natal-chart-1992-06-03-instagram.png');
	});
});

describe('buildInstagramSvg', () => {
	it('is 4:5 with the wheel, the big three and the footer', () => {
		const { svg, width, height } = buildInstagramSvg(chart, meta, wheel, LIGHT_COLORS, en, 'en');
		expect([width, height]).toEqual([1080, 1350]);
		expect(svg).toContain('viewBox="0 0 1000 1000"');
		expect(svg).toContain(en.result.sun);
		expect(svg).toContain(en.result.rising);
		expect(svg).toContain(en.image.footer);
		expect(svg).not.toContain('var(--');
	});
	it('drops Rising when the time is unknown', async () => {
		const noTime = buildChart({
			jdUT: julianDayUT(1992, 6, 3, 12),
			lat: 38.7167,
			lon: -9.1333,
			timeKnown: false,
			settings: DEFAULT_SETTINGS
		});
		const { svg } = buildInstagramSvg(noTime, { ...meta, time: null }, wheel, LIGHT_COLORS, en, 'en');
		expect(svg).not.toContain(en.result.rising);
	});
	it('always prints the date and place', () => {
		const { svg } = buildInstagramSvg(chart, meta, wheel, LIGHT_COLORS, en, 'en');
		expect(svg).toContain('Lisbon');
		expect(svg).toContain('1992');
	});
	it("uses the locale's font stacks", async () => {
		const ja = (await import('$lib/i18n/messages/ja')).default;
		const { svg } = buildInstagramSvg(chart, meta, wheel, LIGHT_COLORS, ja, 'ja');
		expect(svg).toContain('Hiragino Sans');
	});
});

describe('header', () => {
	const chartWith = (houseSystemUsed: Chart['houseSystemUsed'], settings = DEFAULT_SETTINGS) =>
		({ houseSystemUsed, input: { settings } }) as unknown as Chart;
	it('says how the chart was calculated: zodiac, houses, node', () => {
		expect(settingsParts(chartWith('placidus'), en)).toEqual(['Zodiac: Tropical', 'Houses: Placidus', 'Mean node']);
		expect(
			settingsParts(chartWith('whole-sign', { ...DEFAULT_SETTINGS, zodiac: 'sidereal-lahiri', node: 'true' }), en)
		).toEqual(['Zodiac: Sidereal (Lahiri)', 'Houses: Whole Sign', 'True node']);
	});
	it('marks pictures of charts with adjusted aspects or bodies', () => {
		const settings = { ...DEFAULT_SETTINGS, advanced: { disabled: [], orbs: { square: 0 }, asteroids: [] } };
		expect(settingsParts(chartWith('placidus', settings), en)).toEqual([
			'Zodiac: Tropical',
			'Houses: Placidus',
			'Mean node · Custom'
		]);
	});
	it('leaves the houses out without a birth time', () => {
		expect(settingsParts(chartWith(null), en)).toEqual(['Zodiac: Tropical', 'Mean node']);
	});
	it('keeps a line that fits and cuts a long one with an ellipsis within the room', () => {
		expect(fitText('Kyiv, Ukraine', 300, 15)).toBe('Kyiv, Ukraine');
		const long = 'Santa Cruz de la Sierra, Departamento de Santa Cruz, Bolivia';
		const cut = fitText(long, 200, 15);
		expect(cut.endsWith('…')).toBe(true);
		expect(textWidth(cut, 15)).toBeLessThanOrEqual(200);
	});
});

describe('top-right corner', () => {
	const address = /<tspan[^>]*>natal<\/tspan><tspan[^>]*>view<\/tspan><tspan[^>]*>\.com<\/tspan>/;
	it('says "Generated on" over natalview.com, right-aligned, on the tall and the 4:5 picture', () => {
		for (const { svg, width } of [
			buildChartSvg(chart, meta, wheel, LIGHT_COLORS, en, 'en'),
			buildInstagramSvg(chart, meta, wheel, LIGHT_COLORS, en, 'en')
		]) {
			expect(svg).toMatch(address);
			const label = svg.match(
				/<text x="(\d+)" y="(\d+)"[^>]*text-anchor="end"[^>]*>Generated on<\/text><text x="(\d+)" y="(\d+)"/
			);
			expect(label).not.toBeNull();
			const [, lx, ly, ax, ay] = label!.map(Number);
			expect(lx).toBe(ax);
			expect(lx).toBeGreaterThan(width - 40);
			expect(ly).toBeLessThan(ay);
			expect(ly).toBeGreaterThan(20);
		}
	});
	it('is translated, and kept in incognito', async () => {
		const ru = (await import('$lib/i18n/messages/ru')).default;
		expect(buildChartSvg(chart, meta, wheel, LIGHT_COLORS, ru, 'ru').svg).toContain('>Создано на</text>');
		expect(buildChartSvg(chart, meta, wheel, LIGHT_COLORS, en, 'en', { hidden: true }).svg).toMatch(address);
	});
});

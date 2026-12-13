import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { initEphemeris } from '$lib/astro/ephemeris';
import type { Chart } from '$lib/astro/types';
import { wheelLines } from '$lib/wheel/aspectLines';
import { castRequest } from './compute';
import { svgTexts } from './svgTexts';
import type { ChartRequest } from './types';
import { renderWheel } from './wheel';

const PAGE_REQ: ChartRequest = {
	date: '1992-06-03',
	time: '07:40',
	place: { id: null, name: 'Lisbon, Portugal', lat: 38.7167, lon: -9.1333, tz: 'Europe/Lisbon' },
	lang: 'en'
};

const cast = (req: ChartRequest): Chart => {
	const r = castRequest(req);
	if (!r.ok) throw new Error('cast failed');
	return r.chart;
};

let chart: Chart;
let unknown: Chart;

beforeAll(async () => {
	await initEphemeris();
	chart = cast(PAGE_REQ);
	unknown = cast({ ...PAGE_REQ, time: null });
});

describe('renderWheel', () => {
	it('fades the dial’s 360 marks by stroke, not as 360 layers of their own', () => {
		// `opacity` on each mark made the turning wheel keep the graphics chip fully busy (Lighthouse, 2026-12-13).
		const marks = renderWheel(chart).match(/<line\b[^>]*stroke-width="(?:0\.6|1\.1)"[^>]*>/g) ?? [];
		expect(marks).toHaveLength(360);
		expect(marks.filter((m) => /\sopacity=/.test(m))).toEqual([]);
	});
	it('renders the finished wheel without a browser', () => {
		const svg = renderWheel(chart);
		expect(svg.startsWith('<svg')).toBe(true);
		expect(svg).not.toContain('<!--');
		expect(svg.match(/class="aline\b/g)?.length).toBe(wheelLines(chart).length);
		expect(svg.match(/class="aglyph\b/g)?.length).toBe(wheelLines(chart).length);
		expect(svg).not.toContain('filter="url(#laser-glow-'); // no trace glow or laser tip at rest
	});

	it('has the same texts as the wheel on the page', () => {
		expect(svgTexts(renderWheel(chart))).toEqual(
			svgTexts(readFileSync('src/lib/i18n/__fixtures__/wheel-page.en.svg', 'utf8'))
		);
	});

	it('draws no houses or axes for an unknown time', () => {
		const texts = svgTexts(renderWheel(unknown));
		for (const axis of ['ASC', 'DSC', 'MC', 'IC']) expect(texts).not.toContain(axis);
	});
});

describe('svgTexts', () => {
	it('decodes entities and skips empty nodes', () => {
		expect(svgTexts('<svg><text>a &amp; b</text><g> </g><tspan>12°</tspan></svg>')).toEqual(['a & b', '12°']);
	});
});

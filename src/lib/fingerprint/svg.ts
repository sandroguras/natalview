/**
 * A chart's "fingerprint": only the aspect web from the centre of the wheel, as one standalone SVG for the
 * Telegram bot (rasterised on the server by resvg, which has no system fonts, so the glyphs are paths and the
 * only text is the optional wordmark). Drawn like the wheel's centre at rest, enlarged to fill the square.
 */
import type { Chart } from '../astro/types';
import { fontStacks, LIGHT_COLORS, wordmark, type ThemeColors } from '../export/chartImage';
import { glyphSpots, wheelLines } from '../wheel/aspectLines';
import { polar } from '../wheel/geometry';
import { ASPECT_LINE_OPACITY } from '../wheel/timeline';
import { ASPECT_GLYPH_PATHS } from './glyphPaths';

export interface FingerprintOptions {
	size: number;
	theme: 'light' | 'dark';
	wordmark: boolean;
}

/** Light is the site's white picture sheet (like every other picture); dark is the page's dark theme (app.css). */
const COLORS: Record<FingerprintOptions['theme'], ThemeColors> = {
	light: LIGHT_COLORS,
	dark: { bg: '#0c0a12', soft: '#6fb4c4', hard: '#e5714c', metal: '#cda85f', ink: '#efe6d4', dim: '#a2967f', faint: '#6d6456' }
};

/** The wheel's centre (inner circle r 206) grows to r ≈ 433 of the 1000 square, clear of the wordmark's corner. */
const ZOOM = 2.1;
const f = (n: number) => n.toFixed(1);

export function fingerprintSvg(chart: Chart, opts: FingerprintOptions): string {
	const c = COLORS[opts.theme];
	const lonOf = (id: string) => chart.points.find((p) => p.id === id)!.lon;
	// No birth time: no ascendant point, and the wheel then puts 0° Aries on the left.
	const asc = chart.points.find((p) => p.id === 'asc')?.lon ?? 0;
	const lines = wheelLines(chart).map((l) => ({ ...l, from: polar(lonOf(l.a), 203, asc), to: polar(lonOf(l.b), 203, asc) }));
	const spots = glyphSpots(lines.map((l) => ({ a: l.from, b: l.to })));
	const rest = ASPECT_LINE_OPACITY.rest;

	// Everything in wheel units, so widths and the dotted "0.1 9" pattern stay exactly the wheel's.
	const web =
		`<circle cx="500" cy="500" r="206" stroke="${c.metal}" stroke-width="1"/>` +
		lines
			.map(
				(l) =>
					`<line x1="${f(l.from[0])}" y1="${f(l.from[1])}" x2="${f(l.to[0])}" y2="${f(l.to[1])}" stroke="${c[l.tone]}" stroke-width="${l.width}"` +
					(l.dotted ? ` stroke-dasharray="0.1 9" stroke-linecap="round"` : '') +
					` opacity="${rest}"/>`
			)
			.join('') +
		// Each glyph sits on a wider stroke of the background colour that cuts the line under it, as on the wheel, and
		// is filled with it too, so no line runs through a square, triangle or ring at this size.
		lines
			.map((l, k) => {
				const d = ASPECT_GLYPH_PATHS[l.type];
				return (
					`<g transform="translate(${spots[k][0]} ${spots[k][1]})" opacity="${rest}" stroke-linecap="round">` +
					`<path d="${d}" fill="${c.bg}" stroke="${c.bg}" stroke-width="6.8"/><path d="${d}" stroke="${c[l.tone]}" stroke-width="1.8"/></g>`
				);
			})
			.join('');

	return (
		`<svg xmlns="http://www.w3.org/2000/svg" width="${opts.size}" height="${opts.size}" viewBox="0 0 1000 1000">` +
		`<rect width="1000" height="1000" fill="${c.bg}"/>` +
		`<g transform="translate(${500 - 500 * ZOOM} ${500 - 500 * ZOOM}) scale(${ZOOM})" fill="none" stroke-linejoin="round">${web}</g>` +
		(opts.wordmark ? wordmark(964, 62, c, fontStacks('en'), '') : '') +
		`</svg>`
	);
}

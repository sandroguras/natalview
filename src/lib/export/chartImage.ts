/**
 * Builds a shareable chart image (like the classic Astro-Seek sheet: wheel on top, table below) as one standalone
 * SVG, then rasterises it to PNG in the browser (UPNG.js for the palette when it must shrink). No server; loaded
 * only when someone downloads or shares.
 */
import { ASPECT_GLYPHS, ASPECT_TONE, BODY_GLYPHS, SIGN_GLYPHS, elementOf, modeOf } from '$lib/astro/glyphs';
import { LOCALE_INFO, type Locale, type Messages } from '$lib/i18n';
import { dateEcho } from '$lib/time/dates';
import type { Chart, Element, Mode } from '$lib/astro/types';
import { buildTableModel } from '$lib/table/tableModel';
import { formatOffsetSeconds } from '$lib/time/resolve';
import { ASPECT_LINE_OPACITY } from '$lib/wheel/timeline';
import type { ExportMeta } from './aiText';

export const IMAGE_WIDTH = 1200;

export type ThemeColors = Record<string, string>;

/** The picture is always light, whatever theme the page is in: a white sheet reads well on Reddit, Instagram and paper. */
export const LIGHT_COLORS: ThemeColors = {
	bg: '#ffffff',
	bg2: '#f3f1ec',
	panel: '#f6f4ef',
	line: '#c8c2b6',
	ink: '#1c1814',
	dim: '#5e5548',
	faint: '#8d8473',
	metal: '#7c2d1a',
	metal2: '#a78a5e',
	glow: 'rgba(124,45,26,0)',
	fire: '#b5381d',
	earth: '#56702a',
	air: '#a07a12',
	water: '#1d6a78',
	soft: '#1d6a78',
	hard: '#b5381d',
	laser: '#d4471c',
	'laser-core': '#ffffff'
};

const CJK_SANS = "'PingFang SC', 'Hiragino Sans GB', 'Noto Sans CJK SC', 'Microsoft YaHei'";
const CJK_SANS_JA = "'Hiragino Sans', 'Hiragino Kaku Gothic ProN', 'Noto Sans CJK JP', 'Yu Gothic', 'Meiryo'";
const CJK_SERIF = "'Songti SC', 'Noto Serif CJK SC', 'SimSun'";
const CJK_SERIF_JA = "'Hiragino Mincho ProN', 'Noto Serif CJK JP', 'Yu Mincho'";

/**
 * The same font stacks as the page (app.css): Golos Text for Cyrillic, system fonts for Chinese and Japanese.
 * A rasterised SVG cannot load the page's web fonts, so the first installed fallback draws everything. For every
 * locale but Chinese and Japanese the Latin/Cyrillic system fonts come before the CJK ones: Hiragino Sans GB draws
 * Cyrillic as full-width cells and PingFang SC has none, which spread Russian and Ukrainian text apart.
 */
export function fontStacks(locale: Locale) {
	const cjkSans = locale === 'ja' ? CJK_SANS_JA : CJK_SANS;
	const cjkSerif = locale === 'ja' ? CJK_SERIF_JA : CJK_SERIF;
	if (locale !== 'zh' && locale !== 'ja') {
		return {
			SERIF: `'Cormorant Garamond', Georgia, 'Times New Roman', ${cjkSerif}, serif`,
			SANS: `'Instrument Sans', 'Golos Text', system-ui, -apple-system, 'Segoe UI', Helvetica, Arial, ${cjkSans}, sans-serif`,
			MONO: `'IBM Plex Mono', Menlo, Consolas, ${cjkSans}, monospace`
		};
	}
	return {
		SERIF: `'Cormorant Garamond', ${cjkSerif}, Georgia, 'Times New Roman', serif`,
		SANS: `'Instrument Sans', 'Golos Text', ${cjkSans}, -apple-system, 'Segoe UI', Helvetica, Arial, sans-serif`,
		MONO: `'IBM Plex Mono', ${cjkSans}, Menlo, Consolas, monospace`
	};
}
export const SYM = "'Apple Symbols', 'Segoe UI Symbol', 'Noto Sans Symbols 2', 'DejaVu Sans', serif";

export const esc = (s: string) =>
	s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Replaces var(--name) with the theme's colour; an image has no stylesheet to resolve them. */
export function resolveCssVars(markup: string, colors: ThemeColors): string {
	return markup.replace(/var\(--([\w-]+)\)/g, (_, name: string) => colors[name] ?? 'currentColor');
}

/**
 * The wheel as the picture shows it: theme colours resolved, set into place, and at rest. A planet under the mouse
 * (or tapped) at capture time would leave its aspect lines lit and the others dimmed; every aspect line and glyph gets the rest
 * opacity back here, so the picture never depends on hover state or its timers.
 */
export function placeWheel(markup: string, colors: ThemeColors, x: number, y: number, size: number): string {
	return resolveCssVars(markup, colors)
		.replace(/<(?:line|g)\b[^>]*\bclass="[^"]*\ba(?:line|glyph)\b[^"]*"[^>]*>/g, (tag) =>
			tag.replace(/(\s)opacity="[^"]*"/, `$1opacity="${ASPECT_LINE_OPACITY.rest}"`)
		)
		.replace(
			/<svg\b[^>]*>/,
			`<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="0 0 1000 1000" overflow="visible">`
		);
}

/** The birth date in words, the time with its UTC offset, or "time unknown". */
export function humanDate(meta: ExportMeta, msg: Messages, locale: Locale): string {
	const date = dateEcho(meta.date, LOCALE_INFO[locale].intl);
	return meta.time
		? `${date}, ${meta.time} (${formatOffsetSeconds(meta.offsetSeconds)})`
		: `${date}, ${msg.image.timeUnknown}`;
}

/** How the chart was calculated: zodiac, house system (none without a birth time), lunar node. */
export function settingsParts(chart: Chart, m: Messages): string[] {
	const s = chart.input.settings;
	const parts = [`${m.form.zodiac}: ${s.zodiac === 'tropical' ? m.form.tropical : m.form.sidereal}`];
	if (chart.houseSystemUsed) parts.push(`${m.form.houses}: ${m.form.houseSystems[chart.houseSystemUsed]}`);
	const node = s.node === 'mean' ? m.form.meanNode : m.form.trueNode;
	parts.push(s.advanced ? node + ' · ' + m.form.customAdvanced : node);
	return parts;
}

/**
 * Roughly how wide a line of text is, on the generous side: sans near 0.62em a letter, the serif 0.66em, CJK a
 * full em. Variation selectors (the U+FE0E after every astro glyph) and zero-width joiners take no room; they
 * sit inside the CJK range and were counted as a full em each.
 */
export const textWidth = (t: string, size: number, serif = false) =>
	[...t].reduce(
		(w, ch) =>
			w +
			(/[\uFE00-\uFE0F\u200B-\u200D]/.test(ch) ? 0 : /[\u2E80-\uFFEF]/.test(ch) ? 1 : serif ? 0.66 : 0.62) * size,
		0
	);

/**
 * A text and its size: the size steps down from `size` to `min` until the text fits `max` less `pad` times the size
 * (a chip's ends grow with its text); at `min` it is cut with an ellipsis. Long names shrink a little before they are cut.
 */
export function shrinkToFit(
	t: string,
	max: number,
	size: number,
	min: number,
	serif = false,
	pad = 0
): { text: string; size: number } {
	for (let s = size; s >= min; s--) if (textWidth(t, s, serif) <= max - s * pad) return { text: t, size: s };
	return { text: fitText(t, max - min * pad, min, serif), size: min };
}

/** The text, cut with an ellipsis where it would run wider than `max`. */
export function fitText(t: string, max: number, size: number, serif = false): string {
	if (textWidth(t, size, serif) <= max) return t;
	let cut = t;
	while (cut.length > 1 && textWidth(`${cut}…`, size, serif) > max) cut = cut.slice(0, -1);
	return `${cut.trimEnd()}…`;
}

export function text(x: number, y: number, body: string, attrs: string): string {
	return `<text x="${x}" y="${y}" ${attrs}>${body}</text>`;
}

/** The site's address on every picture, styled like the page header: "natal" upright in the metal colour, "view" in italic, ".com" quieter. */
export const WORDMARK_SIZE = 30;

/**
 * The top-right corner: a small "Generated on" line, then the address under it, right-aligned at `x`. The
 * address's baseline is `y`, about level with the picture's title, and the small line sits just above it.
 * An empty label leaves the small line out (the fingerprint shows the address alone).
 */
export function wordmark(
	x: number,
	y: number,
	colors: ThemeColors,
	fonts: { SERIF: string; SANS: string },
	label: string,
	size = WORDMARK_SIZE
): string {
	const c = (k: string) => colors[k] ?? '#888';
	return (
		(label
			? text(
					x,
					y - Math.round(size * 0.95),
					esc(label),
					`font-family="${fonts.SANS}" font-size="${Math.round(size * 0.47)}" text-anchor="end" fill="${c('faint')}"`
				)
			: '') +
		text(
			x,
			y,
			`<tspan font-weight="500" fill="${c('metal')}">natal</tspan><tspan font-style="italic" fill="${c('ink')}">view</tspan><tspan fill="${c('dim')}">.com</tspan>`,
			`font-family="${fonts.SERIF}" font-size="${size}" text-anchor="end"`
		)
	);
}

/**
 * A chart's table as on the page, for a picture: positions on the left, the aspect staircase continuing each
 * row, the elements and modes grid in the empty corner top right, under a title. Everything is scaled so the
 * positions and the staircase together fill the width between the margins. Used by the single picture and,
 * once per person, by the pair picture. `top` is the first row's top; the title sits 20 px above it.
 */
export function chartTable(
	chart: Chart,
	{ top, title, W, pad }: { top: number; title: string; W: number; pad: number },
	colors: ThemeColors,
	m: Messages,
	locale: Locale
): { markup: string; bottom: number } {
	const { SERIF, SANS, MONO } = fontStacks(locale);
	const c = (k: string) => colors[k] ?? '#888';
	const parts: string[] = [];
	const rows = buildTableModel(chart, m.bodies);
	const k = (W - pad * 2) / (34 + 96 + 30 + 70 + 34 + 12 + rows.length * 30);
	const f = (n: number) => Math.round(n * k * 10) / 10;
	const rowH = f(30);
	const cols = { g: f(34), n: f(96), s: f(30), d: f(70), h: f(34) };
	const cell = f(30);
	const xs = {
		g: pad,
		n: pad + cols.g,
		s: pad + cols.g + cols.n,
		d: pad + cols.g + cols.n + cols.s,
		h: pad + cols.g + cols.n + cols.s + cols.d
	};
	const gridX = xs.h + cols.h + f(12);
	const line = c('line');

	parts.push(text(pad, top - 20, esc(title), `font-family="${SERIF}" font-size="34" fill="${c('ink')}"`));
	rows.forEach((r, i) => {
		const y = top + i * rowH;
		const mid = y + rowH / 2;
		const glyph = BODY_GLYPHS[r.id];
		parts.push(
			`<rect x="${pad}" y="${y}" width="${gridX - f(12) - pad}" height="${rowH}" fill="none" stroke="${line}" stroke-width="1"/>`
		);
		for (const x of [xs.n, xs.s, xs.h])
			parts.push(`<line x1="${x}" y1="${y}" x2="${x}" y2="${y + rowH}" stroke="${line}" stroke-width="1"/>`);
		parts.push(
			text(
				xs.g + cols.g / 2,
				mid,
				esc(glyph.glyph),
				`font-family="${glyph.isText ? SANS : SYM}" font-size="${glyph.isText ? f(12) : f(17)}" font-weight="${glyph.isText ? 600 : 400}" text-anchor="middle" dominant-baseline="central" fill="${c('ink')}"`
			)
		);
		parts.push(
			text(
				xs.n + f(8),
				mid,
				esc(r.name),
				`font-family="${SANS}" font-size="${f(14)}" font-weight="500" dominant-baseline="central" fill="${c('ink')}"`
			)
		);
		if (r.retrograde)
			parts.push(
				text(
					xs.n + f(8) + r.name.length * f(8.4),
					mid - f(6),
					'R',
					`font-family="${MONO}" font-size="${f(9)}" fill="${c('hard')}"`
				)
			);
		parts.push(
			text(
				xs.s + cols.s / 2,
				mid,
				SIGN_GLYPHS[r.sign],
				`font-family="${SYM}" font-size="${f(16)}" text-anchor="middle" dominant-baseline="central" fill="${c(elementOf(r.sign))}"`
			)
		);
		parts.push(
			text(
				xs.d + f(4),
				mid,
				esc(r.degMin),
				`font-family="${MONO}" font-size="${f(14)}" dominant-baseline="central" fill="${c('ink')}"`
			)
		);
		parts.push(
			text(
				xs.h + cols.h / 2,
				mid,
				r.house === null ? '' : String(r.house),
				`font-family="${MONO}" font-size="${f(12)}" text-anchor="middle" dominant-baseline="central" fill="${c('dim')}"`
			)
		);

		r.cells.forEach((a, j) => {
			const x = gridX + j * cell;
			if (a.kind === 'diagonal') {
				parts.push(
					`<rect x="${x}" y="${y}" width="${cell}" height="${rowH}" fill="${c('panel')}" stroke="${line}" stroke-width="1"/>`
				);
				parts.push(
					text(
						x + cell / 2,
						mid,
						esc(glyph.glyph),
						`font-family="${glyph.isText ? SANS : SYM}" font-size="${glyph.isText ? f(10) : f(15)}" font-weight="${glyph.isText ? 600 : 400}" text-anchor="middle" dominant-baseline="central" fill="${c('metal')}"`
					)
				);
				return;
			}
			parts.push(
				`<rect x="${x}" y="${y}" width="${cell}" height="${rowH}" fill="none" stroke="${line}" stroke-width="1" stroke-opacity="${a.kind === 'empty' ? 0.45 : 1}"/>`
			);
			if (a.kind !== 'aspect') return;
			const tone = c(ASPECT_TONE[a.type]);
			if (a.tight)
				parts.push(
					`<rect x="${x + 1.5}" y="${y + 1.5}" width="${cell - 3}" height="${rowH - 3}" fill="none" stroke="${tone}" stroke-width="2"/>`
				);
			const op = a.wide ? 0.6 : 1;
			parts.push(
				text(
					x + f(11),
					mid,
					ASPECT_GLYPHS[a.type],
					`font-family="${SYM}" font-size="${f(14)}" text-anchor="middle" dominant-baseline="central" fill="${tone}" opacity="${op}"`
				)
			);
			parts.push(
				text(
					x + f(25),
					mid - f(5),
					String(Math.round(a.orb)),
					`font-family="${MONO}" font-size="${f(8)}" text-anchor="end" dominant-baseline="central" fill="${c('dim')}" opacity="${op}"`
				)
			);
			parts.push(
				text(
					x + f(25),
					mid + f(6),
					a.applying ? m.table.applyingShort : m.table.separatingShort,
					`font-family="${MONO}" font-size="${f(8)}" text-anchor="end" dominant-baseline="central" fill="${c('dim')}" opacity="${op}"`
				)
			);
		});
	});

	// Elements and modes grid, top right of the staircase, grown with the table but kept clear of it.
	const ROWS: [Element, string][] = (['fire', 'air', 'earth', 'water'] as Element[]).map((e) => [
		e,
		m.table.elements[e]
	]);
	const COLS: [Mode, string][] = (['cardinal', 'fixed', 'mutable'] as Mode[]).map((k) => [k, m.table.modes[k]]);
	const ew = f(76);
	const eh = f(36);
	const ex = W - pad - ew * 3;
	const ey = top + f(26);
	COLS.forEach(([m, label], k) => {
		const n = chart.points.filter((p) => modeOf(p.sign) === m).length;
		parts.push(
			text(
				ex + k * ew + ew / 2,
				ey - f(10),
				`${label} ${n}`,
				`font-family="${MONO}" font-size="${f(11)}" text-anchor="middle" fill="${c('dim')}"`
			)
		);
	});
	ROWS.forEach(([e, label], r) => {
		const y = ey + r * eh;
		const n = chart.points.filter((p) => elementOf(p.sign) === e).length;
		parts.push(
			text(
				ex - f(10),
				y + eh / 2,
				`${label} ${n}`,
				`font-family="${MONO}" font-size="${f(11)}" text-anchor="end" dominant-baseline="central" fill="${c('dim')}"`
			)
		);
		COLS.forEach(([m], k) => {
			const x = ex + k * ew;
			parts.push(
				`<rect x="${x}" y="${y}" width="${ew}" height="${eh}" fill="none" stroke="${line}" stroke-width="1"/>`
			);
			const glyphs = chart.points
				.filter((p) => elementOf(p.sign) === e && modeOf(p.sign) === m)
				.map((p) => esc(BODY_GLYPHS[p.id].glyph))
				.join(' ');
			// A crowded cell (five or more bodies) shrinks its glyphs to stay inside the cell and the sheet.
			const fit = textWidth(glyphs, f(14));
			const size = fit > ew - 8 ? Math.floor(f(14) * ((ew - 8) / fit) * 10) / 10 : f(14);
			parts.push(
				text(
					x + ew / 2,
					y + eh / 2,
					glyphs,
					`font-family="${SYM}" font-size="${size}" text-anchor="middle" dominant-baseline="central" fill="${c(e)}"`
				)
			);
		});
	});

	return { markup: parts.join(''), bottom: top + rows.length * rowH };
}

/**
 * Options every picture builder takes. `hidden` (incognito): the header leaves out the birth date, time and place,
 * with nothing in their place; the wheel and the tables stay.
 */
export interface PictureOptions {
	hidden?: boolean;
}

export function buildChartSvg(
	chart: Chart,
	meta: ExportMeta,
	wheelMarkup: string,
	colors: ThemeColors,
	m: Messages,
	locale: Locale,
	opts: PictureOptions = {}
): { svg: string; width: number; height: number } {
	const { SERIF, SANS } = fontStacks(locale);
	const W = IMAGE_WIDTH;
	// Narrow margins: the wheel and the table run almost to the edges, no white strips at the sides.
	const pad = 20;
	const c = (k: string) => colors[k] ?? '#888';
	const parts: string[] = [];

	// Wheel (the live SVG from the page, final frame), as wide as the sheet allows: only its axis degrees, written
	// just outside the circle (to about 51.6% of its size from the centre), need room, 8px from the edges.
	const wheelSize = Math.round((W - 16) / 1.035);
	// Low enough that the header fits in the corners above it; the wheel is as wide as before.
	const wheelTop = 90;
	const wheelX = (W - wheelSize) / 2;

	// The header lives in the empty top-left corner of the wheel's square, outside the circle: title, date and
	// place, then how the chart was calculated. Each line is fitted to the room left before the wheel.
	// Not the circle itself but the axis degrees written just outside it (up to ~52.5% of the size from the centre).
	const R = wheelSize * 0.525;
	const cx = W / 2;
	const ringTop = wheelTop + wheelSize / 2 - R;
	/** Room for a line whose bottom is at `y`, from the margin to the wheel's outermost labels. */
	const room = (y: number) => {
		const d = Math.max(0, y - ringTop);
		return cx - Math.sqrt(Math.max(0, 2 * R * d - d * d)) - pad - 12;
	};
	/** One header line: shrunk down to 13px if it doesn't fit, cut with an ellipsis only after that. */
	const line1 = (body: string, y: number, size: number, attrs: string, serif = false, end = false) => {
		const max = room(y + size * 0.3);
		let s = size;
		while (s > 13 && textWidth(body, s, serif) > max) s--;
		parts.push(
			text(
				end ? W - pad : pad,
				y,
				esc(fitText(body, max, s, serif)),
				`${attrs} font-size="${s}"${end ? ' text-anchor="end"' : ''}`
			)
		);
	};
	line1(m.image.title, 50, 34, `font-family="${SERIF}" fill="${c('ink')}"`, true);
	// The site's address in the empty top-right corner, "Generated on" above it; a little lower than the title so the small line keeps clear of the edge.
	parts.push(wordmark(W - pad, 54, colors, { SERIF, SANS }, m.image.generatedOn));
	if (!opts.hidden) {
		line1(humanDate(meta, m, locale), 80, 16, `font-family="${SANS}" fill="${c('dim')}"`);
		line1(meta.placeLabel, 102, 15, `font-family="${SANS}" fill="${c('dim')}"`);
	}
	// In incognito the settings move up under the title, where the birth lines were.
	const settingsTop = opts.hidden ? 80 : 130;
	settingsParts(chart, m).forEach((t, i) =>
		line1(t, settingsTop + i * 20, 14, `font-family="${SANS}" fill="${c('faint')}"`)
	);

	parts.push(placeWheel(wheelMarkup, colors, wheelX, wheelTop, wheelSize));

	// Table: positions, the aspect staircase and the elements grid (shared with the pair picture).
	const table = chartTable(
		chart,
		{ top: wheelTop + wheelSize + 76, title: m.image.chartData, W, pad },
		colors,
		m,
		locale
	);
	parts.push(table.markup);
	const line = c('line');

	// Footer
	const tableBottom = table.bottom;
	const H = tableBottom + 76;
	parts.push(
		`<line x1="${pad}" y1="${tableBottom + 32}" x2="${W - pad}" y2="${tableBottom + 32}" stroke="${line}" stroke-width="1"/>`
	);
	parts.push(
		text(pad, tableBottom + 56, esc(m.image.footer), `font-family="${SANS}" font-size="15" fill="${c('faint')}"`)
	);

	const svg =
		`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">` +
		`<style>.sym{font-family:${SYM};font-variant-emoji:text}</style>` +
		`<rect width="${W}" height="${H}" fill="${c('bg')}"/>` +
		parts.join('') +
		`</svg>`;
	return { svg, width: W, height: H };
}

export const INSTAGRAM_SIZE = { width: 1080, height: 1350 };

/** Instagram's feed crops anything taller than 4:5, so it gets its own picture: a big wheel, the big three, the site name. */
export function buildInstagramSvg(
	chart: Chart,
	meta: ExportMeta,
	wheelMarkup: string,
	colors: ThemeColors,
	m: Messages,
	locale: Locale,
	opts: PictureOptions = {}
): { svg: string; width: number; height: number } {
	const { SERIF, SANS } = fontStacks(locale);
	const { width: W, height: H } = INSTAGRAM_SIZE;
	const c = (k: string) => colors[k] ?? '#888';
	const parts: string[] = [];
	const mid = W / 2;

	parts.push(
		text(
			mid,
			66,
			esc(m.image.title),
			`font-family="${SERIF}" font-size="46" text-anchor="middle" fill="${c('ink')}"`
		)
	);
	parts.push(wordmark(W - 36, 66, colors, { SERIF, SANS }, m.image.generatedOn));
	if (!opts.hidden) {
		const birth = `${humanDate(meta, m, locale)}  ·  ${meta.placeLabel}`;
		parts.push(
			text(mid, 102, esc(birth), `font-family="${SANS}" font-size="20" text-anchor="middle" fill="${c('dim')}"`)
		);
	}

	const wheelSize = 940;
	const wheelTop = 124;
	parts.push(placeWheel(wheelMarkup, colors, (W - wheelSize) / 2, wheelTop, wheelSize));

	const big3 = chart.points
		.filter((p) => p.id === 'sun' || p.id === 'moon' || p.id === 'asc')
		.map((p) => ({
			label: p.id === 'asc' ? m.result.rising : p.id === 'sun' ? m.result.sun : m.result.moon,
			sign: p.sign,
			order: p.id === 'sun' ? 0 : p.id === 'moon' ? 1 : 2
		}))
		.sort((a, b) => a.order - b.order);
	const colW = W / big3.length;
	big3.forEach((b, i) => {
		const x = colW * i + colW / 2;
		parts.push(
			text(
				x,
				1138,
				esc(b.label),
				`font-family="${SANS}" font-size="20" letter-spacing="2" text-anchor="middle" fill="${c('dim')}"`
			)
		);
		parts.push(
			text(
				x,
				1192,
				`<tspan font-family="${SYM}" fill="${c(elementOf(b.sign))}">${SIGN_GLYPHS[b.sign]}</tspan> ${esc(m.signs[b.sign])}`,
				`font-family="${SERIF}" font-size="46" text-anchor="middle" fill="${c('ink')}"`
			)
		);
	});

	parts.push(
		text(
			mid,
			1314,
			esc(m.image.footer),
			`font-family="${SANS}" font-size="18" text-anchor="middle" fill="${c('faint')}"`
		)
	);

	const svg =
		`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">` +
		`<style>.sym{font-family:${SYM};font-variant-emoji:text}</style>` +
		`<rect width="${W}" height="${H}" fill="${c('bg')}"/>` +
		parts.join('') +
		`</svg>`;
	return { svg, width: W, height: H };
}

/** The picture's file name: with the birth date, unless hidden (the name travels with the shared file). */
export const imageFilename = (meta: ExportMeta, opts: { variant?: 'tall' | 'instagram'; hidden?: boolean } = {}) =>
	`natal-chart${opts.hidden ? '' : `-${meta.date}`}${opts.variant === 'instagram' ? '-instagram' : ''}.png`;

/** Draws the SVG onto a canvas `scale` times its size (the page's fonts and colours are inlined already). */
async function drawSvg(svg: string, width: number, height: number, scale: number): Promise<HTMLCanvasElement> {
	const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }));
	try {
		const img = new Image();
		img.decoding = 'async';
		await new Promise<void>((resolve, reject) => {
			img.onload = () => resolve();
			img.onerror = () => reject(new Error('chart image: the SVG could not be rendered'));
			img.src = url;
		});
		const canvas = document.createElement('canvas');
		canvas.width = Math.round(width * scale);
		canvas.height = Math.round(height * scale);
		const ctx = canvas.getContext('2d');
		if (!ctx) throw new Error('chart image: no 2D canvas');
		ctx.fillStyle = '#ffffff';
		ctx.fillRect(0, 0, canvas.width, canvas.height);
		ctx.scale(scale, scale);
		ctx.drawImage(img, 0, 0, width, height);
		return canvas;
	} finally {
		URL.revokeObjectURL(url);
	}
}

/** The largest picture file we hand out: chats and Reddit take it at once, and it downloads fast on a phone. */
export const MAX_IMAGE_BYTES = 700_000;

/**
 * The picture as a PNG of at most `maxBytes`: sharp text and lines, without JPEG's smudge. At each size from
 * 1.25x down: first the plain PNG; if too big, the same pixels with a 256-colour palette (the light picture
 * has few colours, so the eye sees no difference); if still too big, a little smaller.
 */
export async function svgToPng(svg: string, width: number, height: number, maxBytes = MAX_IMAGE_BYTES): Promise<Blob> {
	// The palette encoder is loaded only here, with the rest of the picture code.
	const { default: UPNG } = await import('upng-js');
	let smallest: Blob | null = null;
	for (const scale of [1.25, 1.1, 1, 0.9, 0.8]) {
		const canvas = await drawSvg(svg, width, height, scale);
		const png = await new Promise<Blob>((resolve, reject) =>
			canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('chart image: PNG encoding failed'))), 'image/png')
		);
		if (png.size <= maxBytes) return png;
		const { data } = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height);
		smallest = new Blob([UPNG.encode([data.buffer], canvas.width, canvas.height, 256)], { type: 'image/png' });
		if (smallest.size <= maxBytes) return smallest;
	}
	return smallest!;
}

/**
 * The Vedic chart as a picture to download or share, in the Western picture's look: a white sheet with the title
 * and the birth in the top left, the site's address top right, the square chart, the big three and the grahas
 * table. Loaded only when someone downloads or shares; built on the Western picture's helpers.
 */
import { formatDegMin } from '$lib/astro/format';
import { SIGN_GLYPHS, elementOf } from '$lib/astro/glyphs';
import {
	INSTAGRAM_SIZE, IMAGE_WIDTH, LIGHT_COLORS, SYM, esc, fitText, fontStacks, humanDate, resolveCssVars, text, textWidth, wordmark,
	type PictureOptions, type ThemeColors
} from '$lib/export/chartImage';
import type { ExportMeta } from '$lib/export/aiText';
import { LOCALE_INFO, type Locale, type Messages } from '$lib/i18n';
import { GRAHA_GLYPHS } from './glyphs';
import { bigThree, eitherOf } from './names';
import type { VedicChart, VedicPoint } from './types';

/**
 * The light picture's colours, plus the lagna's tint: the Western picture has no use for a glow and leaves it
 * clear, but the square chart marks the lagna's house with it (the light theme's own value).
 */
export const VEDIC_COLORS: ThemeColors = { ...LIGHT_COLORS, glow: 'rgba(124,45,26,0.05)' };

/**
 * The square chart's look at rest (SquareChart.svelte's styles), for the picture: a picture has no page stylesheet,
 * so the classes on the captured markup get their rules here. The element colours are app.css's.
 */
const SQUARE_CSS =
	'.sq text{font-family:var(--mono);paint-order:stroke;stroke:var(--bg);stroke-width:2.5px;stroke-linejoin:round}' +
	'.sq .frame{stroke:var(--metal);fill:none;stroke-width:1}' +
	'.sq .frame2{stroke:var(--metal);fill:none;stroke-width:0.5;opacity:0.6}' +
	'.sq .corner{stroke:var(--metal)}' +
	'.sq .line{stroke:var(--metal);fill:none;opacity:0.55}' +
	'.sq .tint{fill:var(--glow)}' +
	'.sq .pl{fill:var(--ink);font-weight:500}' +
	'.sq .asc{fill:var(--metal);font-weight:500}' +
	'.sq .num{fill:var(--metal)}' +
	'.sq .sign{font:8.5px var(--sans);letter-spacing:0.04em;fill:currentColor}' +
	'.sq .mid{fill:var(--dim);font:italic 17px var(--serif)}' +
	'.sq .fire{color:var(--fire)}.sq .earth{color:var(--earth)}.sq .air{color:var(--air)}.sq .water{color:var(--water)}';

/** The classes SquareChart styles that only exist while it builds; the picture is taken at rest. */
export const SQUARE_BUILD_ONLY = ['chart', 'clickable', 'inked', 'ornament'];

/** The square chart's rules with the picture's colours and fonts filled in. */
export function squareCss(colors: ThemeColors, locale: Locale): string {
	const { SERIF, SANS, MONO } = fontStacks(locale);
	return resolveCssVars(SQUARE_CSS, { ...colors, serif: SERIF, sans: SANS, mono: MONO });
}

/** The square chart's markup set into place: colours resolved, `size` wide, its frame (just outside the square) included. */
export function placeSquare(markup: string, colors: ThemeColors, x: number, y: number, size: number): string {
	return resolveCssVars(markup, colors).replace(
		/<svg\b[^>]*>/,
		`<svg class="sq" x="${x}" y="${y}" width="${size}" height="${size}" viewBox="-8 -8 316 316" overflow="visible">`
	);
}

const sheet = (W: number, H: number, colors: ThemeColors, locale: Locale, body: string) =>
	`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">` +
	`<style>.sym{font-family:${SYM};font-variant-emoji:text}${squareCss(colors, locale)}</style>` +
	`<rect width="${W}" height="${H}" fill="${colors.bg ?? '#fff'}"/>` +
	body +
	`</svg>`;

/** How the chart was calculated: sidereal Lahiri, whole sign houses (when there are houses), the node. */
export function vedicSettingsParts(chart: VedicChart, m: Messages): string[] {
	const parts = [`${m.form.zodiac}: ${m.form.sidereal}`];
	if (chart.houseBase) parts.push(`${m.form.houses}: ${m.form.houseSystems['whole-sign']}`);
	parts.push(chart.node === 'mean' ? m.form.meanNode : m.form.trueNode);
	return parts;
}

/** The big three in a row of columns: label above, sign glyph (dimmed when unsure) and words below. */
function bigThreeRow(
	chart: VedicChart, m: Messages, locale: Locale, colors: ThemeColors,
	{ y, W, pad, labelSize, valueSize }: { y: number; W: number; pad: number; labelSize: number; valueSize: number }
): string {
	const { SERIF, SANS } = fontStacks(locale);
	const c = (k: string) => colors[k] ?? '#888';
	const rows = bigThree(chart, m, LOCALE_INFO[locale].intl);
	const colW = (W - pad * 2) / rows.length;
	return rows
		.map((b, i) => {
			const x = pad + colW * i + colW / 2;
			const glyph = b.signs.length
				? `<tspan font-family="${SYM}" fill="${c(elementOf(b.signs[0]))}"${b.signs.length > 1 ? ' opacity="0.6"' : ''}>${SIGN_GLYPHS[b.signs[0]]}</tspan> `
				: '';
			const room = colW - 24 - (b.signs.length ? valueSize * 1.3 : 0);
			let size = valueSize;
			while (size > 24 && textWidth(b.text, size, true) > room) size--;
			return (
				text(x, y, esc(b.label), `font-family="${SANS}" font-size="${labelSize}" letter-spacing="2" text-anchor="middle" fill="${c('dim')}"`) +
				text(x, y + Math.round(valueSize * 1.2), `${glyph}${esc(fitText(b.text, room, size, true))}`, `font-family="${SERIF}" font-size="${size}" text-anchor="middle" fill="${c('ink')}"`)
			);
		})
		.join('');
}

/**
 * The grahas table as on the page: glyph, name (with the Sanskrit one beside it), sign, degree, nakshatra with its
 * pada, house. The lagna first when the birth time is known. `top` is the header row's top; the title sits above.
 */
function grahaTable(
	chart: VedicChart, m: Messages, locale: Locale, colors: ThemeColors, { top, W, pad }: { top: number; W: number; pad: number }
): { markup: string; bottom: number } {
	const { SERIF, SANS, MONO } = fontStacks(locale);
	const c = (k: string) => colors[k] ?? '#888';
	const intl = LOCALE_INFO[locale].intl;
	const either = (items: string[]) => eitherOf(items, m, intl);
	const parts: string[] = [];
	const rows = chart.lagna ? [chart.lagna, ...chart.grahas] : chart.grahas;
	const widths = { g: 50, n: 270, s: 250, d: 130, k: 380, h: 80 };
	const xs = { g: pad, n: pad + widths.g, s: pad + widths.g + widths.n, d: pad + widths.g + widths.n + widths.s } as Record<string, number>;
	xs.k = xs.d + widths.d;
	xs.h = xs.k + widths.k;
	const headH = 34;
	const rowH = 46;
	const line = c('line');
	const inset = 12;

	parts.push(text(pad, top - 20, esc(m.image.chartData), `font-family="${SERIF}" font-size="34" fill="${c('ink')}"`));
	const heads: [string, string][] = [['n', m.vedic.table.graha], ['s', m.vedic.table.sign], ['d', m.vedic.table.degree], ['k', m.vedic.table.nakshatra], ['h', m.vedic.table.house]];
	for (const [k, label] of heads) {
		const w = widths[k as keyof typeof widths];
		parts.push(text(xs[k] + inset, top + headH / 2, esc(fitText(label.toLocaleUpperCase(intl), w - inset * 2, 13)), `font-family="${SANS}" font-size="13" font-weight="600" letter-spacing="1.5" dominant-baseline="central" fill="${c('dim')}"`));
	}

	const names = (p: VedicPoint): { name: string; beside: string | null } => {
		if (p.id === 'lagna') return { name: m.vedic.lagna, beside: m.vedic.lagnaPlain };
		if (p.id === 'rahu' || p.id === 'ketu') return { name: m.vedic.sanskrit[p.id], beside: null };
		return { name: m.bodies[p.id], beside: m.vedic.sanskrit[p.id] };
	};

	rows.forEach((p, i) => {
		const y = top + headH + i * rowH;
		const mid = y + rowH / 2;
		parts.push(`<rect x="${pad}" y="${y}" width="${W - pad * 2}" height="${rowH}" fill="${p.id === 'lagna' ? c('panel') : 'none'}" stroke="${line}" stroke-width="1"/>`);
		for (const k of ['n', 's', 'h']) parts.push(`<line x1="${xs[k]}" y1="${y}" x2="${xs[k]}" y2="${y + rowH}" stroke="${line}" stroke-width="1"/>`);

		const lagna = p.id === 'lagna';
		const glyph = lagna ? m.vedic.abbr.lagna : GRAHA_GLYPHS[p.id as keyof typeof GRAHA_GLYPHS];
		parts.push(text(xs.g + widths.g / 2, mid, esc(glyph), `font-family="${lagna ? SANS : SYM}" font-size="${lagna ? 15 : 22}" font-weight="${lagna ? 600 : 400}" text-anchor="middle" dominant-baseline="central" fill="${c(lagna ? 'metal' : 'ink')}"`));

		const n = names(p);
		const nameRoom = widths.n - inset * 2;
		const name = fitText(n.name, nameRoom, 20);
		let nameBody = `<tspan font-weight="500">${esc(name)}</tspan>`;
		if (p.retrograde) nameBody += `<tspan font-family="${MONO}" font-size="12" dy="-7" fill="${c('hard')}">R</tspan>`;
		const used = textWidth(name, 20) + (p.retrograde ? 10 : 0);
		if (n.beside && used + 30 < nameRoom) {
			nameBody += `<tspan font-size="15" fill="${c('dim')}"${p.retrograde ? ' dy="7"' : ''}>  ${esc(fitText(n.beside, nameRoom - used - 10, 15))}</tspan>`;
		}
		parts.push(text(xs.n + inset, mid, nameBody, `font-family="${SANS}" font-size="20" dominant-baseline="central" fill="${c('ink')}"`));

		const signText = either(p.signs.map((s) => m.signs[s]));
		const signGlyph = `<tspan font-family="${SYM}" fill="${c(elementOf(p.signs[0]))}"${p.signs.length > 1 ? ' opacity="0.6"' : ''}>${SIGN_GLYPHS[p.signs[0]]}</tspan> `;
		parts.push(text(xs.s + inset, mid, signGlyph + esc(fitText(signText, widths.s - inset * 2 - 28, 19)), `font-family="${SANS}" font-size="19" dominant-baseline="central" fill="${c('ink')}"`));

		const degree = `${chart.timeKnown ? '' : '≈'}${formatDegMin(p.lon)}`;
		parts.push(text(xs.d + inset, mid, esc(degree), `font-family="${MONO}" font-size="18" dominant-baseline="central" fill="${c('ink')}"`));

		const nak = either(p.nakshatras.map((k) => m.vedic.nakshatras[k]));
		const pada = p.nakshatras.length === 1 && p.pada !== null ? m.vedic.table.pada(p.pada) : null;
		const nakRoom = widths.k - inset * 2 - (pada ? textWidth(pada, 15) + 14 : 0);
		const nakBody = esc(fitText(nak, nakRoom, 19)) + (pada ? `<tspan font-size="15" fill="${c('dim')}">  ${esc(pada)}</tspan>` : '');
		parts.push(text(xs.k + inset, mid, nakBody, `font-family="${SANS}" font-size="19" dominant-baseline="central" fill="${c('ink')}"`));

		parts.push(text(xs.h + widths.h / 2, mid, p.house === null ? '' : String(p.house), `font-family="${MONO}" font-size="17" text-anchor="middle" dominant-baseline="central" fill="${c('dim')}"`));
	});
	return { markup: parts.join(''), bottom: top + headH + rows.length * rowH };
}

/** The tall picture's options: incognito, and the navamsa square to set beside the birth chart (birth time known). */
export interface VedicPictureOptions extends PictureOptions {
	navamsa?: string | null;
}

/**
 * The tall picture: title, birth and settings, the square chart in the style on screen, the big three, the grahas
 * table and the footer. `squareMarkup` is the page's birth-chart square at rest. With `opts.navamsa` the two
 * squares sit side by side, each under its name, as Jyotish software shows the rasi and navamsa charts together.
 */
export function buildVedicSvg(
	chart: VedicChart,
	meta: ExportMeta,
	squareMarkup: string,
	colors: ThemeColors,
	m: Messages,
	locale: Locale,
	opts: VedicPictureOptions = {}
): { svg: string; width: number; height: number } {
	const { SERIF, SANS } = fontStacks(locale);
	const W = IMAGE_WIDTH;
	const pad = 20;
	const c = (k: string) => colors[k] ?? '#888';
	const parts: string[] = [];
	const full = W - pad * 2;

	// The title has the corner to itself up to the address; the lines under it run the whole width.
	parts.push(text(pad, 50, esc(fitText(m.vedic.image.title, full - 300, 34, true)), `font-family="${SERIF}" font-size="34" fill="${c('ink')}"`));
	parts.push(wordmark(W - pad, 54, colors, { SERIF, SANS }, m.image.generatedOn));
	if (!opts.hidden) {
		parts.push(text(pad, 80, esc(fitText(humanDate(meta, m, locale), full, 16)), `font-family="${SANS}" font-size="16" fill="${c('dim')}"`));
		parts.push(text(pad, 102, esc(fitText(meta.placeLabel, full, 15)), `font-family="${SANS}" font-size="15" fill="${c('dim')}"`));
	}
	// In incognito the settings move up under the title, where the birth lines were.
	const settingsY = opts.hidden ? 80 : 128;
	parts.push(text(pad, settingsY, esc(fitText(vedicSettingsParts(chart, m).join('  ·  '), full, 14)), `font-family="${SANS}" font-size="14" fill="${c('faint')}"`));

	let chartsBottom: number;
	if (opts.navamsa) {
		// Two half-width squares in one row, the birth chart on the left, each with its name above it.
		const gap = 40;
		const size = (full - gap) / 2;
		const labelY = settingsY + 58;
		const squareTop = labelY + 18;
		[[squareMarkup, m.vedic.d1], [opts.navamsa, m.vedic.d9]].forEach(([markup, name], i) => {
			const x = pad + i * (size + gap);
			parts.push(text(x + size / 2, labelY, esc(fitText(name, size, 26, true)), `font-family="${SERIF}" font-size="26" text-anchor="middle" fill="${c('ink')}"`));
			parts.push(placeSquare(markup, colors, x, squareTop, size));
		});
		chartsBottom = squareTop + size;
	} else {
		// The square as wide as the sheet, its outer frame a few px inside the margins.
		const squareTop = settingsY + 28;
		parts.push(placeSquare(squareMarkup, colors, pad, squareTop, full));
		chartsBottom = squareTop + full;
	}

	const big3Top = chartsBottom + 60;
	parts.push(bigThreeRow(chart, m, locale, colors, { y: big3Top, W, pad, labelSize: 17, valueSize: 40 }));

	const table = grahaTable(chart, m, locale, colors, { top: big3Top + 48 + 96, W, pad });
	parts.push(table.markup);

	const H = table.bottom + 76;
	parts.push(`<line x1="${pad}" y1="${table.bottom + 32}" x2="${W - pad}" y2="${table.bottom + 32}" stroke="${c('line')}" stroke-width="1"/>`);
	parts.push(text(pad, table.bottom + 56, esc(m.image.footer), `font-family="${SANS}" font-size="15" fill="${c('faint')}"`));
	return { svg: sheet(W, H, colors, locale, parts.join('')), width: W, height: H };
}

/** Instagram's 4:5: the title, the birth, a big square chart, the big three and the site name. */
export function buildVedicInstagramSvg(
	chart: VedicChart,
	meta: ExportMeta,
	squareMarkup: string,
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

	// Centred, and kept clear of the address in the top-right corner.
	const markLeft = W - 36 - textWidth('natalview.com', 30, true);
	const titleRoom = (markLeft - mid - 16) * 2;
	let titleSize = 46;
	while (titleSize > 30 && textWidth(m.vedic.image.title, titleSize, true) > titleRoom) titleSize--;
	parts.push(text(mid, 66, esc(fitText(m.vedic.image.title, titleRoom, titleSize, true)), `font-family="${SERIF}" font-size="${titleSize}" text-anchor="middle" fill="${c('ink')}"`));
	parts.push(wordmark(W - 36, 66, colors, { SERIF, SANS }, m.image.generatedOn));
	if (!opts.hidden) {
		const birth = `${humanDate(meta, m, locale)}  ·  ${meta.placeLabel}`;
		parts.push(text(mid, 102, esc(fitText(birth, W - 72, 20)), `font-family="${SANS}" font-size="20" text-anchor="middle" fill="${c('dim')}"`));
	}

	const size = 940;
	parts.push(placeSquare(squareMarkup, colors, (W - size) / 2, 128, size));
	parts.push(bigThreeRow(chart, m, locale, colors, { y: 1138, W, pad: 36, labelSize: 20, valueSize: 44 }));
	parts.push(text(mid, 1314, esc(m.image.footer), `font-family="${SANS}" font-size="18" text-anchor="middle" fill="${c('faint')}"`));
	return { svg: sheet(W, H, colors, locale, parts.join('')), width: W, height: H };
}

/** The picture's file name: with the birth date, unless hidden (the name travels with the shared file). */
export const vedicImageFilename = (meta: ExportMeta, opts: { variant?: 'tall' | 'instagram'; hidden?: boolean } = {}) =>
	`vedic-chart${opts.hidden ? '' : `-${meta.date}`}${opts.variant === 'instagram' ? '-instagram' : ''}.png`;

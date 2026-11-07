/**
 * The pair picture: two wheels side by side and both people's Big Three, in the single picture's light style.
 * No dates, times or places and no score: the picture goes to feeds, and a second person's birth data is theirs.
 * Built as SVG strings like chartImage.ts, which also rasterises them.
 */
import { SIGN_GLYPHS, elementOf } from '$lib/astro/glyphs';
import type { CrossAspect } from '$lib/astro/synastry';
import type { Chart } from '$lib/astro/types';
import type { Locale, Messages } from '$lib/i18n';
import { closestContacts, contactText, type PairLabels } from '$lib/content/pair';
import type { ExportMeta } from './aiText';
import { INSTAGRAM_SIZE, IMAGE_WIDTH, esc, fitText, fontStacks, placeWheel, settingsParts, text, textWidth, type ThemeColors } from './chartImage';

/** The two people's quiet chip colours in the light picture; the ink (#1c1814) on either is far above 4.5:1. */
export const PAIR_CHIP_A = '#f1dccb';
export const PAIR_CHIP_B = '#d3e4e7';

const SYM = "'Apple Symbols', 'Segoe UI Symbol', 'Noto Sans Symbols 2', 'DejaVu Sans', serif";

type Who = 'sun' | 'moon' | 'asc';
const ROWS: Who[] = ['sun', 'moon', 'asc'];

function sunSign(chart: Chart): number {
	return chart.points.find((p) => p.id === 'sun')?.sign ?? 0;
}

/** A person's Big Three cell as markup: sign glyph and name, or "time unknown" for a Rising without a birth time. */
function cell(chart: Chart, who: Who, x: number, y: number, size: number, maxW: number, fonts: ReturnType<typeof fontStacks>, c: (k: string) => string, m: Messages): string {
	if (who === 'asc' && !chart.input.timeKnown) {
		const s = Math.round(size * 0.7);
		return text(x, y, esc(fitText(m.pair.timeUnknownCell, maxW, s)), `font-family="${fonts.SANS}" font-size="${s}" font-style="italic" dominant-baseline="central" text-anchor="middle" fill="${c('faint')}"`);
	}
	const p = chart.points.find((q) => q.id === who);
	if (!p) return '';
	const name = fitText(m.signs[p.sign], maxW - size * 1.3, size, true);
	return text(x, y, `<tspan font-family="${SYM}" fill="${c(elementOf(p.sign))}">${SIGN_GLYPHS[p.sign]}</tspan> ${esc(name)}`, `font-family="${fonts.SERIF}" font-size="${size}" dominant-baseline="central" text-anchor="middle" fill="${c('ink')}"`);
}

/** A rounded chip around a person's Sun sign label, centred on cx with its top at y. Returns its markup. */
function chip(cx: number, y: number, h: number, label: string, glyph: string, fill: string, size: number, maxW: number, fonts: ReturnType<typeof fontStacks>, c: (k: string) => string): string {
	const body = fitText(label, maxW - size * 2.2, size, true);
	const w = Math.round(textWidth(body, size, true) + size * 2.2);
	return (
		`<rect x="${Math.round(cx - w / 2)}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="${fill}"/>` +
		text(cx, y + h / 2, `<tspan font-family="${SYM}" fill="${c('ink')}">${glyph}</tspan> ${esc(body)}`, `font-family="${fonts.SERIF}" font-size="${size}" dominant-baseline="central" text-anchor="middle" fill="${c('ink')}"`)
	);
}

interface Grid {
	x: number;
	top: number;
	width: number;
	labelW: number;
	rowH: number;
	size: number;
	chipSize: number;
}

/** The two-column Big Three grid: a header row with each person's chip, then Sun, Moon, Rising. Returns markup and its bottom. */
function bigThreeGrid(a: Chart, b: Chart, labels: PairLabels, g: Grid, fonts: ReturnType<typeof fontStacks>, c: (k: string) => string, m: Messages): { markup: string; bottom: number } {
	const colW = (g.width - g.labelW) / 2;
	const ax = g.x + g.labelW + colW / 2;
	const bx = ax + colW;
	const line = c('line');
	const out: string[] = [];
	// Each column is tinted in its person's chip colour behind its three rows: the colour ties column to wheel.
	const tint = (cx: number, fill: string) =>
		`<rect x="${cx - colW / 2 + 6}" y="${g.top}" width="${colW - 12}" height="${ROWS.length * g.rowH}" rx="16" fill="${fill}" fill-opacity="0.5"/>`;
	out.push(tint(ax, PAIR_CHIP_A), tint(bx, PAIR_CHIP_B));
	const names = { sun: m.result.sun, moon: m.result.moon, asc: m.result.rising };
	ROWS.forEach((who, i) => {
		const y = g.top + i * g.rowH;
		const mid = y + g.rowH / 2;
		out.push(`<line x1="${g.x}" y1="${y}" x2="${g.x + g.width}" y2="${y}" stroke="${line}" stroke-width="1"/>`);
		out.push(text(g.x, mid, esc(fitText(names[who], g.labelW - 12, Math.round(g.size * 0.7))), `font-family="${fonts.SANS}" font-size="${Math.round(g.size * 0.7)}" dominant-baseline="central" fill="${c('dim')}"`));
		out.push(cell(a, who, ax, mid, g.size, colW - 16, fonts, c, m));
		out.push(cell(b, who, bx, mid, g.size, colW - 16, fonts, c, m));
	});
	const bottom = g.top + ROWS.length * g.rowH;
	out.push(`<line x1="${g.x}" y1="${bottom}" x2="${g.x + g.width}" y2="${bottom}" stroke="${line}" stroke-width="1"/>`);
	return { markup: out.join(''), bottom };
}

const wrap = (W: number, H: number, bg: string, SYMBOLS: string, parts: string[]) =>
	`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">` +
	`<style>.sym{font-family:${SYMBOLS};font-variant-emoji:text}</style>` +
	`<rect width="${W}" height="${H}" fill="${bg}"/>` +
	parts.join('') +
	`</svg>`;

export function buildPairSvg(
	a: Chart,
	b: Chart,
	wheelA: string,
	wheelB: string,
	cross: CrossAspect[],
	labels: PairLabels,
	colors: ThemeColors,
	m: Messages,
	locale: Locale
): { svg: string; width: number; height: number } {
	const fonts = fontStacks(locale);
	const { SERIF, SANS } = fonts;
	const W = IMAGE_WIDTH;
	const pad = 20;
	const c = (k: string) => colors[k] ?? '#888';
	const parts: string[] = [];

	// Header, top-left like the single picture: title, then the pair by Sun signs.
	parts.push(text(pad, 50, esc(fitText(m.pair.imageTitle, W - pad * 2, 34, true)), `font-family="${SERIF}" font-size="34" fill="${c('ink')}"`));
	parts.push(text(pad, 90, esc(fitText(labels.pair, W - pad * 2, 28, true)), `font-family="${SERIF}" font-size="28" fill="${c('dim')}"`));

	// Two wheels at equal size: 556 px leaves the axis degrees (about 1.75% of the size beyond the box) 40 px apart.
	const wheel = 556;
	const wheelTop = 120;
	const xA = 24;
	const xB = W - 24 - wheel;
	parts.push(placeWheel(wheelA, colors, xA, wheelTop, wheel));
	parts.push(placeWheel(wheelB, colors, xB, wheelTop, wheel));

	const chipY = wheelTop + wheel + 24;
	parts.push(chip(xA + wheel / 2, chipY, 44, labels.a, SIGN_GLYPHS[sunSign(a)], PAIR_CHIP_A, 26, wheel, fonts, c));
	parts.push(chip(xB + wheel / 2, chipY, 44, labels.b, SIGN_GLYPHS[sunSign(b)], PAIR_CHIP_B, 26, wheel, fonts, c));

	const grid = bigThreeGrid(a, b, labels, { x: pad, top: chipY + 44 + 36, width: W - pad * 2, labelW: 200, rowH: 80, size: 34, chipSize: 26 }, fonts, c, m);
	parts.push(grid.markup);

	// The closest three contacts for love, one per line, each shrunk to fit.
	let y = grid.bottom + 56;
	for (const contact of closestContacts(cross, 'love')) {
		const body = contactText(contact, labels, m);
		let s = 22;
		while (s > 14 && textWidth(body, s) > W - pad * 2) s--;
		parts.push(text(pad, y, esc(fitText(body, W - pad * 2, s)), `font-family="${SANS}" font-size="${s}" fill="${c('ink')}"`));
		y += 38;
	}

	// Settings and footer.
	const settings = settingsParts(a, m).join('  ·  ');
	const footTop = y + 14;
	const H = footTop + 76;
	parts.push(text(pad, footTop, esc(fitText(settings, W - pad * 2, 14)), `font-family="${SANS}" font-size="14" fill="${c('faint')}"`));
	parts.push(`<line x1="${pad}" y1="${footTop + 24}" x2="${W - pad}" y2="${footTop + 24}" stroke="${c('line')}" stroke-width="1"/>`);
	parts.push(text(pad, footTop + 52, esc(fitText(m.image.footer, W - pad * 2, 15)), `font-family="${SANS}" font-size="15" fill="${c('faint')}"`));

	return { svg: wrap(W, H, c('bg'), SYM, parts), width: W, height: H };
}

/** Instagram's 4:5: title and pair, two wheels, the Big Three grid, the site name. No contacts list. */
export function buildPairInstagramSvg(
	a: Chart,
	b: Chart,
	wheelA: string,
	wheelB: string,
	_cross: CrossAspect[],
	labels: PairLabels,
	colors: ThemeColors,
	m: Messages,
	locale: Locale
): { svg: string; width: number; height: number } {
	const fonts = fontStacks(locale);
	const { SERIF, SANS } = fonts;
	const { width: W, height: H } = INSTAGRAM_SIZE;
	const c = (k: string) => colors[k] ?? '#888';
	const parts: string[] = [];
	const mid = W / 2;

	parts.push(text(mid, 66, esc(fitText(m.pair.imageTitle, W - 80, 46, true)), `font-family="${SERIF}" font-size="46" text-anchor="middle" fill="${c('ink')}"`));
	parts.push(text(mid, 112, esc(fitText(labels.pair, W - 80, 34, true)), `font-family="${SERIF}" font-size="34" text-anchor="middle" fill="${c('dim')}"`));

	const wheel = 480;
	const wheelTop = 150;
	const xA = 40;
	const xB = W - 40 - wheel;
	parts.push(placeWheel(wheelA, colors, xA, wheelTop, wheel));
	parts.push(placeWheel(wheelB, colors, xB, wheelTop, wheel));
	const chipY = wheelTop + wheel + 24;
	parts.push(chip(xA + wheel / 2, chipY, 52, labels.a, SIGN_GLYPHS[sunSign(a)], PAIR_CHIP_A, 30, wheel, fonts, c));
	parts.push(chip(xB + wheel / 2, chipY, 52, labels.b, SIGN_GLYPHS[sunSign(b)], PAIR_CHIP_B, 30, wheel, fonts, c));

	const grid = bigThreeGrid(a, b, labels, { x: 40, top: chipY + 52 + 60, width: W - 80, labelW: 190, rowH: 150, size: 44, chipSize: 30 }, fonts, c, m);
	parts.push(grid.markup);

	parts.push(text(mid, H - 36, esc(fitText(m.image.footer, W - 80, 18)), `font-family="${SANS}" font-size="18" text-anchor="middle" fill="${c('faint')}"`));
	return { svg: wrap(W, H, c('bg'), SYM, parts), width: W, height: H };
}

/** No dates in the name: the file travels with the shared picture, and the picture carries no birth data. */
export const pairImageFilename = (variant?: 'tall' | 'instagram') =>
	`natal-pair${variant === 'instagram' ? '-instagram' : ''}.png`;

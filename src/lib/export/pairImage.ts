/**
 * The pair picture: two wheels side by side, both people's Big Three, then everything the page's tables hold: the
 * aspects between the charts, and each person's chart data (positions, aspect staircase, elements), in the single
 * picture's light style. A tall sheet: it opens in full where it is shared, and an AI gets it all on one page.
 * Like the single picture, its header sits in the wheels' empty top-left corners: the title, the first person's
 * date, time and place and the settings over the left wheel, the second person's date, time and place over the
 * right wheel, in the middle of the sheet. The top-right corner holds the site's address, as on every picture.
 * (The owner chose to show both on 2026-11-08; the Instagram picture still carries no birth data.) No score.
 * Built as SVG strings like chartImage.ts, which also rasterises them.
 */
import { formatOrb } from '$lib/astro/format';
import { ASPECT_GLYPHS, ASPECT_TONE, BODY_GLYPHS, SIGN_GLYPHS, elementOf } from '$lib/astro/glyphs';
import type { CrossAspect } from '$lib/astro/synastry';
import type { Chart } from '$lib/astro/types';
import type { Locale, Messages } from '$lib/i18n';
import type { PairLabels } from '$lib/content/pair';
import type { ExportMeta } from './aiText';
import { INSTAGRAM_SIZE, IMAGE_WIDTH, WORDMARK_SIZE, chartTable, esc, fitText, fontStacks, humanDate, placeWheel, settingsParts, shrinkToFit, text, textWidth, wordmark, type PictureOptions, type ThemeColors } from './chartImage';

/** Room the wordmark takes in a page's top-right corner, kept free of the section title. */
const WORDMARK_ROOM = Math.round(WORDMARK_SIZE * 7.5);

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

/**
 * The two chips' texts at one size, so they look alike side by side. A long label (a saved name: "Leo (Alexandra
 * Konstantinova)") shrinks to two thirds of the size; one still too long drops the sign's name, which the glyph beside
 * it already says ("♌ Alexandra Konstantinova"), and only then is cut.
 */
function chipTexts(labels: PairLabels, m: Messages, maxW: number, size: number): { a: string; b: string; size: number } {
	const min = Math.round(size * 0.66);
	const pick = (label: string, who: string | null) => {
		const full = shrinkToFit(label, maxW, size, min, true, 2.2);
		return full.text === label ? full : shrinkToFit(who ?? m.people.you, maxW, size, min, true, 2.2);
	};
	const a = pick(labels.a, labels.whoA);
	const b = pick(labels.b, labels.whoB);
	const s = Math.min(a.size, b.size);
	const at = (t: { text: string; size: number }) => (t.size === s ? t.text : fitText(t.text, maxW - s * 2.2, s, true));
	return { a: at(a), b: at(b), size: s };
}

/** A rounded chip around a person's label (from chipTexts), centred on cx with its top at y. Returns its markup. */
function chip(cx: number, y: number, h: number, label: string, glyph: string, fill: string, size: number, fonts: ReturnType<typeof fontStacks>, c: (k: string) => string): string {
	const fit = { text: label, size };
	const w = Math.round(textWidth(fit.text, fit.size, true) + fit.size * 2.2);
	return (
		`<rect x="${Math.round(cx - w / 2)}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="${fill}"/>` +
		text(cx, y + h / 2, `<tspan font-family="${SYM}" fill="${c('ink')}">${glyph}</tspan> ${esc(fit.text)}`, `font-family="${fonts.SERIF}" font-size="${fit.size}" dominant-baseline="central" text-anchor="middle" fill="${c('ink')}"`)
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

/**
 * The aspects between the charts as on the page, closest first, in two columns (down the left, then down the
 * right): each person's planet, the aspect in its tone (framed under 1°), the other person's planet, the orb.
 * A header row names the people with their chips. Returns markup and its bottom.
 */
function crossTable(
	cross: CrossAspect[],
	labels: PairLabels,
	signs: { a: number; b: number },
	g: { x: number; top: number; width: number; gap: number },
	fonts: ReturnType<typeof fontStacks>,
	c: (k: string) => string,
	m: Messages
): { markup: string; bottom: number } {
	const out: string[] = [];
	const line = c('line');
	const colW = (g.width - g.gap) / 2;
	const whoW = Math.round(colW * 0.32);
	const aspW = Math.round(colW * 0.25);
	const orbW = colW - 2 * whoW - aspW;
	const headH = 44;
	const rowH = 38;
	const half = Math.ceil(cross.length / 2);
	const columns = [cross.slice(0, half), cross.slice(half)];
	/**
	 * The people in the header, as small chips in their colours. The glyph already says the sign, so a saved person's
	 * chip holds their name alone ("♊ Tanya"); someone not saved keeps the sign's name.
	 */
	const short = (who: string | null) => who ?? m.people.you;
	const tagText = { a: short(labels.whoA), b: short(labels.whoB) };
	const fits = (t: string) => textWidth(t, 13, true) <= whoW - 13 * 2.4;
	/** A chip, its left edge at x, in `room`: it shrinks to 13 px before it is cut. */
	const tag = (x: number, mid: number, label: string, sign: number, fill: string, room: number) => {
		const fit = shrinkToFit(label, room, 16, 13, true, 2.4);
		const w = Math.round(textWidth(fit.text, fit.size, true) + fit.size * 2.2);
		return (
			`<rect x="${x}" y="${mid - 14}" width="${w}" height="28" rx="14" fill="${fill}"/>` +
			text(x + w / 2, mid, `<tspan font-family="${SYM}" fill="${c('ink')}">${SIGN_GLYPHS[sign]}</tspan> ${esc(fit.text)}`, `font-family="${fonts.SERIF}" font-size="${fit.size}" dominant-baseline="central" text-anchor="middle" fill="${c('ink')}"`)
		);
	};
	const head = (t: string, x: number, mid: number, end = false) =>
		text(x, mid, esc(t.toUpperCase()), `font-family="${fonts.SANS}" font-size="11" font-weight="600" letter-spacing="1.4" dominant-baseline="central"${end ? ' text-anchor="end"' : ''} fill="${c('dim')}"`);
	/** A planet: its glyph in the metal colour, then its name; the angles are letters already, so their name alone. */
	const who = (id: CrossAspect['a'], x: number, mid: number) => {
		const glyph = BODY_GLYPHS[id];
		const name = esc(fitText(m.bodies[id], whoW - 34, 16));
		return (
			(glyph.isText ? '' : text(x + 11, mid, esc(glyph.glyph), `font-family="${SYM}" font-size="19" text-anchor="middle" dominant-baseline="central" fill="${c('metal')}"`)) +
			text(x + 28, mid, name, `font-family="${fonts.SANS}" font-size="16" font-weight="500" dominant-baseline="central" fill="${c('ink')}"`)
		);
	};
	columns.forEach((rows, k) => {
		if (!rows.length) return;
		const x = g.x + k * (colW + g.gap);
		const xs = { a: x, asp: x + whoW, b: x + whoW + aspW, orb: x + colW };
		const hm = g.top + headH / 2;
		// A name too long for its column takes the room of the column header beside it, which is left out then.
		const [fitA, fitB] = [fits(tagText.a), fits(tagText.b)];
		out.push(tag(xs.a, hm, tagText.a, signs.a, PAIR_CHIP_A, fitA ? whoW : whoW + aspW - 8));
		if (fitA) out.push(head(m.pair.aspect, xs.asp + 6, hm));
		out.push(tag(xs.b, hm, tagText.b, signs.b, PAIR_CHIP_B, fitB ? whoW : whoW + orbW - 4));
		if (fitB) out.push(head(m.pair.orb, xs.orb, hm, true));
		rows.forEach((r, i) => {
			const y = g.top + headH + i * rowH;
			const mid = y + rowH / 2;
			const tone = c(ASPECT_TONE[r.type]);
			out.push(`<line x1="${x}" y1="${y}" x2="${x + colW}" y2="${y}" stroke="${line}" stroke-width="1"/>`);
			out.push(who(r.a, xs.a, mid));
			// "conjunction" and longer names step down to 12 px before they are cut.
			const asp = shrinkToFit(m.aspects[r.type], aspW - 38, 15, 12);
			const aname = esc(asp.text);
			if (r.orb < 1) {
				const w = Math.round(32 + textWidth(asp.text, asp.size) + 8);
				out.push(`<rect x="${xs.asp + 2}" y="${mid - 13}" width="${Math.min(w, aspW - 4)}" height="26" rx="4" fill="none" stroke="${tone}" stroke-width="2"/>`);
			}
			out.push(text(xs.asp + 16, mid, ASPECT_GLYPHS[r.type], `font-family="${SYM}" font-size="19" text-anchor="middle" dominant-baseline="central" fill="${tone}"`));
			out.push(text(xs.asp + 32, mid, aname, `font-family="${fonts.SANS}" font-size="${asp.size}" dominant-baseline="central" fill="${c('ink')}"`));
			out.push(who(r.b, xs.b, mid));
			out.push(text(xs.orb, mid, esc(`${r.approx ? '≈ ' : ''}${formatOrb(r.orb)}`), `font-family="${fonts.MONO}" font-size="15" text-anchor="end" dominant-baseline="central" fill="${c('dim')}"`));
		});
		const bottom = g.top + headH + rows.length * rowH;
		out.push(`<line x1="${x}" y1="${bottom}" x2="${x + colW}" y2="${bottom}" stroke="${line}" stroke-width="1"/>`);
	});
	return { markup: out.join(''), bottom: g.top + headH + half * rowH };
}

const wrap = (W: number, H: number, bg: string, SYMBOLS: string, parts: string[]) =>
	`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">` +
	`<style>.sym{font-family:${SYMBOLS};font-variant-emoji:text}</style>` +
	`<rect width="${W}" height="${H}" fill="${bg}"/>` +
	parts.join('') +
	`</svg>`;

interface PairSheet {
	a: Chart;
	b: Chart;
	metas: { a: ExportMeta; b: ExportMeta };
	wheelA: string;
	wheelB: string;
	cross: CrossAspect[];
	labels: PairLabels;
	colors: ThemeColors;
	m: Messages;
	locale: Locale;
	/** Incognito: no date, time or place in the wheels' corners. */
	hidden: boolean;
}

/**
 * The pair picture's sections, each drawn into `parts` from a given top and returning where it ends: the head
 * (both wheels with their corner lines, the chips and the Big Three), the aspects between the charts, one
 * person's chart data, and the footer. The tall sheet stacks them all; the shared pages put them on pages.
 */
function pairSections(p: PairSheet) {
	const { a, b, metas, cross, labels, colors, m, locale } = p;
	const fonts = fontStacks(locale);
	const { SERIF, SANS } = fonts;
	const W = IMAGE_WIDTH;
	const pad = 20;
	const c = (k: string) => colors[k] ?? '#888';

	/** Both wheels with each person's lines in its top-left corner, the chips and the Big Three. */
	function head(parts: string[]): number {
		// Two wheels at equal size: 556 px leaves the axis degrees (about 1.75% of the size beyond the box) 40 px
		// apart. Low enough that each top corner holds its person's lines, as in the single picture.
		const wheel = 556;
		const wheelTop = 140;
		const xA = 24;
		const xB = W - 24 - wheel;

		// The header in each wheel's empty top-left corner. Not the circles themselves but the axis degrees
		// written just outside them (to about 52.5% of the size from the centre) limit each line; above the
		// circles a line may run to the wheel's middle, and the top-right corner holds the site's address.
		// A line shrinks down to 13 px before it is cut with an ellipsis.
		const R = wheel * 0.525;
		const ringTop = wheelTop + wheel / 2 - R;
		const half = (y: number) => {
			const d = Math.max(0, y - ringTop);
			return Math.sqrt(Math.max(0, 2 * R * d - d * d));
		};
		/** Where each wheel's corner starts: the sheet's margin for the left wheel, the right wheel's own box for it. */
		const start = { a: pad, b: xB };
		const room = (y: number, who: 'a' | 'b') => {
			const x0 = start[who];
			const centre = (who === 'a' ? xA : xB) + wheel / 2;
			if (y <= ringTop) return who === 'a' ? W / 2 - pad - 20 : centre + 60 - x0;
			return centre - half(y) - 12 - x0;
		};
		const corner = (body: string, y: number, size: number, attrs: string, who: 'a' | 'b', serif = false) => {
			const max = room(y + size * 0.3, who);
			let s = size;
			while (s > 13 && textWidth(body, s, serif) > max) s--;
			parts.push(text(start[who], y, esc(fitText(body, max, s, serif)), `${attrs} font-size="${s}"`));
		};
		corner(m.pair.imageTitle, 50, 34, `font-family="${SERIF}" fill="${c('ink')}"`, 'a', true);
		parts.push(wordmark(W - pad, 54, colors, fonts, m.image.generatedOn));
		/** A person's birth lines in their wheel's corner; none in incognito. */
		const birth = (who: 'a' | 'b') => {
			if (p.hidden) return;
			corner(humanDate(metas[who], m, locale), 80, 16, `font-family="${SANS}" fill="${c('dim')}"`, who);
			corner(metas[who].placeLabel, 102, 15, `font-family="${SANS}" fill="${c('dim')}"`, who);
		};
		birth('a');
		const settingsTop = p.hidden ? 80 : 130;
		settingsParts(a, m).forEach((t, i) => corner(t, settingsTop + i * 20, 14, `font-family="${SANS}" fill="${c('faint')}"`, 'a'));
		birth('b');
		parts.push(placeWheel(p.wheelA, colors, xA, wheelTop, wheel));
		parts.push(placeWheel(p.wheelB, colors, xB, wheelTop, wheel));

		// The people and their Big Three, compact: the tables carry the detail.
		const chipY = wheelTop + wheel + 20;
		const t = chipTexts(labels, m, wheel, 22);
		parts.push(chip(xA + wheel / 2, chipY, 36, t.a, SIGN_GLYPHS[sunSign(a)], PAIR_CHIP_A, t.size, fonts, c));
		parts.push(chip(xB + wheel / 2, chipY, 36, t.b, SIGN_GLYPHS[sunSign(b)], PAIR_CHIP_B, t.size, fonts, c));

		const grid = bigThreeGrid(a, b, labels, { x: pad, top: chipY + 36 + 28, width: W - pad * 2, labelW: 200, rowH: 56, size: 26, chipSize: 22 }, fonts, c, m);
		parts.push(grid.markup);
		return grid.bottom;
	}

	/** The aspects between the charts, all of them, closest first, under their title (24 px above `top`). */
	function between(parts: string[], top: number): number {
		parts.push(text(pad, top - 24, esc(fitText(m.pair.crossTitle, W - pad * 2 - WORDMARK_ROOM, 34, true)), `font-family="${SERIF}" font-size="34" fill="${c('ink')}"`));
		const t = cross.length
			? crossTable(cross, labels, { a: sunSign(a), b: sunSign(b) }, { x: pad, top, width: W - pad * 2, gap: 40 }, fonts, c, m)
			: { markup: text(pad, top + 22, esc(fitText(m.pair.noContacts, W - pad * 2, 18)), `font-family="${SANS}" font-size="18" fill="${c('dim')}"`), bottom: top + 40 };
		parts.push(t.markup);
		return t.bottom;
	}

	/** One person's chart data, the same table as the single picture's (its title 20 px above `top`). */
	function table(parts: string[], who: 'a' | 'b', top: number): number {
		const t = chartTable(who === 'a' ? a : b, { top, title: m.pair.chartDataOf(who === 'a' ? labels.a : labels.b), W, pad }, colors, m, locale);
		parts.push(t.markup);
		return t.bottom;
	}

	/**
	 * A rule and the site under it, starting at `top`; with `settings`, the settings line above them (the tall
	 * sheet's end), with `page` the page number on the right. Returns the sheet's height, in whole pixels: the
	 * tables are scaled to the width, so their rows end on fractions.
	 */
	function footer(parts: string[], top: number, opts: { settings?: boolean; page?: string } = {}): number {
		let y = top;
		if (opts.settings) {
			parts.push(text(pad, y, esc(fitText(settingsParts(a, m).join('  ·  '), W - pad * 2, 14)), `font-family="${SANS}" font-size="14" fill="${c('faint')}"`));
			y += 24;
		}
		parts.push(`<line x1="${pad}" y1="${y}" x2="${W - pad}" y2="${y}" stroke="${c('line')}" stroke-width="1"/>`);
		parts.push(text(pad, y + 28, esc(fitText(m.image.footer, W - pad * 2 - 80, 15)), `font-family="${SANS}" font-size="15" fill="${c('faint')}"`));
		if (opts.page) parts.push(text(W - pad, y + 28, opts.page, `font-family="${fonts.MONO}" font-size="15" text-anchor="end" fill="${c('faint')}"`));
		return Math.ceil(y + 52);
	}

	const sheet = (parts: string[], H: number) => ({ svg: wrap(W, H, c('bg'), SYM, parts), width: W, height: H });
	return { head, between, table, footer, sheet };
}

/**
 * The tall pair picture: everything on one sheet, for downloading (a file is never recompressed, so it can hold
 * it all at full size). Sharing to messengers uses buildPairPages instead.
 */
export function buildPairSvg(
	a: Chart,
	b: Chart,
	metas: { a: ExportMeta; b: ExportMeta },
	wheelA: string,
	wheelB: string,
	cross: CrossAspect[],
	labels: PairLabels,
	colors: ThemeColors,
	m: Messages,
	locale: Locale,
	opts: PictureOptions = {}
): { svg: string; width: number; height: number } {
	const s = pairSections({ a, b, metas, wheelA, wheelB, cross, labels, colors, m, locale, hidden: !!opts.hidden });
	const parts: string[] = [];
	const headBottom = s.head(parts);
	// The aspects between the charts right after the wheels: what the pair is about. Then each person's table.
	const crossBottom = s.between(parts, headBottom + 96);
	const aBottom = s.table(parts, 'a', crossBottom + 110);
	const bBottom = s.table(parts, 'b', aBottom + 110);
	return s.sheet(parts, s.footer(parts, bBottom + 52, { settings: true }));
}

/**
 * The same pair picture cut into pages for sharing: messengers shrink a shared photo to about 1280 px on its long
 * side (Telegram, WhatsApp), which left the tall sheet some 440 px wide and its tables unreadable. Each page is
 * no taller than 4:5, so it keeps about 1000 px of width there: the head, the aspects between the charts, then
 * each person's chart data. Numbered "1 / 4"… so they read in order as an album.
 */
export function buildPairPages(
	a: Chart,
	b: Chart,
	metas: { a: ExportMeta; b: ExportMeta },
	wheelA: string,
	wheelB: string,
	cross: CrossAspect[],
	labels: PairLabels,
	colors: ThemeColors,
	m: Messages,
	locale: Locale,
	opts: PictureOptions = {}
): { svg: string; width: number; height: number }[] {
	const s = pairSections({ a, b, metas, wheelA, wheelB, cross, labels, colors, m, locale, hidden: !!opts.hidden });
	const draws: ((parts: string[]) => number)[] = [
		(parts) => s.head(parts),
		(parts) => s.between(parts, 84),
		(parts) => s.table(parts, 'a', 80),
		(parts) => s.table(parts, 'b', 80)
	];
	return draws.map((draw, i) => {
		const parts: string[] = [];
		const bottom = draw(parts);
		// The first page has the address in its header; the others get it level with their section title.
		if (i > 0) parts.push(wordmark(IMAGE_WIDTH - 20, 60, colors, fontStacks(locale), m.image.generatedOn));
		return s.sheet(parts, s.footer(parts, bottom + 44, { page: `${i + 1} / ${draws.length}` }));
	});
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
	parts.push(wordmark(W - 36, 66, colors, fonts, m.image.generatedOn));
	const names = shrinkToFit(labels.pair, W - 80, 34, 24, true);
	parts.push(text(mid, 112, esc(names.text), `font-family="${SERIF}" font-size="${names.size}" text-anchor="middle" fill="${c('dim')}"`));

	const wheel = 480;
	const wheelTop = 150;
	const xA = 40;
	const xB = W - 40 - wheel;
	parts.push(placeWheel(wheelA, colors, xA, wheelTop, wheel));
	parts.push(placeWheel(wheelB, colors, xB, wheelTop, wheel));
	const chipY = wheelTop + wheel + 24;
	const t = chipTexts(labels, m, wheel, 30);
	parts.push(chip(xA + wheel / 2, chipY, 52, t.a, SIGN_GLYPHS[sunSign(a)], PAIR_CHIP_A, t.size, fonts, c));
	parts.push(chip(xB + wheel / 2, chipY, 52, t.b, SIGN_GLYPHS[sunSign(b)], PAIR_CHIP_B, t.size, fonts, c));

	const grid = bigThreeGrid(a, b, labels, { x: 40, top: chipY + 52 + 60, width: W - 80, labelW: 190, rowH: 150, size: 44, chipSize: 30 }, fonts, c, m);
	parts.push(grid.markup);

	parts.push(text(mid, H - 36, esc(fitText(m.image.footer, W - 80, 18)), `font-family="${SANS}" font-size="18" text-anchor="middle" fill="${c('faint')}"`));
	return { svg: wrap(W, H, c('bg'), SYM, parts), width: W, height: H };
}

/** No dates in the name: the file travels with the shared picture, and the picture carries no birth data. */
export const pairImageFilename = (variant?: 'tall' | 'instagram') =>
	`natal-pair${variant === 'instagram' ? '-instagram' : ''}.png`;

/** A shared page's file name, numbered so the album keeps its order: natal-pair-1.png… */
export const pairPageFilename = (n: number) => `natal-pair-${n}.png`;

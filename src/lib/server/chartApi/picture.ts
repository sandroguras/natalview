// The site's saved chart picture (Instagram format), drawn on the server for the Telegram bot: the same builder the
// page uses, always incognito and light, then rasterised by resvg with the vendored picture fonts.
import type { ExportMeta } from '$lib/export/aiText';
import { buildInstagramSvg, LIGHT_COLORS } from '$lib/export/chartImage';
import type { Chart } from '$lib/astro/types';
import type { Locale, Messages } from '$lib/i18n';
import { PICTURE_DEFAULT_FAMILY, pictureFontFiles } from './pictureFonts';
import { renderPng } from './png';
import { renderWheel } from './wheel';

/** Birth data the picture never shows: incognito drops it, and the builder never receives it. */
export const NO_META: ExportMeta = { date: '', time: null, offsetSeconds: 0, tz: 'UTC', placeLabel: '', lat: 0, lon: 0 };

/** The site's Instagram picture, incognito, light. `wheel` defaults to renderWheel(chart). */
export function pictureSvg(chart: Chart, m: Messages, locale: Locale, wheel = renderWheel(chart)): string {
	return buildInstagramSvg(chart, NO_META, wheel, LIGHT_COLORS, m, locale, { hidden: true }).svg;
}

/** What resvg needs on top: the text-presentation selectors (U+FE0E) removed; no symbol font on the server knows them. */
export function toResvg(svg: string): string {
	return svg.replace(/︎/g, '');
}

/** The 1080x1350 PNG. */
export function picturePng(chart: Chart, m: Messages, locale: Locale): Uint8Array {
	return renderPng(toResvg(pictureSvg(chart, m, locale)), 1080, { files: pictureFontFiles(locale), defaultFamily: PICTURE_DEFAULT_FAMILY });
}

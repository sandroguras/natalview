// The site's saved chart picture (Instagram format), drawn on the server for the Telegram bot: the same builder the
// page uses, always incognito and light, then rasterised by resvg with the vendored picture fonts.
import type { ExportMeta } from '$lib/export/aiText';
import { buildInstagramSvg, LIGHT_COLORS } from '$lib/export/chartImage';
import type { Chart } from '$lib/astro/types';
import { initCharts } from '$lib/astro/ephemeris';
import { loadMessages, type Locale, type Messages } from '$lib/i18n';
import { castRequest } from './compute';
import { json, logFailure, readChartRequest } from './handle';
import { PICTURE_DEFAULT_FAMILY, pictureFontFiles } from './pictureFonts';
import { renderPng } from './png';
import { renderWheel } from './wheel';

/** Birth data the picture never shows: incognito drops it, and the builder never receives it. */
export const NO_META: ExportMeta = {
	date: '',
	time: null,
	offsetSeconds: 0,
	tz: 'UTC',
	placeLabel: '',
	lat: 0,
	lon: 0
};

/** The site's Instagram picture, incognito, light. `wheel` defaults to renderWheel(chart). */
export function pictureSvg(chart: Chart, m: Messages, locale: Locale, wheel = renderWheel(chart)): string {
	return buildInstagramSvg(chart, NO_META, wheel, LIGHT_COLORS, m, locale, { hidden: true }).svg;
}

/** What resvg needs on top: the text-presentation selectors (U+FE0E) removed; no symbol font on the server knows them. */
export function toResvg(svg: string): string {
	return svg.replace(/\uFE0E/g, '');
}

/** The 1080x1350 PNG. */
export function picturePng(chart: Chart, m: Messages, locale: Locale): Uint8Array {
	return renderPng(toResvg(pictureSvg(chart, m, locale)), 1080, {
		files: pictureFontFiles(locale),
		defaultFamily: PICTURE_DEFAULT_FAMILY
	});
}

/** Languages the picture refuses: no Chinese or Japanese fonts are vendored, so those pictures cannot be drawn. */
const PICTURE_REFUSED_LANGS: readonly string[] = ['zh', 'ja'];

/**
 * POST /api/chart-picture: the /api/fingerprint body without `size` and `theme` (ignored). Answers the PNG, or what
 * /api/fingerprint answers when there is none. A refused language answers like an unknown one.
 */
export async function handleChartPicture(raw: string, auth: string | null, deps: { key: string }): Promise<Response> {
	const read = readChartRequest(raw, auth, deps.key);
	if (read instanceof Response) return read;
	const { req } = read;
	if (PICTURE_REFUSED_LANGS.includes(req.lang)) return json(400, { error: 'bad_request' });
	try {
		await initCharts(read.req);
		const cast = castRequest(req);
		if (!cast.ok) return json(200, cast.reply);
		const png = picturePng(cast.chart, await loadMessages(req.lang), req.lang);
		return new Response(png as BodyInit, {
			status: 200,
			headers: { 'content-type': 'image/png', 'cache-control': 'no-store' }
		});
	} catch (err) {
		logFailure('chart-picture', err);
		return json(500, { error: 'unavailable' });
	}
}

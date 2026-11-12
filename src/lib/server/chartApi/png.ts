// Rasterises the fingerprint SVG for the Telegram bot (renderPng also draws the chart picture, with its own fonts).
// resvg has no system fonts on Vercel, so the fingerprint's one piece of text (the wordmark) is set in vendored
// Cormorant Garamond TTFs.
import { mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Resvg } from '@resvg/resvg-js';
import { initEphemeris } from '$lib/astro/ephemeris';
import { fingerprintSvg } from '$lib/fingerprint/svg';
import { castRequest, isObject, parseChartRequest } from './compute';
import { authorized, json, logFailure, MAX_BODY_CHARS } from './handle';
// `?inline` makes Vite embed each file in the server bundle as a data URI, so the fonts always travel with the
// function and no file path has to survive bundling.
import regular from '../fonts/CormorantGaramond-Regular.ttf?inline';
import medium from '../fonts/CormorantGaramond-Medium.ttf?inline';
import italic from '../fonts/CormorantGaramond-Italic.ttf?inline';

// resvg-js 2.6 loads fonts only from files, so the embedded fonts are written once per instance to the temp dir.
let fontFiles: string[] | undefined;
function fonts(): string[] {
	if (fontFiles) return fontFiles;
	const dir = join(tmpdir(), 'natalview-fonts');
	mkdirSync(dir, { recursive: true });
	return (fontFiles = [regular, medium, italic].map((uri, i) => {
		const file = join(dir, `cormorant-${i}.ttf`);
		writeFileSync(file, Buffer.from(uri.slice(uri.indexOf(',') + 1), 'base64'));
		return file;
	}));
}

/**
 * The SVG as a PNG `width` pixels wide. `font` names the font files and the family resvg falls back to; the
 * fingerprint keeps its Cormorant Garamond by default.
 */
export function renderPng(svg: string, width: number, font?: { files: string[]; defaultFamily: string }): Uint8Array {
	const { files, defaultFamily } = font ?? { files: fonts(), defaultFamily: 'Cormorant Garamond' };
	return new Resvg(svg, {
		fitTo: { mode: 'width', value: width },
		font: { loadSystemFonts: false, fontFiles: files, defaultFontFamily: defaultFamily }
	})
		.render()
		.asPng();
}

const SIZE_DEFAULT = 1080;

/**
 * POST /api/fingerprint: a ChartRequest plus optional `size` (clamped to 256..2048) and `theme`. Answers the
 * PNG, or, when the birth cannot be cast (gap, overlap, invalid), the same JSON reply as /api/chart.
 */
export async function handleFingerprint(raw: string, auth: string | null, deps: { key: string }): Promise<Response> {
	if (!authorized(auth, deps.key)) return json(401, { error: 'unauthorized' });
	if (raw.length > MAX_BODY_CHARS) return json(400, { error: 'bad_request' });
	let body: unknown;
	try {
		body = JSON.parse(raw);
	} catch {
		return json(400, { error: 'bad_request' });
	}
	const req = parseChartRequest(body);
	if (!req || !isObject(body)) return json(400, { error: 'bad_request' });
	const { size: rawSize, theme = 'light' } = body;
	if (rawSize !== undefined && (typeof rawSize !== 'number' || !Number.isFinite(rawSize))) return json(400, { error: 'bad_request' });
	if (theme !== 'light' && theme !== 'dark') return json(400, { error: 'bad_request' });
	const size = Math.min(2048, Math.max(256, Math.round(rawSize ?? SIZE_DEFAULT)));
	try {
		await initEphemeris();
		const cast = castRequest(req);
		if (!cast.ok) return json(200, cast.reply);
		const png = renderPng(fingerprintSvg(cast.chart, { size, theme, wordmark: true }), size);
		return new Response(png as BodyInit, { status: 200, headers: { 'content-type': 'image/png', 'cache-control': 'no-store' } });
	} catch (err) {
		logFailure('fingerprint', err);
		return json(500, { error: 'unavailable' });
	}
}

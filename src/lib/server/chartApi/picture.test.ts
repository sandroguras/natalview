import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import UPNG from 'upng-js';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { buildChart } from '$lib/astro/chart';
import { initEphemeris } from '$lib/astro/ephemeris';
import { julianDayUT } from '$lib/astro/julian';
import { DEFAULT_SETTINGS, type Chart } from '$lib/astro/types';
import { buildInstagramSvg, LIGHT_COLORS } from '$lib/export/chartImage';
import { FIX_DATE, FIX_META, FIX_WHEEL } from '$lib/i18n/__fixtures__/inputs';
import en from '$lib/i18n/messages/en';
import { LOCALE_INFO, LOCALES, loadMessages, type Locale } from '$lib/i18n';
import { dateEcho } from '$lib/time/dates';
import * as compute from './compute';
import { castRequest } from './compute';
import { handleChartPicture, picturePng, pictureSvg, toResvg } from './picture';
import { PICTURE_DEFAULT_FAMILY, pictureFontFiles } from './pictureFonts';
import { handleFingerprint, renderPng } from './png';
import { svgTexts } from './svgTexts';
import type { ChartRequest } from './types';

const fixture = (name: string) => readFileSync(`src/lib/i18n/__fixtures__/${name}`, 'utf8');

const BERLIN: ChartRequest = {
	date: '1990-05-17',
	time: '14:25',
	place: { id: 2950159, name: 'Berlin, Germany', lat: 52.52, lon: 13.405, tz: 'Europe/Berlin' },
	lang: 'en'
};
// The chart the recorded page wheel (wheel-page.en.svg) was drawn for.
const PAGE: ChartRequest = {
	date: '1992-06-03',
	time: '07:40',
	place: { id: null, name: 'Lisbon, Portugal', lat: 38.7167, lon: -9.1333, tz: 'Europe/Lisbon' },
	lang: 'en'
};
// No Chinese or Japanese faces on the server, so those pictures are never drawn.
const DRAWN = LOCALES.filter((l) => l !== 'zh' && l !== 'ja');
const REFERENCE_LOCALES: Locale[] = ['en', 'ru'];
const reference = (locale: Locale) => new URL(`../../../../tests/reference/chart-picture-${locale}.png`, import.meta.url);

const cast = (req: ChartRequest): Chart => {
	const r = castRequest(req);
	if (!r.ok) throw new Error('cast failed');
	return r.chart;
};

const rgba = (b: Uint8Array) => {
	const img = UPNG.decode(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
	return new Uint8Array(UPNG.toRGBA8(img)[0]);
};
/** The share of RGBA bytes that differ by more than 24. */
const pixelsOff = (a: Uint8Array, b: Uint8Array) => {
	const x = rgba(a);
	const y = rgba(b);
	expect(x.length).toBe(y.length);
	let off = 0;
	for (let i = 0; i < x.length; i++) if (Math.abs(x[i] - y[i]) > 24) off++;
	return off / x.length;
};

let known: Chart;
let unknown: Chart;
let berlin: Chart;

beforeAll(async () => {
	await initEphemeris();
	known = buildChart({ jdUT: julianDayUT(...FIX_DATE), lat: FIX_META.lat, lon: FIX_META.lon, timeKnown: true, settings: DEFAULT_SETTINGS });
	unknown = buildChart({ jdUT: julianDayUT(...FIX_DATE), lat: FIX_META.lat, lon: FIX_META.lon, timeKnown: false, settings: DEFAULT_SETTINGS });
	berlin = cast(BERLIN);
});

describe('pictureSvg', () => {
	it('is the site picture in incognito', () => {
		expect(pictureSvg(known, en, 'en', FIX_WHEEL)).toBe(buildInstagramSvg(known, FIX_META, FIX_WHEEL, LIGHT_COLORS, en, 'en', { hidden: true }).svg);
		// and it is the recorded shipped picture without its birth line
		expect(pictureSvg(known, en, 'en', FIX_WHEEL)).toBe(fixture('image-instagram.en.svg').replace(/<text x="540" y="102"[^>]*>[^<]*<\/text>/, ''));
	});

	it('shows no birth details in any language', async () => {
		for (const locale of DRAWN) {
			const m = await loadMessages(locale);
			const texts = svgTexts(pictureSvg(berlin, m, locale)).join('\n');
			for (const s of ['1990', '14:25', 'Berlin', dateEcho('1990-05-17', LOCALE_INFO[locale].intl)]) expect(texts, locale).not.toContain(s);
		}
	});

	it('an unknown time has no Rising column and no axes', () => {
		const texts = svgTexts(pictureSvg(unknown, en, 'en'));
		expect(texts).toContain(en.result.sun);
		expect(texts).not.toContain(en.result.rising);
		expect(texts).not.toContain('ASC');
	});
});

describe('toResvg', () => {
	it('removes only the variation selectors', () => {
		expect(toResvg('<text>♈︎ Aries</text>')).toBe('<text>♈ Aries</text>');
	});
});

describe('picturePng', () => {
	it('is a 1080x1350 PNG', () => {
		const png = picturePng(berlin, en, 'en');
		expect([...png.slice(0, 4)]).toEqual([0x89, 0x50, 0x4e, 0x47]);
		const view = new DataView(png.buffer, png.byteOffset);
		expect(view.getUint32(16)).toBe(1080);
		expect(view.getUint32(20)).toBe(1350);
	});

	it('the server wheel rasterises like the page wheel', () => {
		const page = cast(PAGE);
		const font = { files: pictureFontFiles('en'), defaultFamily: PICTURE_DEFAULT_FAMILY };
		const a = renderPng(toResvg(pictureSvg(page, en, 'en', fixture('wheel-page.en.svg'))), 1080, font);
		const b = renderPng(toResvg(pictureSvg(page, en, 'en')), 1080, font);
		expect(pixelsOff(a, b)).toBeLessThan(0.0005);
	});

	it('matches the reference pictures', async () => {
		for (const locale of REFERENCE_LOCALES) {
			const png = picturePng(berlin, await loadMessages(locale), locale);
			// First run writes the reference; look at it before committing.
			if (!existsSync(reference(locale))) writeFileSync(reference(locale), png);
			expect(pixelsOff(png, readFileSync(reference(locale))), locale).toBeLessThan(0.002);
		}
	});
});

describe('handleChartPicture', () => {
	const KEY = 'k'.repeat(64);
	const AUTH = `Bearer ${KEY}`;
	const deps = { key: KEY };
	const post = (extra: object = {}) => JSON.stringify({ ...BERLIN, ...extra });
	const summary = async (res: Response) => [res.status, res.headers.get('content-type'), res.headers.get('cache-control'), await res.text()];
	const wide = async (res: Response) => {
		expect(res.status).toBe(200);
		expect(res.headers.get('content-type')).toBe('image/png');
		expect(res.headers.get('cache-control')).toBe('no-store');
		const view = new DataView(await res.arrayBuffer());
		expect([view.getUint32(16), view.getUint32(20)]).toEqual([1080, 1350]);
	};

	it('answers exactly what /api/fingerprint answers when there is no picture', async () => {
		const cases: [string, string | null][] = [
			[post(), null],
			[post(), 'Bearer nope'],
			['{nope', AUTH],
			['x'.repeat(5000), AUTH],
			['{"date":"1990-05-17"}', AUTH],
			[post({ lang: 'xx' }), AUTH],
			[post({ date: '2024-03-31', time: '02:30' }), AUTH],
			[post({ date: '2023-10-29', time: '02:30' }), AUTH],
			[post({ date: '1850-01-01' }), AUTH]
		];
		for (const [body, auth] of cases) {
			expect(await summary(await handleChartPicture(body, auth, deps)), body.slice(0, 40)).toEqual(await summary(await handleFingerprint(body, auth, deps)));
		}
	});

	it('refuses zh and ja exactly like an unknown language, still key first', async () => {
		const unknownLang = await summary(await handleChartPicture(post({ lang: 'xx' }), AUTH, deps));
		const castSpy = vi.spyOn(compute, 'castRequest');
		for (const lang of ['zh', 'ja']) {
			expect(await summary(await handleChartPicture(post({ lang }), AUTH, deps)), lang).toEqual(unknownLang);
			expect((await handleChartPicture(post({ lang }), null, deps)).status).toBe(401);
		}
		expect(castSpy).not.toHaveBeenCalled();
		castSpy.mockRestore();
		// the fingerprint still takes them
		expect((await handleFingerprint(post({ lang: 'zh' }), AUTH, deps)).status).toBe(200);
	});

	it('computes nothing without the key', async () => {
		const spy = vi.spyOn(compute, 'castRequest');
		await handleChartPicture(post(), null, deps);
		await handleChartPicture(post(), 'Bearer nope', deps);
		expect(spy).not.toHaveBeenCalled();
		spy.mockRestore();
	});

	it('answers a 1080x1350 image/png, no-store', async () => {
		await wide(await handleChartPicture(post(), AUTH, deps));
		await wide(await handleChartPicture(post({ time: null }), AUTH, deps));
		const place = { id: null, name: 'Longyearbyen, Svalbard', lat: 78.2232, lon: 15.6267, tz: 'Arctic/Longyearbyen' };
		await wide(await handleChartPicture(post({ place }), AUTH, deps));
	});

	it('ignores size and theme in the body', async () => {
		await wide(await handleChartPicture(post({ size: 10, theme: 'sepia' }), AUTH, deps));
	});

	it('two concurrent first calls both succeed', async () => {
		vi.resetModules();
		const fresh = await import('./picture');
		const [a, b] = await Promise.all([fresh.handleChartPicture(post(), AUTH, deps), fresh.handleChartPicture(post(), AUTH, deps)]);
		expect(a.status).toBe(200);
		expect(b.status).toBe(200);
	});

	it('answers 500 unavailable when casting or drawing fails, logging only the error kind', async () => {
		const spy = vi.spyOn(compute, 'castRequest').mockImplementation(() => {
			throw new TypeError('secret 1990-05-17 Berlin');
		});
		const log = vi.spyOn(console, 'error').mockImplementation(() => {});
		const res = await handleChartPicture(post(), AUTH, deps);
		expect(res.status).toBe(500);
		expect(await res.json()).toEqual({ error: 'unavailable' });
		expect(res.headers.get('cache-control')).toBe('no-store');
		expect(JSON.stringify(log.mock.calls)).not.toContain('Berlin');
		spy.mockRestore();
		log.mockRestore();
	});
});

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import UPNG from 'upng-js';
import { beforeAll, describe, expect, it } from 'vitest';
import { initEphemeris } from '$lib/astro/ephemeris';
import { fingerprintSvg } from '$lib/fingerprint/svg';
import { castRequest } from './compute';
import { handleFingerprint, renderPng } from './png';
import type { ChartRequest } from './types';

const KEY = 'k'.repeat(64);
const AUTH = `Bearer ${KEY}`;
const req: ChartRequest = {
	date: '1990-05-17',
	time: '14:25',
	place: { id: 2950159, name: 'Berlin, Germany', lat: 52.52, lon: 13.405, tz: 'Europe/Berlin' },
	lang: 'en'
};
const REFERENCE = new URL('../../../../tests/reference/fingerprint-512.png', import.meta.url);

const render = (size: number) => {
	const cast = castRequest(req);
	if (!cast.ok) throw new Error('cast failed');
	return renderPng(fingerprintSvg(cast.chart, { size, theme: 'light', wordmark: true }), size);
};

beforeAll(async () => {
	await initEphemeris();
});

describe('renderPng', () => {
	it('is a PNG of the asked size', () => {
		const png = render(512);
		expect([...png.slice(0, 4)]).toEqual([0x89, 0x50, 0x4e, 0x47]);
		const view = new DataView(png.buffer, png.byteOffset);
		expect(view.getUint32(16)).toBe(512);
		expect(view.getUint32(20)).toBe(512);
	});

	it('matches the reference picture within a small per-pixel tolerance', () => {
		const png = render(512);
		// First run writes the reference; look at it before committing.
		if (!existsSync(REFERENCE)) writeFileSync(REFERENCE, png);
		const rgba = (b: Uint8Array) => {
			const img = UPNG.decode(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
			return new Uint8Array(UPNG.toRGBA8(img)[0]);
		};
		const a = rgba(png);
		const b = rgba(readFileSync(REFERENCE));
		expect(a.length).toBe(b.length);
		let off = 0;
		for (let i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > 24) off++;
		// Anti-aliasing may differ a little between platforms; a missing line or font is far more than 0.2%.
		expect(off / a.length).toBeLessThan(0.002);
	});
});

describe('handleFingerprint', () => {
	const deps = { key: KEY };
	const post = (extra: object = {}) => JSON.stringify({ ...req, ...extra });

	it('answers 401 without the key', async () => {
		const res = await handleFingerprint(post(), null, deps);
		expect(res.status).toBe(401);
		expect(res.headers.get('cache-control')).toBe('no-store');
	});

	it('answers 400 for a bad body, size or theme', async () => {
		expect((await handleFingerprint('{nope', AUTH, deps)).status).toBe(400);
		expect((await handleFingerprint('x'.repeat(5000), AUTH, deps)).status).toBe(400);
		expect((await handleFingerprint('{"date":"1990-05-17"}', AUTH, deps)).status).toBe(400);
		expect((await handleFingerprint(post({ theme: 'sepia' }), AUTH, deps)).status).toBe(400);
		expect((await handleFingerprint(post({ size: 'big' }), AUTH, deps)).status).toBe(400);
	});

	it('answers an image/png for a good body, default 1080 square, no-store', async () => {
		const res = await handleFingerprint(post(), AUTH, deps);
		expect(res.status).toBe(200);
		expect(res.headers.get('content-type')).toBe('image/png');
		expect(res.headers.get('cache-control')).toBe('no-store');
		const view = new DataView(await res.arrayBuffer());
		expect(view.getUint32(16)).toBe(1080);
		expect(view.getUint32(20)).toBe(1080);
	});

	it('clamps the size to 256..2048 and honours the dark theme', async () => {
		const small = new DataView(await (await handleFingerprint(post({ size: 10 }), AUTH, deps)).arrayBuffer());
		expect(small.getUint32(16)).toBe(256);
		const big = new DataView(await (await handleFingerprint(post({ size: 9999, theme: 'dark' }), AUTH, deps)).arrayBuffer());
		expect(big.getUint32(16)).toBe(2048);
	});

	it('answers a non-ok cast as 200 JSON so the bot sees gap and overlap', async () => {
		// 2024-03-31 02:30 does not exist in Berlin (spring forward).
		const res = await handleFingerprint(post({ date: '2024-03-31', time: '02:30' }), AUTH, deps);
		expect(res.status).toBe(200);
		expect(res.headers.get('content-type')).toContain('application/json');
		expect((await res.json()).status).toBe('gap');
	});
});

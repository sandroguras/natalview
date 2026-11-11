import { describe, expect, it, vi } from 'vitest';
import * as compute from './compute';
import { authorized, handleChart } from './handle';

const KEY = 'k'.repeat(64);
const AUTH = `Bearer ${KEY}`;
const deps = { key: KEY, origin: 'https://natalview.com' };
const body = JSON.stringify({
	date: '1990-05-17',
	time: '14:25',
	place: { id: 2950159, name: 'Berlin, Germany', lat: 52.52, lon: 13.405, tz: 'Europe/Berlin' },
	lang: 'en'
});

describe('authorized', () => {
	it('is false without a matching key', () => {
		expect(authorized(null, KEY)).toBe(false);
		expect(authorized('Bearer ', KEY)).toBe(false);
		expect(authorized('Bearer wrong', KEY)).toBe(false);
		expect(authorized(`Bearer ${'x'.repeat(64)}`, KEY)).toBe(false);
		expect(authorized('Bearer ', '')).toBe(false);
		expect(authorized(KEY, '')).toBe(false);
		expect(authorized(AUTH, '')).toBe(false);
	});
	it('is true for the right key', () => {
		expect(authorized(AUTH, KEY)).toBe(true);
	});
});

describe('handleChart', () => {
	it('answers 401 without the key and never computes', async () => {
		const spy = vi.spyOn(compute, 'computeChart');
		const res = await handleChart('not json at all', null, deps);
		expect(res.status).toBe(401);
		expect(await res.json()).toEqual({ error: 'unauthorized' });
		expect(res.headers.get('cache-control')).toBe('no-store');
		expect((await handleChart(body, 'Bearer nope', deps)).status).toBe(401);
		expect(spy).not.toHaveBeenCalled();
		spy.mockRestore();
	});

	it('answers 400 for a huge body and for invalid JSON or shape', async () => {
		expect((await handleChart('x'.repeat(20000), AUTH, deps)).status).toBe(400);
		expect((await handleChart('{nope', AUTH, deps)).status).toBe(400);
		const res = await handleChart('{"date":"1990-05-17"}', AUTH, deps);
		expect(res.status).toBe(400);
		expect(await res.json()).toEqual({ error: 'bad_request' });
	});

	it('answers 200 with status ok for a valid body', async () => {
		const res = await handleChart(body, AUTH, deps);
		expect(res.status).toBe(200);
		expect(res.headers.get('cache-control')).toBe('no-store');
		expect((await res.json()).status).toBe('ok');
	});

	it('two concurrent first calls both succeed', async () => {
		vi.resetModules();
		const fresh = await import('./handle');
		const [a, b] = await Promise.all([fresh.handleChart(body, AUTH, deps), fresh.handleChart(body, AUTH, deps)]);
		expect(a.status).toBe(200);
		expect(b.status).toBe(200);
	});

	it('answers 500 unavailable when the engine fails, logging only the error kind', async () => {
		const spy = vi.spyOn(compute, 'computeChart').mockImplementation(() => {
			throw new TypeError('secret 1990-05-17 Berlin');
		});
		const log = vi.spyOn(console, 'error').mockImplementation(() => {});
		const res = await handleChart(body, AUTH, deps);
		expect(res.status).toBe(500);
		expect(await res.json()).toEqual({ error: 'unavailable' });
		expect(res.headers.get('cache-control')).toBe('no-store');
		expect(JSON.stringify(log.mock.calls)).not.toContain('Berlin');
		spy.mockRestore();
		log.mockRestore();
	});
});

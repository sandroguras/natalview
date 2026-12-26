import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';
import { findPlaces, handlePlaces } from './places';

const diskFetch = (async (url: string) => {
	try {
		const text = await readFile(`static${url}`, 'utf8');
		return new Response(text, { status: 200 });
	} catch {
		return new Response('', { status: 404 });
	}
}) as unknown as typeof fetch;

describe('findPlaces', () => {
	it('finds Kyiv in Ukrainian', async () => {
		const [first] = await findPlaces('Київ', 'uk', diskFetch);
		expect(first.id).toBe(703448);
		expect(first.label).toBe('Київ, Україна');
		expect(first.lookupName).toBe('Kyiv');
	});
	it('finds Moscow in Russian', async () => {
		const [first] = await findPlaces('Москва', 'ru', diskFetch);
		expect(first.id).toBe(524901);
		expect(first.label).toMatch(/Россия/);
	});
	it('finds Kharkiv and Lviv', async () => {
		expect((await findPlaces('Харьков', 'ru', diskFetch))[0].id).toBe(706483);
		expect((await findPlaces('Львів', 'uk', diskFetch))[0].id).toBe(702550);
	});
	it('answers an empty list for an empty query and at most 5 hits', async () => {
		expect(await findPlaces('', 'en', diskFetch)).toEqual([]);
		expect((await findPlaces('San', 'en', diskFetch)).length).toBeLessThanOrEqual(5);
	});
	it('hits carry the fields of an ApiPlace', async () => {
		const [h] = await findPlaces('Berlin', 'en', diskFetch);
		expect(h).toMatchObject({ id: 2950159, tz: 'Europe/Berlin' });
		expect(typeof h.lat).toBe('number');
		expect(h.name).toBe(h.label);
	});
});

describe('handlePlaces', () => {
	const deps = { key: 'secret', fetchFn: diskFetch };
	const body = (b: unknown) => JSON.stringify(b);
	it('is 401 without the key, before looking at the body', async () => {
		expect((await handlePlaces(body({ q: 'Berlin', lang: 'en' }), null, deps)).status).toBe(401);
		expect((await handlePlaces('not json', null, deps)).status).toBe(401);
	});
	it('is 400 for bad JSON, a missing or unknown lang, a missing or long q', async () => {
		const auth = 'Bearer secret';
		expect((await handlePlaces('{oops', auth, deps)).status).toBe(400);
		expect((await handlePlaces(body({ q: 'Berlin' }), auth, deps)).status).toBe(400);
		expect((await handlePlaces(body({ q: 'Berlin', lang: 'xx' }), auth, deps)).status).toBe(400);
		expect((await handlePlaces(body({ lang: 'en' }), auth, deps)).status).toBe(400);
		expect((await handlePlaces(body({ q: 'a'.repeat(101), lang: 'en' }), auth, deps)).status).toBe(400);
	});
	it('answers places', async () => {
		const res = await handlePlaces(body({ q: 'Berlin', lang: 'en' }), 'Bearer secret', deps);
		expect(res.status).toBe(200);
		expect(res.headers.get('cache-control')).toBe('no-store');
		expect((await res.json()).places[0].id).toBe(2950159);
	});
});

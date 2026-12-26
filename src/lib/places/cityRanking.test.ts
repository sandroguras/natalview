import { describe, expect, it, vi } from 'vitest';
import { cityNames, localizedPlace } from './localized';
import { indexPlaces, loadPlaces, searchPlaces } from './search';

describe('localized city ranking', () => {
	const fromDisk: typeof fetch = async (url) => {
		const { readFile } = await import('node:fs/promises');
		try {
			return new Response(await readFile('static' + String(url), 'utf8'));
		} catch {
			return new Response('', { status: 404 });
		}
	};
	it.each([
		['Roma', 3169070],
		['Merida', 3523349],
		['Londres', 2643743],
		['Moscú', 524901],
		['Şanghay', 1796236],
		['Делі', 1273294],
		['Кишинів', 618426],
		['キーウ', 703448],
		['キエフ', 703448],
		['上海', 1796236],
		['Zapopan', 3979770]
	] as const)('finds %s by ID', async (q, id) => {
		const matches = searchPlaces(await loadPlaces(q, fromDisk), q);
		expect(matches[0]?.id).toBe(id);
		expect(new Set(matches.map((h) => h.id)).size).toBe(matches.length);
		if (q === 'キエフ') expect(matches[0].formerly).toBe(q);
		if (q === 'Roma') expect(matches.some((h) => h.countryCode === 'LS')).toBe(true);
	});
	it('treats punctuation consistently for historic Japanese spellings', () => {
		const index = indexPlaces({
			v: 1,
			countries: {},
			rows: [[1, 'Example', 'JP', '', 0, 0, 'Asia/Tokyo', 1, [], ['オールド・タウン']]]
		});
		expect(searchPlaces(index, 'オールドタウン')[0]?.formerly).toBe('オールド・タウン');
	});
	it.each(['アル・アイン', '德拉·伊斯·梅尔汗'])('accepts punctuation in %s', async (q) => {
		const hits = searchPlaces(await loadPlaces(q, fromDisk), q);
		expect(hits[0]?.alt).toContain(q);
	});

	it.each([
		['fr', 'Londres', 'Londres', 'Angleterre'],
		['de', 'München', 'München', 'Bayern'],
		['pl', 'Warszawa', 'Warszawa', 'Mazowsze'],
		['es', 'Zapopan', 'Zapopan', 'Jalisco'],
		['ro', 'București', 'București', ''],
		['zh', '北京', '北京', ''],
		['ru', 'Wanzhou', 'Ваньчжоу', 'Chongqing'],
		['ru', 'Wenzhou', 'Вэньчжоу', 'Zhejiang']
	] as const)('preserves the identity and label of %s %s', async (locale, q, name, admin1) => {
		const hit = searchPlaces(await loadPlaces(q, fromDisk), q)[0];
		const local = localizedPlace(hit, hit.countryCode, locale, await cityNames(locale, fromDisk));
		expect(local).toEqual({ name, admin1, lookupName: hit.name });
	});
	it('keeps the base shard usable after an alias failure and retries', async () => {
		vi.resetModules();
		const fresh = await import('./search');
		let requests = 0;
		const flaky: typeof fetch = async (url) => {
			if (String(url).endsWith('aliases.json') && ++requests === 1) return new Response('', { status: 503 });
			return fromDisk(url);
		};
		const now = vi.spyOn(Date, 'now').mockReturnValue(0);
		try {
			const base = await fresh.loadPlaces('Roma', flaky);
			expect(searchPlaces(base, 'Roma').length).toBeGreaterThan(0);
			await fresh.loadPlaces('Roma', flaky);
			expect(requests).toBe(1);
			now.mockReturnValue(10001);
			expect(searchPlaces(await fresh.loadPlaces('Roma', flaky), 'Roma')[0].id).toBe(3169070);
			expect(requests).toBe(2);
		} finally {
			now.mockRestore();
		}
	});
});

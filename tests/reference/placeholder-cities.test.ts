// The example cities in each language's place field: local to that language, today's names (no Leningrad,
// Karl-Marx-Stadt or Dnipropetrovsk), and each one is found by the search as typed (real places data).
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LOCALES, type Locale } from '$lib/i18n/locales';
import { loadPlaces, searchPlaces } from '$lib/places/search';

const fsFetch = ((url: string) => Promise.resolve(new Response(readFileSync(`static${url}`)))) as unknown as typeof fetch;

const CITIES: Record<Locale, [string, string][]> = {
	en: [['London', 'GB'], ['New York', 'US']],
	ru: [['Москва', 'RU'], ['Казань', 'RU']],
	uk: [['Київ', 'UA'], ['Львів', 'UA']],
	pl: [['Kraków', 'PL'], ['Gdańsk', 'PL']],
	ro: [['Cluj', 'RO'], ['Chișinău', 'MD']],
	it: [['Napoli', 'IT'], ['Milano', 'IT']],
	es: [['Sevilla', 'ES'], ['Buenos Aires', 'AR']],
	pt: [['São Paulo', 'BR'], ['Lisboa', 'PT']],
	fr: [['Lyon', 'FR'], ['Montréal', 'CA']],
	de: [['Hamburg', 'DE'], ['Wien', 'AT']],
	tr: [['İzmir', 'TR'], ['Ankara', 'TR']],
	zh: [['北京', 'CN'], ['上海', 'CN']],
	ja: [['東京', 'JP'], ['大阪', 'JP']]
};

const placeholder = async (l: Locale): Promise<string> => (await import(`../../src/lib/i18n/messages/${l}.ts`)).default.place.placeholder;

describe('example cities in the place field', () => {
	it.each(LOCALES)('%s names its own cities, by today’s names', async (l) => {
		const text = await placeholder(l);
		for (const [city] of CITIES[l]) expect(text).toContain(city);
		expect(text).not.toMatch(/Leningrad|Ленинград|Karl-Marx|Дніпропетровськ|Lwów/);
	});
	it.each(LOCALES)('%s: each example is found first as typed', async (l) => {
		for (const [city, country] of CITIES[l]) {
			const hit = searchPlaces(await loadPlaces(city, fsFetch), city, 3)[0];
			expect(hit?.countryCode, city).toBe(country);
		}
	});
});

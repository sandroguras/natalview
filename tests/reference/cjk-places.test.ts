// City search in Chinese and Japanese against the real places data (static/data/places-cjk).
// GeoNames often stores Chinese names in Traditional characters; Simplified input must still find the city.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { loadPlaces, searchPlaces } from '$lib/places/search';

const fsFetch = ((url: string) => Promise.resolve(new Response(readFileSync(`static${url}`)))) as unknown as typeof fetch;
const first = async (q: string) => searchPlaces(await loadPlaces(q, fsFetch), q, 3)[0];

describe('Chinese and Japanese city names (real data)', () => {
	it.each([
		['纽约', 'New York City'],
		['紐約', 'New York City'],
		['基辅', 'Kyiv'],
		['横滨', 'Yokohama'],
		['東京', 'Tokyo'],
		['东京', 'Tokyo'],
		['北京', 'Beijing'],
		['莫斯科', 'Moscow'],
		['伦敦', 'London'],
		['キーウ', 'Kyiv']
	])('%s finds %s first', async (q, name) => {
		expect((await first(q))?.name).toBe(name);
	});
});

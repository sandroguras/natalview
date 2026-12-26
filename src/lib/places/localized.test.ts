import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { DEFAULT_SETTINGS } from '$lib/astro/types';
import { readPeople, writePeople } from '$lib/people/people';
import { saveDraft, takeDraft } from '$lib/form/draft';
import { castForm } from '$lib/form/castForm';
import { initEphemeris } from '$lib/astro/ephemeris';
import { shareLink } from '$lib/share/short';
import { localizedPlace } from './localized';
import { resolveSharedPlace } from './sharedPlace';
import { placeLabel } from './label';

it('keeps canonical shard names through a translated chart and a shared link', async () => {
	await initEphemeris();
	vi.stubGlobal('fetch', async (url: string) => new Response(readFileSync('static' + url, 'utf8')));
	try {
		const place = await resolveSharedPlace({ kind: 'id', id: 1816670, slug: 'beijing' }, 'zh');
		expect(place?.label).toBe('北京, 中国');
		let saved: string | null = null;
		const storage = {
			getItem: () => saved,
			setItem: (_key: string, value: string) => {
				saved = value;
			},
			removeItem: () => {
				saved = null;
			}
		};
		const form = { date: '1992-06-03', time: null, place, settings: DEFAULT_SETTINGS };
		writePeople([{ id: 'test', name: 'Example', me: false, form, signs: { sun: 1, moon: 2, asc: null } }], storage);
		saveDraft(readPeople(storage)[0].form, storage);
		const restored = takeDraft(storage);
		if (!restored) throw new Error('Missing draft');
		const result = castForm(restored, DEFAULT_SETTINGS);
		if (result.kind !== 'ok') throw new Error(result.kind);
		expect(result.share.placeLabel).toBe('北京, 中国');
		expect(result.meta.placeLabel).toBe('北京, 中国');
		const link = shareLink(result.share);
		expect(link.place).toEqual({ kind: 'id', id: 1816670, slug: 'beijing' });
		expect((await resolveSharedPlace(link.place, 'en'))?.label).toBe('Beijing, China');
		expect((await resolveSharedPlace({ kind: 'id', id: 1795565, slug: 'shenzhen' }, 'zh'))?.label).toBe(
			'深圳, 广东, 中国'
		);
		const small = await resolveSharedPlace({ kind: 'id', id: 1279965, slug: '松麦' }, 'zh');
		expect(small?.label).toBe('松麦, 四川, 中国');
		expect(small?.lookupName).toBe('松麦');
	} finally {
		vi.unstubAllGlobals();
	}
});

it('uses the localized name without repeating the original region', () => {
	const city = { id: 1, name: 'Moscow', admin1: 'Moscow City' };
	expect(placeLabel(localizedPlace(city, 'RU', 'de', { 1: 'Moskau' }), 'Russland')).toBe('Moskau, Russland');
	expect(localizedPlace(city, 'RU', 'de', {}).name).toBe('Moscow');
});

it('uses a local spelling for towns outside the map dictionary', () => {
	const town = { id: 1, name: 'Songmai', admin1: 'Sichuan', alsoKnownAs: '松麦' };
	expect(localizedPlace(town, 'CN', 'zh', {})).toEqual({ name: '松麦', lookupName: '松麦', admin1: '四川' });
	expect(localizedPlace(town, 'CN', 'en', {}).name).toBe('Songmai');
});

import { describe, expect, it } from 'vitest';
import fixture from './fixture.json';
import { normalize } from './normalize';
import { indexPlaces, searchPlaces, shardKey, type PlaceFile } from './search';

const idx = indexPlaces(fixture as unknown as PlaceFile);
const first = (q: string) => searchPlaces(idx, q)[0];

describe('normalize', () => {
	it('strips diacritics and case', () => expect(normalize('  Chișinău ')).toBe('chisinau'));
	it('folds ё to е', () => expect(normalize('Кишинёв')).toBe('кишинев'));
	it('treats hyphens as spaces', () => expect(normalize('Saint-Petersburg')).toBe('saint petersburg'));
});

describe('searchPlaces', () => {
	// GeoNames stores Kishinev as a spelling variant, not a historic name, so it comes back as "also".
	it('finds Chisinau by its former name and says so', () => {
		const hit = first('kishinev');
		expect(hit.name).toBe('Chisinau');
		expect(hit.formerly).toBe('Kishinev');
	});

	it('shows a matched spelling variant as "also"', () => {
		const hit = first('kishinef');
		expect(hit.name).toBe('Chisinau');
		expect(hit.alsoKnownAs).toBe('Kishinef');
	});

	it('finds Chisinau typed with diacritics', () => expect(first('Chișinău').name).toBe('Chisinau'));
	it('finds Chisinau in Russian', () => expect(first('Кишинёв').name).toBe('Chisinau'));
	it('finds Saint Petersburg as Leningrad ahead of towns named after it', () => expect(first('leningrad').name).toBe('Saint Petersburg'));
	it('finds Kyiv as Kiev ahead of the village Kievskiy', () => expect(first('kiev').name).toBe('Kyiv'));
	it('finds Yekaterinburg as Sverdlovsk ahead of Sverdlovskiy', () => expect(first('sverdlovsk').name).toBe('Yekaterinburg'));
	it('prefers the big city while a former name is half typed', () => expect(first('lenin').name).toBe('Saint Petersburg'));
	it('finds Dnipro as Dnepropetrovsk and labels the old name', () => {
		const hit = first('dnepropetrovsk');
		expect(hit.name).toBe('Dnipro');
		expect(hit.formerly).toBe('Dnepropetrovsk');
	});

	it('finds Mumbai as Bombay and labels the old name', () => {
		const hit = first('bombay');
		expect(hit.name).toBe('Mumbai');
		expect(hit.formerly).toBe('Bombay');
	});

	it('does not label a current-name match', () => {
		expect(first('mumbai').formerly).toBeNull();
		expect(first('mumbai').alsoKnownAs).toBeNull();
	});

	it('lists both Springfields, larger first, with their regions', () => {
		const hits = searchPlaces(idx, 'springfield');
		expect(hits.length).toBeGreaterThanOrEqual(2);
		expect(hits[0].admin1).not.toBe(hits[1].admin1);
		expect(idx.rows.find((r) => r.id === hits[0].id)!.pop).toBeGreaterThanOrEqual(idx.rows.find((r) => r.id === hits[1].id)!.pop);
	});

	it('finds São Paulo typed without accents', () => expect(first('sao paulo').name).toBe('São Paulo'));
	it('returns the IANA zone and country name', () => {
		const hit = first('tromso');
		expect(hit.tz).toBe('Europe/Oslo');
		expect(hit.country).toBe('Norway');
	});
	it('returns nothing for an empty query', () => expect(searchPlaces(idx, '  ')).toEqual([]));
	it('respects the limit', () => expect(searchPlaces(idx, 'a', 3).length).toBeLessThanOrEqual(3));
});

describe('shardKey', () => {
	it('uses the folded first character as hex', () => {
		expect(shardKey('Chișinău')).toBe('0063');
		expect(shardKey('кишинёв')).toBe('043a');
	});
	it('ignores leading punctuation', () => expect(shardKey("'s-Hertogenbosch")).toBe('0073'));
});

describe('sameText', () => {
	it('treats a stray space as the same place', async () => {
		const { sameText } = await import('./normalize');
		expect(sameText('Kyiv, Kyiv City, Ukraine ', 'Kyiv, Kyiv City, Ukraine')).toBe(true);
		expect(sameText('kyiv kyiv city ukraine', 'Kyiv, Kyiv City, Ukraine')).toBe(true);
	});
	it('notices a real edit', async () => {
		const { sameText } = await import('./normalize');
		expect(sameText('Kyi', 'Kyiv, Kyiv City, Ukraine')).toBe(false);
	});
});

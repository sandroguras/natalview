import { describe, expect, it } from 'vitest';
import { countryName } from './countryName';

describe('countryName', () => {
	it('names the country in the visitor’s language', () => {
		expect(countryName('UA', 'ru', 'Ukraine')).toBe('Украина');
		expect(countryName('UA', 'ja', 'Ukraine')).toBe('ウクライナ');
		expect(countryName('DE', 'fr', 'Germany')).toBe('Allemagne');
	});
	it('keeps the English name for English', () => expect(countryName('UA', 'en-GB', 'Ukraine')).toBe('Ukraine'));
	it('falls back when the code is unknown or empty', () => {
		expect(countryName('', 'ru', 'Somewhere')).toBe('Somewhere');
		expect(countryName('QQ', 'ru', 'Somewhere')).toBe('Somewhere');
	});
});

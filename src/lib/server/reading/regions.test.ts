import { describe, expect, it } from 'vitest';
import { readingRegionAllowed } from './regions';

const location = (country: string, region = '') =>
	new Headers({ 'x-vercel-ip-country': country, 'x-vercel-ip-country-region': region });

describe('website reading region policy', () => {
	it.each(['US', 'GB', 'DE', 'BR', 'IN', 'TW', 'PR', 'GU', 'RE', 'CW', 'JP', 'ZA'])(
		'accepts supported %s',
		(code) => {
			expect(readingRegionAllowed(location(code))).toBe(true);
		}
	);
	it.each(['CN', 'HK', 'MO', 'RU', 'BY', 'KP', 'IR', 'SY', 'CU', 'AF', 'VE', 'XX', 'US,CN', ''])(
		'refuses %s',
		(code) => {
			expect(readingRegionAllowed(location(code))).toBe(false);
		}
	);
	it('requires a trusted country regardless of language or forwarded headers', () => {
		expect(readingRegionAllowed(new Headers({ 'accept-language': 'en-US', 'x-country': 'US' }))).toBe(false);
	});
	it('requires a supported subdivision in Ukraine', () => {
		for (const code of ['43', '40', '14', '65', '09', '23', '99', ''])
			expect(readingRegionAllowed(location('UA', code))).toBe(false);
		for (const code of ['30', '46', '63']) expect(readingRegionAllowed(location('UA', code))).toBe(true);
	});
});

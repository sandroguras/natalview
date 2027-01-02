import { describe, expect, it } from 'vitest';
import { readingProvider } from './regions';

const location = (country: string, region = '') =>
	new Headers({ 'x-vercel-ip-country': country, 'x-vercel-ip-country-region': region });

describe('website reading region policy', () => {
	it.each(['US', 'GB', 'DE', 'BR', 'IN', 'TW', 'PR', 'GU', 'RE', 'CW', 'JP', 'ZA'])(
		'accepts supported %s',
		(code) => {
			expect(readingProvider(location(code))).toBe('claude');
		}
	);
	it.each(['CN', 'HK', 'MO', 'RU', 'BY', 'KP', 'IR', 'SY', 'CU', 'AF', 'VE'])('uses DeepSeek for %s', (code) => {
		expect(readingProvider(location(code))).toBe('deepseek');
	});
	it('requires a trusted country regardless of language or forwarded headers', () => {
		expect(readingProvider(new Headers({ 'accept-language': 'en-US', 'x-country': 'US' }))).toBeNull();
	});
	it.each(['XX', 'US,CN', ''])('rejects unknown country %s', (code) =>
		expect(readingProvider(location(code))).toBeNull()
	);
	it('checks the subdivision in Ukraine', () => {
		for (const code of ['99', '']) expect(readingProvider(location('UA', code))).toBeNull();
		for (const code of ['43', '40', '14', '65', '09', '23'])
			expect(readingProvider(location('UA', code))).toBe('deepseek');
		for (const code of ['30', '46', '63']) expect(readingProvider(location('UA', code))).toBe('claude');
	});
});

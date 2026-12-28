import { describe, expect, it } from 'vitest';
import { cameFrom } from './cameFrom';

const ORIGIN = 'https://natalview.com';

describe('the language a visitor of the English-only pages came from', () => {
	it('is that of the page that led here', () => {
		expect(cameFrom(`${ORIGIN}/ru/`, ORIGIN, null)).toBe('ru');
		expect(cameFrom(`${ORIGIN}/ja/vedic/`, ORIGIN, null)).toBe('ja');
	});

	it('is English again after an English page, whatever was remembered', () => {
		expect(cameFrom(`${ORIGIN}/`, ORIGIN, 'ru')).toBe('en');
		expect(cameFrom(`${ORIGIN}/compatibility/`, ORIGIN, 'ru')).toBe('en');
	});

	it('follows the language of the translated article back to the index', () => {
		expect(cameFrom(ORIGIN + '/blog/advanced-settings/uk', ORIGIN, 'fr')).toBe('uk');
		expect(cameFrom(ORIGIN + '/blog/advanced-settings', ORIGIN, 'uk')).toBe('en');
		expect(cameFrom('https://example.com/blog/advanced-settings/fr', ORIGIN, 'uk')).toBe('uk');
	});
	it('stays as remembered from one guide to the next', () => {
		expect(cameFrom(`${ORIGIN}/blog`, ORIGIN, 'ru')).toBe('ru');
		expect(cameFrom(`${ORIGIN}/blog/birth-chart-chatgpt`, ORIGIN, 'ja')).toBe('ja');
	});

	it('is English for a visit from elsewhere, with nothing or nonsense remembered', () => {
		expect(cameFrom('', ORIGIN, null)).toBe('en');
		expect(cameFrom('https://example.com/ru/', ORIGIN, null)).toBe('en');
		expect(cameFrom('not an address', ORIGIN, 'xx')).toBe('en');
	});
});

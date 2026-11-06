import { describe, expect, it } from 'vitest';
import { chartUrl } from '$lib/share/short';
import { switchHref } from './switch';

describe('switchHref', () => {
	it('goes to the language page and keeps the chart after #', () => {
		expect(switchHref('ru', '#x')).toBe('/ru/#x');
		expect(switchHref('ja', '')).toBe('/ja/');
	});
	it('goes to the root for English', () => expect(switchHref('en', '#x')).toBe('/#x'));
	it('keeps a query string', () => expect(switchHref('de', '#x', '?bg=off')).toBe('/de/?bg=off#x'));
});

describe('chartUrl', () => {
	it('always points at the root, whatever language the sender is on', () => {
		expect(chartUrl('https://project-webway.vercel.app', '1990-03-10_0915_kyiv-703448')).toBe('https://project-webway.vercel.app/#1990-03-10_0915_kyiv-703448');
	});
});

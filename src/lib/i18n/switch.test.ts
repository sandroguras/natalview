import { describe, expect, it } from 'vitest';
import { chartUrl } from '$lib/share/short';
import { carryHash, switchHref } from './switch';

describe('switchHref', () => {
	it('goes to the language page and keeps the chart after #', () => {
		expect(switchHref('ru', '#x')).toBe('/ru/#x');
		expect(switchHref('ja', '')).toBe('/ja/');
	});
	it('goes to the root for English', () => expect(switchHref('en', '#x')).toBe('/#x'));
	it('keeps a query string', () => expect(switchHref('de', '#x', '?bg=off')).toBe('/de/?bg=off#x'));
	it('stays on the Vedic page', () => {
		expect(switchHref('ja', '#x', '', 'vedic')).toBe('/ja/vedic/#x');
		expect(switchHref('ru', '#x', '', 'big-three')).toBe('/ru/big-three/#x');
		expect(switchHref('en', '', '?bg=off', 'vedic')).toBe('/vedic/?bg=off');
	});
});

describe('chartUrl', () => {
	it('always points at the root, whatever language the sender is on', () => {
		expect(chartUrl('https://natalview.com', '1990-03-10_0915_kyiv-703448')).toBe('https://natalview.com/#1990-03-10_0915_kyiv-703448');
	});
});

describe('carryHash', () => {
	it('keeps a chart that is already in the address', () => expect(carryHash('#1990-03-10_x', 'other')).toBe('#1990-03-10_x'));
	it('carries the chart on screen when the address has none (a chart cast from the form)', () => {
		expect(carryHash('', '1990-03-10_0915_kyiv-703448')).toBe('#1990-03-10_0915_kyiv-703448');
	});
	it('carries nothing when there is no chart', () => expect(carryHash('', null)).toBe(''));
});

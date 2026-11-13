import { describe, expect, it } from 'vitest';
import { plainWheelSvg } from './plain';

describe('plainWheelSvg', () => {
	it('drops the sky ring and its dimming, and gives back the natal viewBox', () => {
		const svg = '<svg viewBox="-104 -104 1208 1208" class="svelte-x sky-dim"><g>n</g><g data-sky=""><g>x</g><g><g>y</g></g></g></svg>';
		expect(plainWheelSvg(svg)).toBe('<svg viewBox="0 0 1000 1000" class="svelte-x"><g>n</g></svg>');
	});

	it('leaves a plain wheel as it is', () => {
		const svg = '<svg viewBox="0 0 1000 1000" class="svelte-x"><g>n</g></svg>';
		expect(plainWheelSvg(svg)).toBe(svg);
	});
});

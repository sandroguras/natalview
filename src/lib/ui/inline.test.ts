import { describe, expect, it } from 'vitest';
import { spans } from './inline';

describe('spans', () => {
	it('splits bold and accent marks out of plain text', () => {
		expect(spans('About **one degree** every *72* years')).toEqual([
			{ text: 'About ' },
			{ text: 'one degree', b: true },
			{ text: ' every ' },
			{ text: '72', em: true },
			{ text: ' years' }
		]);
	});
	it('keeps a text without marks whole', () => {
		expect(spans('Plain text.')).toEqual([{ text: 'Plain text.' }]);
	});
	it('leaves a stray star as text', () => {
		expect(spans('5 * 3')).toEqual([{ text: '5 * 3' }]);
	});
});

import { describe, expect, it } from 'vitest';
import en from '$lib/i18n/messages/en';
import ja from '$lib/i18n/messages/ja';
import { plainMarks, showNames } from './marks';

const names = { a: 'You', b: 'Tanya' };

describe('showNames', () => {
	it('adds each saved name on the first mention only', () => {
		expect(showNames('⟦A:Taurus⟧ is calm and ⟦B:Gemini⟧ quick; ⟦A:Taurus⟧ waits.', names, en)).toBe('Taurus (You) is calm and Gemini (Tanya) quick; Taurus waits.');
	});
	it('keeps the word as the model inflected it', () => {
		expect(showNames('⟦B:Близнецам⟧ нужно движение, а ⟦A:Тельцу⟧ покой.', { a: 'Ты', b: 'Таня' }, en)).toBe('Близнецам (Таня) нужно движение, а Тельцу (Ты) покой.');
	});
	it('leaves someone not saved as written', () => {
		expect(showNames('⟦A:Taurus⟧ and ⟦B:Gemini⟧', { a: 'You', b: null }, en)).toBe('Taurus (You) and Gemini');
		expect(showNames('⟦A:Taurus⟧ and ⟦B:Gemini⟧', null, en)).toBe('Taurus and Gemini');
	});
	it('uses the language’s own brackets', () => {
		expect(showNames('⟦A:牡牛座⟧は穏やか', { a: 'あなた', b: null }, ja)).toBe('牡牛座（あなた）は穏やか');
	});
	it('removes broken marks without leaving brackets', () => {
		expect(showNames('⟦A:Taurus and Gemini⟧⟧ ⟦B: hi', names, en)).toBe('Taurus and Gemini (You)  hi');
		expect(showNames('No marks at all.', names, en)).toBe('No marks at all.');
	});
});

describe('plainMarks', () => {
	it('keeps the words and drops the marks', () => {
		expect(plainMarks('How ⟦A:Taurus⟧ and ⟦B:Gemini⟧ meet')).toBe('How Taurus and Gemini meet');
	});
});

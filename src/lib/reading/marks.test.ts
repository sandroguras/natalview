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
		expect(showNames('⟦A:Taurus and Gemini⟧⟧ ⟦B: hi', names, en)).toBe('Taurus and Gemini (You) hi');
		expect(showNames('No marks at all.', names, en)).toBe('No marks at all.');
		expect(showNames('⟦C:Leo⟧ waits', names, en)).toBe('Leo waits');
		expect(showNames('⟦A:⟧ waits', names, en)).toBe(' waits');
	});
	it('reads marks with small slips: lower case, spaces, a full-width colon', () => {
		expect(showNames('⟦a:Gemini⟧ and ⟦ B : Aries ⟧', names, en)).toBe('Gemini (You) and Aries (Tanya)');
		expect(showNames('⟦A：双子座⟧は', { a: 'あなた', b: null }, ja)).toBe('双子座（あなた）は');
	});
	it('turns an English possessive into the name, and the visitor’s into “your”', () => {
		expect(showNames('⟦A:Taurus⟧’s Mars is trine ⟦B:Gemini⟧’s Venus, and ⟦A:Taurus⟧ knows it.', names, en)).toBe('Your Mars is trine Tanya’s Venus, and Taurus (You) knows it.');
		expect(showNames('So ⟦A:Taurus⟧\'s Mercury helps. ⟦B:Gemini⟧\'s Moon too.', { a: 'Tanya', b: 'You' }, en)).toBe('So Tanya’s Mercury helps. Your Moon too.');
		// A shown name counts as the first mention; "your" doesn't. After a colon, no capital.
		expect(showNames('⟦B:Gemini⟧’s Moon, and ⟦B:Gemini⟧ cares: ⟦A:Taurus⟧’s Mars', names, en)).toBe('Tanya’s Moon, and Gemini cares: your Mars');
	});
	it('leaves a suffix outside the mark alone, and never writes “your” in another language', () => {
		expect(showNames('⟦B:Koç⟧\'sı test', names, en)).toBe('Koç (Tanya)\'sı test');
		expect(showNames('⟦A:Taurus⟧\'s', { a: 'Sen', b: null }, { ...en, people: { ...en.people, you: 'Sen' } })).toBe('Taurus\'s');
		expect(showNames('⟦A:Taurus⟧’s Mars', null, en)).toBe('Taurus’s Mars');
	});
});

describe('plainMarks', () => {
	it('keeps the words and drops the marks', () => {
		expect(plainMarks('How ⟦A:Taurus⟧ and ⟦B:Gemini⟧ meet')).toBe('How Taurus and Gemini meet');
	});
});

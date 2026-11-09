import { describe, expect, it } from 'vitest';
import type { ReadingSection } from '$lib/reading/types';
import { cleanReadingText, cleanSection } from './clean';

describe('cleanReadingText', () => {
	it('drops Chinese or Japanese characters that slipped into another language', () => {
		expect(cleanReadingText('Для одного是 простая мысль', 'ru')).toBe('Для одного простая мысль');
		expect(cleanReadingText('Это 的 важно', 'ru')).toBe('Это важно');
		expect(cleanReadingText('Ein Gedanke, また klar.', 'de')).toBe('Ein Gedanke, klar.');
	});

	it('keeps them in Chinese and Japanese', () => {
		expect(cleanReadingText('你的太阳在双子座', 'zh')).toBe('你的太阳在双子座');
		expect(cleanReadingText('太陽は双子座にあります', 'ja')).toBe('太陽は双子座にあります');
	});

	it('leaves ordinary text alone', () => {
		const s = 'Солнце в Тельце: устойчивость, «верность» и тепло.';
		expect(cleanReadingText(s, 'ru')).toBe(s);
	});
});

describe('cleanSection', () => {
	it('cleans every text in a section', () => {
		const s: ReadingSection = { heading: 'Сила是', basis: [], paragraphs: ['один是 два'], strengths: ['да的'], watchOut: ['нет'] };
		expect(cleanSection(s, 'ru')).toEqual({ heading: 'Сила', basis: [], paragraphs: ['один два'], strengths: ['да'], watchOut: ['нет'] });
	});
});

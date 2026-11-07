import { describe, expect, it } from 'vitest';
import { AI_TARGETS, aiUrl, prefills } from './aiLinks';

const text = 'Focus: Love & relationships.\nSun 12°24\' Gemini #1';

describe('aiUrl', () => {
	it('opens ChatGPT with the whole text as the question', () => {
		const url = new URL(aiUrl('chatgpt', text));
		expect(url.origin + url.pathname).toBe('https://chatgpt.com/');
		expect(url.searchParams.get('q')).toBe(text);
	});
	it('opens Perplexity with the whole text as the question', () => {
		const url = new URL(aiUrl('perplexity', text));
		expect(url.origin + url.pathname).toBe('https://www.perplexity.ai/search');
		expect(url.searchParams.get('q')).toBe(text);
	});
	it('encodes characters that would end the query early', () => {
		const url = aiUrl('chatgpt', text);
		expect(url).not.toContain('#');
		expect(url).not.toContain('&');
		expect(url).not.toContain('\n');
	});
	it('opens Gemini empty: it takes no text from a link', () => {
		expect(aiUrl('gemini', text)).toBe('https://gemini.google.com/app');
	});
});

describe('prefills', () => {
	it('is true only where the link carries the text', () => {
		expect(AI_TARGETS.filter(prefills)).toEqual(['chatgpt', 'perplexity']);
	});
});

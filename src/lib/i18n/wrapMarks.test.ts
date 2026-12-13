import { describe, expect, it } from 'vitest';
import ja from './messages/ja';
import zh from './messages/zh';

/**
 * ReadingButton keeps Japanese and Chinese words whole (word-break: keep-all), so its labels can only wrap where they
 * carry a zero-width space. Without the marks the Japanese focus title would be one long word and push the focus button
 * out of a 320px phone, and a long name on the gold button would split the words around it.
 */
const MARK = '​';

describe('Japanese reading labels', () => {
	const labels = {
		readingFocus: ja.result.readingFocus,
		getPair: ja.reading.getPair,
		openPair: ja.reading.openPair,
		getReading: ja.people.getReading('花子'),
		openReading: ja.people.openReading('花子')
	};
	for (const [key, text] of Object.entries(labels)) {
		it(`${key} says where it may wrap, in pieces that fit a narrow phone`, () => {
			const parts = text.split(MARK);
			expect(parts.length).toBeGreaterThan(1);
			for (const part of parts) expect(part.length).toBeLessThanOrEqual(10);
		});
	}
});

describe('labels with a name', () => {
	const name = 'Hohenstaufenzollern';
	for (const [locale, people, whole] of [
		['ja', ja.people, 'リーディングを'],
		['zh', zh.people, '解读']
	] as const) {
		for (const key of ['getReading', 'openReading'] as const) {
			it(`${locale} ${key} may wrap around the name, never inside ${whole}`, () => {
				const parts = people[key](name).split(MARK);
				expect(parts).toContain(name);
				expect(parts).toContain(whole);
			});
		}
	}
});

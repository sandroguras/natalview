import { describe, expect, it } from 'vitest';
import ja from './messages/ja';

/**
 * ReadingButton keeps Japanese words whole (word-break: keep-all), so its labels can only wrap where they carry a
 * zero-width space. Without the marks the focus title would be one long word and push the picker out of a 320px phone.
 */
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
			const parts = text.split('​');
			expect(parts.length).toBeGreaterThan(1);
			for (const part of parts) expect(part.length).toBeLessThanOrEqual(10);
		});
	}
});

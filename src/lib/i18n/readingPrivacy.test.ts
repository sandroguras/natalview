import { expect, it } from 'vitest';
import { LOCALES, loadMessages } from './index';

it.each(LOCALES)('matches the disclosed recipient for every reading in %s', async (locale) => {
	const m = await loadMessages(locale);
	for (const text of [m.actions.privacy, m.reading.privacy, m.question.privacy, m.astro.reading.privacy]) {
		expect(text.claude).toContain('Claude');
		expect(text.claude).not.toMatch(/DeepSeek|Chin|Chine|Кита|中国|Cina|Çin/);
		expect(text.deepseek).toContain('DeepSeek');
		expect(text.deepseek).not.toContain('Claude');
	}
});

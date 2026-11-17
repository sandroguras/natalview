import { describe, expect, it } from 'vitest';
import { LOCALES } from './locales';
import { loadMessages } from './index';

describe('the plan and gate copy', () => {
	for (const lang of LOCALES) {
		it(`${lang}: the plain reading title is the head of the topic title`, async () => {
			const m = await loadMessages(lang);
			expect(m.reading.titlePlain.length).toBeGreaterThan(0);
			expect(m.reading.title('X').startsWith(m.reading.titlePlain)).toBe(true);
			expect(m.reading.titlePlain).not.toContain('·');
		});
	}
	it('ru and uk call a reading by the word the site uses, not a second one', async () => {
		for (const lang of ['ru', 'uk'] as const) {
			const m = await loadMessages(lang);
			expect(JSON.stringify(m.account), lang).not.toMatch(/толкован|тлумачен/i);
		}
	});
});

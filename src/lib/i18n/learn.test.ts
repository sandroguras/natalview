// The explainers under each chart page mark words with ** (stand out) and * (gold accent in the heading): a stray
// or unclosed mark would show as a literal star on the page, in any language.
import { describe, expect, it } from 'vitest';
import { LOCALES, loadMessages } from './index';

describe.each(LOCALES)('%s explainers', (locale) => {
	it('close every mark, with one gold accent per heading', async () => {
		const m = await loadMessages(locale);
		for (const [page, intro] of Object.entries(m.faq.intro)) {
			expect(intro.title.match(/\*[^*]+\*/g), `${page} title`).toHaveLength(1);
			expect(intro.title.replace(/\*[^*]+\*/g, ''), `${page} title`).not.toContain('*');
			for (const p of intro.body) expect(p.replace(/\*\*[^*]+\*\*/g, ''), `${page} body`).not.toContain('*');
			expect(intro.facts, page).toHaveLength(3);
		}
	});
});

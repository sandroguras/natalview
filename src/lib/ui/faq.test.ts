import { describe, expect, it } from 'vitest';
import { faqJsonLd } from './faq';

describe('faqJsonLd', () => {
	it('lists every question with its answer as FAQPage data', () => {
		const data = JSON.parse(faqJsonLd([{ q: 'Is it free?', a: 'Yes.' }, { q: 'Stored?', a: 'No.' }]));
		expect(data['@type']).toBe('FAQPage');
		expect(data.mainEntity).toEqual([
			{ '@type': 'Question', name: 'Is it free?', acceptedAnswer: { '@type': 'Answer', text: 'Yes.' } },
			{ '@type': 'Question', name: 'Stored?', acceptedAnswer: { '@type': 'Answer', text: 'No.' } }
		]);
	});
	it('cannot close the script tag it sits in', () => {
		const out = faqJsonLd([{ q: '</script><b>', a: 'a < b' }]);
		expect(out).not.toContain('<');
		expect(JSON.parse(out).mainEntity[0].name).toBe('</script><b>');
	});
});

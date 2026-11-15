/** One question with its answer, as the page shows it and as the FAQ markup carries it. */
export interface FaqItem {
	q: string;
	a: string;
}

/**
 * FAQPage structured data (schema.org) for a page's questions, ready to sit inside a script tag: "<" is escaped
 * so no text can close the tag.
 */
export function faqJsonLd(items: FaqItem[]): string {
	const data = {
		'@context': 'https://schema.org',
		'@type': 'FAQPage',
		mainEntity: items.map((i) => ({ '@type': 'Question', name: i.q, acceptedAnswer: { '@type': 'Answer', text: i.a } }))
	};
	return JSON.stringify(data).replace(/</g, '\\u003c');
}

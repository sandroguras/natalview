/** A piece of a short text: plain, **bold** (b) or *accent* (em). */
export interface Span {
	text: string;
	b?: boolean;
	em?: boolean;
}

/**
 * Splits a translated sentence on its two marks, `**…**` for words that stand out and `*…*` for the gold accent in
 * a heading, so translations can place them anywhere without HTML in the texts.
 */
export function spans(text: string): Span[] {
	const out: Span[] = [];
	for (const part of text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/)) {
		if (!part) continue;
		if (part.startsWith('**')) out.push({ text: part.slice(2, -2), b: true });
		else if (part.startsWith('*')) out.push({ text: part.slice(1, -1), em: true });
		else out.push({ text: part });
	}
	return out;
}

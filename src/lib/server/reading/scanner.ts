import type { Reading, ReadingSection } from '$lib/reading/types';
import { isSection, READING_SCHEMA } from './schema';

/**
 * Picks finished sections out of the model's JSON while it is still arriving, so the page can show each one as soon
 * as it is complete. It only counts brackets outside strings: the text inside a section can hold anything.
 */
export class SectionScanner {
	constructor(private readonly schema = READING_SCHEMA) {}

	private text = '';
	private depth = 0;
	private inString = false;
	private escaped = false;
	/** The string being read at depth 1 (a key of the top object) and the last one finished there. */
	private key = '';
	private lastKey = '';
	/** Depth inside the "sections" array, or -1 before it opens / after it closes. */
	private arrayDepth = -1;
	private start = -1;

	push(chunk: string): ReadingSection[] {
		const found: ReadingSection[] = [];
		const from = this.text.length;
		this.text += chunk;
		for (let i = from; i < this.text.length; i++) {
			const ch = this.text[i];
			if (this.inString) {
				if (this.escaped) this.escaped = false;
				else if (ch === '\\') this.escaped = true;
				else if (ch === '"') {
					this.inString = false;
					if (this.depth === 1) this.lastKey = this.key;
				} else if (this.depth === 1) this.key += ch;
				continue;
			}
			if (ch === '"') {
				this.inString = true;
				this.key = '';
			} else if (ch === '{' || ch === '[') {
				if (ch === '[' && this.depth === 1 && this.lastKey === 'sections') this.arrayDepth = 2;
				if (ch === '{' && this.depth === this.arrayDepth) this.start = i;
				this.depth++;
			} else if (ch === '}' || ch === ']') {
				this.depth--;
				if (ch === '}' && this.depth === this.arrayDepth && this.start >= 0) {
					const s = this.parse(this.text.slice(this.start, i + 1));
					if (isSection(s, this.schema)) found.push(s);
					this.start = -1;
				}
				if (ch === ']' && this.depth < this.arrayDepth) this.arrayDepth = -1;
			}
		}
		return found;
	}

	/** The whole reading once the stream has ended, or null when it is cut off or malformed. */
	finish(): Reading | null {
		const r = this.parse(this.text) as Partial<Reading> | null;
		if (
			!r ||
			typeof r.summary !== 'string' ||
			!Array.isArray(r.sections) ||
			!r.sections.length ||
			!r.sections.every((s) => isSection(s, this.schema))
		)
			return null;
		return { sections: r.sections, summary: r.summary };
	}

	private parse(s: string): unknown {
		try {
			return JSON.parse(s);
		} catch {
			return null;
		}
	}
}

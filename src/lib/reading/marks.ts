import type { PairNames } from '$lib/content/pair';
import type { Messages } from '$lib/i18n';

/**
 * A pair reading marks each mention of the two people (⟦A:Тельцу⟧, ⟦B:Gemini⟧): the model writes the Sun-sign name
 * in whatever form the sentence needs, and only the browser knows the saved names. Here a mark becomes that word, with
 * the person's name after it ("Тельцу (Ты)", "Gemini (Tanya)") on their first mention in the text; the other mentions
 * stay plain, so a paragraph doesn't repeat the name in every sentence. An English possessive is the name itself
 * ("Tanya's Venus", "your Venus"). Without a name the word is left as written.
 * Anything that looks like a broken mark is removed, so no bracket ever shows.
 */
// Tolerant of small slips in the marks: a lower-case letter, spaces, a full-width colon (Chinese and Japanese).
// An English possessive right after the mark ("⟦B:Gemini⟧'s Venus") is taken with it.
const MARK = /⟦\s*([ABab])\s*[:：]\s*([^⟦⟧]*?)\s*⟧(['’]s\b)?/g;

export function showNames(text: string, names: PairNames | null, m: Messages, withNames = true): string {
	const seen = new Set<string>();
	return text
		.replace(MARK, (_, letter: string, word: string, own: string | undefined, at: number, all: string) => {
			const who = letter.toUpperCase();
			const name = withNames ? (who === 'A' ? names?.a : names?.b) : null;
			if (!word || !name) return word + (own ?? '');
			// "Gemini (Tanya)'s Venus" reads badly, and leaving the sign alone hid who it was: a possessive takes the
			// name itself, "Tanya's Venus", and the visitor's own chart "your Venus".
			if (own) {
				if (name !== m.people.you) return name + own;
				return /(^|[.!?:]\s+|\n)\s*$/.test(all.slice(0, at)) ? 'Your' : 'your';
			}
			if (seen.has(who)) return word;
			seen.add(who);
			return m.pair.named(word, name);
		})
		// Whatever is left of a mark the model got wrong: the brackets go, and a letter and colon just inside them.
		.replace(/⟦\s*(?:[A-Za-z]\s*[:：])?\s*/g, '')
		.replace(/⟧/g, '');
}

/** The marks taken out, the words kept (headings, which never carry names). */
export const plainMarks = (text: string) => showNames(text, null, {} as Messages, false);

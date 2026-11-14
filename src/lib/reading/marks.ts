import type { PairNames } from '$lib/content/pair';
import type { Messages } from '$lib/i18n';

/**
 * A pair reading marks each mention of the two people (⟦A:Тельцу⟧, ⟦B:Gemini⟧): the model writes the Sun-sign name
 * in whatever form the sentence needs, and only the browser knows the saved names. Here a mark becomes that word, with
 * the person's name after it ("Тельцу (Ты)", "Gemini (Tanya)") on their first mention in the text; the other mentions
 * stay plain, so a paragraph doesn't repeat the name in every sentence. Without a name the word is left as written.
 * Anything that looks like a broken mark is removed, so no bracket ever shows.
 */
const MARK = /⟦([AB]):([^⟦⟧]*)⟧/g;

export function showNames(text: string, names: PairNames | null, m: Messages, withNames = true): string {
	const seen = new Set<string>();
	return text
		.replace(MARK, (_, who: 'A' | 'B', word: string) => {
			const name = withNames ? (who === 'A' ? names?.a : names?.b) : null;
			if (!name || seen.has(who)) return word;
			seen.add(who);
			return m.pair.named(word, name);
		})
		.replace(/⟦[AB]:?|⟧/g, '');
}

/** The marks taken out, the words kept (headings, which never carry names). */
export const plainMarks = (text: string) => showNames(text, null, {} as Messages, false);

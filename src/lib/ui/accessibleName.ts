const BRACKETS = /\s*(?:\([^)]*\)|（[^）]*）)/g;

/** The words of a text with one space around each. */
const words = (text: string) =>
	` ${text
		.toLowerCase()
		.replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ')
		.trim()} `;

/**
 * The spoken name of a control whose visible word is short ("Match", "EN"): the full name when it already holds that
 * word, else both. Voice control finds a control by the word written on it, so the name must never leave it out. Only
 * whole words count ("Horoskop" is not one in "Geburtshoroskop"), and not those in brackets: such a word moves to the
 * front instead of being said twice.
 */
export function accessibleName(visible: string, full: string): string {
	const word = words(visible);
	if (words(full.replace(BRACKETS, ' ')).includes(word)) return full;
	return `${visible}: ${full.replace(BRACKETS, (part) => (words(part).includes(word) ? '' : part))}`;
}

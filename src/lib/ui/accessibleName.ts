/** The words of a text with one space around each, without what stands in brackets. */
const words = (text: string) =>
	` ${text
		.toLowerCase()
		.replace(/\([^)]*\)|（[^）]*）/g, ' ')
		.replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ')
		.trim()} `;

/**
 * The spoken name of a control whose visible word is short ("Match", "EN"): the full name when it already holds that
 * word, else both. Voice control finds a control by the word written on it, so the name must never leave it out. Only
 * whole words count ("Horoskop" is not one in "Geburtshoroskop"), and not those in brackets.
 */
export function accessibleName(visible: string, full: string): string {
	return words(full).includes(words(visible)) ? full : `${visible}: ${full}`;
}

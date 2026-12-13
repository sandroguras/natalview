/**
 * The spoken name of a control whose visible word is short ("Match", "EN"): the full name when it already holds that
 * word, else both. Voice control finds a control by the word written on it, so the name must never leave it out.
 */
export function accessibleName(visible: string, full: string): string {
	return full.toLowerCase().includes(visible.toLowerCase()) ? full : `${visible}: ${full}`;
}

/** Lowercase, strip diacritics (ё→е, ș→s), turn hyphens and apostrophes into spaces, collapse spaces. */
export function normalize(s: string): string {
	return s
		.normalize('NFD')
		.replace(/\p{M}/gu, '')
		.toLowerCase()
		.replace(/ß/g, 'ss')
		.replace(/[-'’‘`.,()]/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();
}

/** True when two texts differ only in case, diacritics, punctuation or spacing. */
export function sameText(a: string, b: string): boolean {
	return normalize(a) === normalize(b);
}

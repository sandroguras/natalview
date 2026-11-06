/** Lowercase, strip diacritics (ё→е, ș→s, Turkish ı/İ→i), turn hyphens and apostrophes into spaces, collapse spaces. */
export function normalize(s: string): string {
	return s
		.normalize('NFD')
		.replace(/\p{M}/gu, '')
		.toLowerCase()
		.replace(/ß/g, 'ss')
		.replace(/ı/g, 'i')
		.replace(/[-'’‘`.,()]/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();
}

/** True when two texts differ only in case, diacritics, punctuation or spacing. */
export function sameText(a: string, b: string): boolean {
	return normalize(a) === normalize(b);
}

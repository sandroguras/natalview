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

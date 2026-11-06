const cache = new Map<string, Intl.DisplayNames | null>();

/** A country's name in the visitor's language from the browser's own data; `fallback` (English) if unknown. */
export function countryName(code: string, intlLocale: string, fallback: string): string {
	if (!/^[A-Z]{2}$/.test(code)) return fallback;
	let names = cache.get(intlLocale);
	if (names === undefined) {
		try {
			names = new Intl.DisplayNames([intlLocale], { type: 'region', fallback: 'none' });
		} catch {
			names = null;
		}
		cache.set(intlLocale, names);
	}
	try {
		return names?.of(code) ?? fallback;
	} catch {
		return fallback;
	}
}
